const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const workflowModule = require('../../main/resources/static/workflow.js');

class FakeElement {
    constructor(id = '') {
        this.id = id;
        this.children = [];
        this.listeners = new Map();
        this.attributes = {};
        this.textContent = '';
        this.hidden = false;
        this.disabled = false;
        this.checked = false;
        this.files = [];
        this.classList = { toggle: (name, enabled) => { this.className = enabled ? name : ''; } };
    }
    addEventListener(name, callback) { this.listeners.set(name, callback); }
    async trigger(name) { if (this.listeners.has(name)) return this.listeners.get(name)({ target: this }); }
    setAttribute(name, value) { this.attributes[name] = value; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    focus() { this.focused = true; }
    click() { this.clicked = true; }
    remove() { this.removed = true; }
    set value(next) { this._value = next; if (this.id === 'file-input' && next === '') this.files = []; }
    get value() { return this._value || ''; }
}

function setupApp(scanFindings, scanOverride) {
    const ids = [
        'file-input', 'selected-file', 'scan-button', 'reset-button', 'workflow-status', 'findings-panel',
        'finding-count', 'finding-tools', 'findings-list', 'no-findings', 'select-all-button',
        'deselect-all-button', 'redact-button', 'download-panel', 'download-name', 'download-button',
        'application-status'
    ];
    const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
    const created = [];
    const downloads = [];
    const calls = [];
    const document = {
        querySelector: (selector) => elements.get(selector.slice(1)),
        createElement: (tag) => { const element = new FakeElement(tag); created.push(element); return element; },
        body: { append: (element) => { element.appended = true; } }
    };
    const findingText = '<img src=x onerror=alert(1)>';
    const sourceText = `Contact dev@example.test`;
    const fileBytes = new TextEncoder().encode(sourceText);
    const file = {
        name: 'synthetic-report.txt',
        size: fileBytes.length,
        arrayBuffer: async () => fileBytes.buffer.slice(fileBytes.byteOffset, fileBytes.byteOffset + fileBytes.byteLength)
    };
    const response = (body) => ({ ok: true, json: async () => body });
    const fetchImpl = async (url, options) => {
        calls.push({ url, options });
        if (url === '/api/status') return response({ application: 'ShareSafe', status: 'UP' });
        if (scanOverride) return scanOverride(url, options);
        return response({ scanId: 'scan-ui', findings: scanFindings || [
            { id: 'finding-ui', type: 'EMAIL', span: { start: 8, end: 24 }, line: 1, column: 9, context: findingText }
        ] });
    };
    const URLApi = {
        createObjectURL: (blob) => { downloads.push({ blob, url: 'blob:synthetic' }); return 'blob:synthetic'; },
        revokeObjectURL: (url) => { downloads.push({ revoked: url }); }
    };
    const window = { ShareSafeWorkflow: workflowModule, fetch: fetchImpl, setTimeout: (callback) => callback() };
    const context = { window, document, fetch: fetchImpl, URL: URLApi, Blob, TextEncoder, TextDecoder, console };
    const source = fs.readFileSync(path.join(__dirname, '../../main/resources/static/app.js'), 'utf8');
    vm.runInNewContext(source, context, { filename: 'app.js' });
    return { elements, created, downloads, calls, file, findingText, sourceText };
}

test('browser UI scans only on explicit action, reviews safely, redacts selected spans, downloads, and resets', async () => {
    const app = setupApp();
    const fileInput = app.elements.get('file-input');
    fileInput.files = [app.file];
    await fileInput.trigger('change');

    assert.equal(app.calls.filter((call) => call.url === '/api/scans').length, 0, 'selecting a file must not scan');
    assert.match(app.elements.get('selected-file').textContent, /synthetic-report\.txt/);
    await app.elements.get('scan-button').trigger('click');

    const scanCalls = app.calls.filter((call) => call.url === '/api/scans');
    assert.equal(scanCalls.length, 1);
    assert.equal(scanCalls[0].options.headers['X-File-Name'], 'synthetic-report.txt');
    assert.equal(app.elements.get('finding-count').textContent, '1 finding detected · 0 selected');
    const findingCard = app.elements.get('findings-list').children[0];
    const checkbox = findingCard.children[0].children[0];
    const context = findingCard.children[0].children[1].children[1];
    assert.equal(context.textContent, app.findingText);
    assert.equal(context.children.length, 0, 'context is text, not inserted markup');
    assert.equal(checkbox.checked, false);

    checkbox.checked = true;
    await checkbox.trigger('change');
    assert.equal(app.elements.get('finding-count').textContent, '1 finding detected · 1 selected');
    await app.elements.get('redact-button').trigger('click');
    assert.equal(app.elements.get('download-panel').hidden, false);
    assert.equal(app.elements.get('download-name').textContent, 'synthetic-report.sanitized.txt');
    await app.elements.get('download-button').trigger('click');
    const blobRecord = app.downloads.find((record) => record.blob);
    assert.equal(await blobRecord.blob.text(), 'Contact [REDACTED]');
    assert.equal(blobRecord.blob.type, 'text/plain;charset=utf-8');
    assert.deepEqual(app.downloads.find((record) => record.revoked), { revoked: 'blob:synthetic' });
    const anchor = app.created.find((element) => element.id === 'a');
    assert.equal(anchor.download, 'synthetic-report.sanitized.txt');
    assert.equal(anchor.clicked, true);

    await app.elements.get('reset-button').trigger('click');
    assert.equal(app.elements.get('file-input').files.length, 0);
    assert.equal(app.elements.get('selected-file').textContent, 'No file selected');
    assert.equal(app.elements.get('findings-panel').hidden, true);
    assert.equal(app.elements.get('download-panel').hidden, true);
    assert.equal(app.elements.get('file-input').focused, true);
});

test('browser UI explains an empty scan and hides redaction controls', async () => {
    const app = setupApp([]);
    const fileInput = app.elements.get('file-input');
    fileInput.files = [app.file];
    await fileInput.trigger('change');
    await app.elements.get('scan-button').trigger('click');

    assert.equal(app.elements.get('finding-count').textContent, '0 findings detected · 0 selected');
    assert.equal(app.elements.get('no-findings').hidden, false);
    assert.equal(app.elements.get('redact-button').hidden, true);
    assert.match(app.elements.get('workflow-status').textContent, /No likely sensitive values/);
});

test('clears the native picker after capturing a file so the same file can be selected again', async () => {
    const app = setupApp([]);
    const input = app.elements.get('file-input');
    input.files = [app.file];
    input.value = 'C:\\fakepath\\synthetic-report.txt';
    await input.trigger('change');
    assert.equal(input.value, '');
    assert.equal(app.elements.get('selected-file').textContent, app.file.name + ' · ' + app.file.size + ' bytes');
    input.files = [app.file];
    await input.trigger('change');
    assert.equal(app.elements.get('selected-file').textContent, app.file.name + ' · ' + app.file.size + ' bytes');
    assert.equal(app.calls.filter((call) => call.url === '/api/scans').length, 0);
});

test('renders a hostile filename as plain text', async () => {
    const app = setupApp([]);
    app.file.name = '<img src=x onerror=alert(1)>.txt';
    const input = app.elements.get('file-input');
    input.files = [app.file];
    await input.trigger('change');
    const shown = app.elements.get('selected-file');
    assert.match(shown.textContent, /^<img src=x onerror=alert\(1\)>\.txt/);
    assert.equal(shown.children.length, 0);
});

test('allows clearing an in-flight scan and ignores its late response', async () => {
    let resolveScan;
    let scanOptions;
    const app = setupApp([], (_url, options) => {
        scanOptions = options;
        return new Promise((resolve) => { resolveScan = resolve; });
    });
    const input = app.elements.get('file-input');
    input.files = [app.file];
    await input.trigger('change');
    const pendingClick = app.elements.get('scan-button').trigger('click');
    assert.equal(app.elements.get('reset-button').disabled, false);
    await app.elements.get('reset-button').trigger('click');
    assert.equal(input.files.length, 0);
    assert.equal(app.elements.get('findings-panel').hidden, true);
    resolveScan({ ok: true, json: async () => ({ scanId: 'late-ui-scan', findings: [] }) });
    await pendingClick;
    assert.equal(app.elements.get('findings-panel').hidden, true);
    assert.equal(app.elements.get('selected-file').textContent, 'No file selected');
    assert.equal(scanOptions.signal.aborted, true);
});
