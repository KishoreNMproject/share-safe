const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const workflowModule = require('../../main/resources/static/workflow.js');
const batchModule = require('../../main/resources/static/batch-workflow.js');

class FakeElement {
    constructor(tag = '') {
        this.tagName = tag.toUpperCase(); this.children = []; this.listeners = new Map(); this.attributes = {};
        this.textContent = ''; this.hidden = false; this.disabled = false; this.checked = false; this.files = [];
        this.classList = { toggle: (name, enabled) => { this.className = enabled ? name : ''; } };
    }
    addEventListener(name, callback) { this.listeners.set(name, callback); }
    async trigger(name) { return this.listeners.has(name) ? this.listeners.get(name)({ target: this }) : undefined; }
    setAttribute(name, value) { this.attributes[name] = value; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    focus() { this.focused = true; }
    click() { this.clicked = true; }
    remove() { this.removed = true; }
    set value(next) { this._value = next; if (next === '') this.files = []; }
    get value() { return this._value || ''; }
}

function makeFile(name, text, relativePath = '') {
    const bytes = new TextEncoder().encode(text);
    return { name, size: bytes.length, webkitRelativePath: relativePath,
        arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}
function findByTag(node, tag) {
    if (node.tagName === tag.toUpperCase()) return node;
    for (const child of node.children) { const found = findByTag(child, tag); if (found) return found; }
    return null;
}
function findByText(node, text) {
    if (node.textContent === text) return node;
    for (const child of node.children) { const found = findByText(child, text); if (found) return found; }
    return null;
}

function setupApp(file = makeFile('synthetic.txt', 'Contact alex@example.test'), apiResponse) {
    const ids = ['file-input', 'folder-input', 'selected-files', 'scan-button', 'cancel-button', 'reset-button',
        'workflow-status', 'results-panel', 'summary', 'progress', 'batch-tools', 'file-results',
        'select-all-button', 'deselect-all-button', 'application-status'];
    const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
    const created = []; const downloads = []; const calls = [];
    const document = {
        getElementById: (id) => elements.get(id),
        createElement: (tag) => { const element = new FakeElement(tag); created.push(element); return element; },
        body: { append: (element) => { element.appended = true; } }
    };
    const response = (body) => ({ ok: true, json: async () => body });
    const findingText = '<img src=x onerror=alert(1)>';
    const fetchImpl = async (url, options) => {
        calls.push({ url, options });
        if (url === '/api/status') return response({ application: 'ShareSafe', status: 'UP' });
        if (apiResponse) return apiResponse(url, options);
        const filename = options.body.name.replace(/[^\x20-\x7E]/g, '_');
        const format = options.body.name.slice(options.body.name.lastIndexOf('.') + 1).toLowerCase();
        return response({ scanId: 'scan-ui', filename, format, findings: [
            { id: 'finding-ui', type: 'EMAIL', span: { start: 8, end: 25 }, line: 1, column: 9, context: findingText }
        ] });
    };
    const urlApi = { createObjectURL: (blob) => { downloads.push({ blob, url: 'blob:synthetic' }); return 'blob:synthetic'; },
        revokeObjectURL: (url) => downloads.push({ revoked: url }) };
    const window = { ShareSafeWorkflow: workflowModule, ShareSafeBatchWorkflow: batchModule, fetch: fetchImpl, setTimeout: (fn) => fn() };
    const context = { window, document, URL: urlApi, Blob, TextEncoder, TextDecoder, AbortController, console };
    const source = fs.readFileSync(path.join(__dirname, '../../main/resources/static/app.js'), 'utf8');
    vm.runInNewContext(source, context, { filename: 'app.js' });
    return { elements, created, downloads, calls, file, findingText, fetchImpl };
}

test('browser UI scans only after action, renders findings as text, redacts, downloads, and resets', async () => {
    const app = setupApp(); const input = app.elements.get('file-input'); input.files = [app.file];
    await input.trigger('change');
    assert.equal(app.calls.filter((call) => call.url === '/api/scans').length, 0);
    assert.match(app.elements.get('selected-files').textContent, /1 selected/);
    await app.elements.get('scan-button').trigger('click');
    const scan = app.calls.find((call) => call.url === '/api/scans');
    assert.equal(scan.options.headers['X-File-Name'], 'synthetic.txt');
    const fileCard = app.elements.get('file-results').children[0];
    const checkbox = findByTag(fileCard, 'input');
    const context = fileCard.children.find((child) => child.tagName === 'UL').children[0].children[0].children[1].children[1];
    assert.equal(context.textContent, app.findingText);
    assert.equal(context.children.length, 0, 'context is text, not inserted markup');
    assert.equal(checkbox.checked, false, 'findings start unselected');
    checkbox.checked = true; await checkbox.trigger('change');
    assert.match(app.elements.get('summary').textContent, /1 selected/);
    const reviewedCard = app.elements.get('file-results').children[0];
    const redact = findByText(reviewedCard, 'Create sanitized copy (1 finding)');
    await redact.trigger('click');
    const redactedCard = app.elements.get('file-results').children[0];
    const downloadButton = redactedCard.children.find((child) => child.tagName === 'BUTTON' && child.textContent.startsWith('Download'));
    await downloadButton.trigger('click');
    const blob = app.downloads.find((record) => record.blob).blob;
    assert.equal(await blob.text(), 'Contact [REDACTED]');
    assert.equal(blob.type, 'text/plain;charset=utf-8');
    assert.deepEqual(app.downloads.find((record) => record.revoked), { revoked: 'blob:synthetic' });
    await app.elements.get('reset-button').trigger('click');
    assert.equal(app.elements.get('file-results').children.length, 0);
    assert.equal(app.elements.get('selected-files').textContent, 'No files selected');
    assert.equal(input.focused, true);
});

test('folder UI displays nested and unsupported files and submits only supported files', async () => {
    const folderFile = makeFile('notes.md', 'Contact alex@example.test', 'sample/nested/notes.md');
    const apiResponse = async (_url, options) => {
        const name = options.body.name;
        return { ok: true, json: async () => ({ filename: name, format: 'md', scanId: 'folder-scan', findings: [] }) };
    };
    const app = setupApp(folderFile, apiResponse); const input = app.elements.get('folder-input');
    input.files = [folderFile, makeFile('archive.pdf', 'placeholder', 'sample/archive.pdf')]; await input.trigger('change');
    assert.equal(app.calls.filter((call) => call.url === '/api/scans').length, 0);
    await app.elements.get('scan-button').trigger('click');
    assert.equal(app.calls.filter((call) => call.url === '/api/scans').length, 1);
    assert.match(app.elements.get('file-results').children[0].children[0].children[0].textContent, /nested\/notes.md/);
    assert.match(app.elements.get('file-results').children[1].children[0].children[1].textContent, /Unsupported/);
    assert.match(app.elements.get('summary').textContent, /1 scanned/);
    assert.match(app.elements.get('summary').textContent, /1 unsupported/);
});

test('folder picker visibly warns that symlinks are not identified or blocked', () => {
    const html = fs.readFileSync(path.join(__dirname, '../../main/resources/static/index.html'), 'utf8');
    const folderControl = html.match(/<label class="file-picker" for="folder-input">([\s\S]*?)<\/label>/);
    assert.ok(folderControl, 'folder picker control is present');
    assert.match(folderControl[1], /Browser folder selection cannot reliably identify or exclude symlinks\./);
    assert.match(folderControl[1], /Avoid selecting folders containing symlinks\./);
    assert.match(folderControl[1], /ShareSafe does not detect or block symlinks\./);
    assert.doesNotMatch(folderControl[1], /\shidden(?:\s|>|=)/i, 'warning is not hidden');
});

test('hostile filenames and contexts remain plain text in rendered file and finding nodes', async () => {
    const file = makeFile('<img src=x onerror=alert(1)>.txt', 'Contact alex@example.test');
    const app = setupApp(file); const input = app.elements.get('file-input'); input.files = [file]; await input.trigger('change');
    assert.equal(input.value, '');
    assert.equal(app.elements.get('selected-files').children.length, 0);
    await app.elements.get('scan-button').trigger('click');
    const card = app.elements.get('file-results').children[0];
    assert.equal(card.children[0].children[0].textContent, file.name);
    assert.equal(card.children[0].children[0].children.length, 0);
    const context = findByText(card, app.findingText);
    assert.ok(context); assert.equal(context.children.length, 0);
});

test('clear during an active folder request aborts it and ignores late results', async () => {
    let resolveRequest; let requestOptions;
    const app = setupApp(undefined, async (_url, options) => { requestOptions = options; return new Promise((resolve) => { resolveRequest = resolve; }); });
    const input = app.elements.get('file-input'); input.files = [makeFile('pending.txt', 'ordinary')]; await input.trigger('change');
    const pending = app.elements.get('scan-button').trigger('click');
    app.elements.get('reset-button').disabled = false; await app.elements.get('reset-button').trigger('click');
    resolveRequest({ ok: true, json: async () => ({ filename: 'pending.txt', format: 'txt', scanId: 'late', findings: [] }) });
    await pending;
    assert.equal(requestOptions.signal.aborted, true);
    assert.equal(app.elements.get('file-results').children.length, 0);
    assert.equal(app.elements.get('selected-files').textContent, 'No files selected');
});
