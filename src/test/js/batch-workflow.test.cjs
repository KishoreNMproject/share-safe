const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createBatchWorkflow, MAX_FILES, MAX_TOTAL_BYTES, MAX_TOTAL_FINDINGS } = require('../../main/resources/static/batch-workflow.js');

const encoder = new TextEncoder();

function makeFile(name, text, relativePath = '') {
    const bytes = encoder.encode(text);
    return {
        name,
        size: bytes.length,
        webkitRelativePath: relativePath,
        arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    };
}

function sizedFile(name, size, relativePath = '') {
    return { name, size, webkitRelativePath: relativePath, arrayBuffer: async () => new ArrayBuffer(0) };
}

function finding(id, start, end, type = 'EMAIL') {
    return { id, type, span: { start, end }, line: 1, column: 1, context: 'synthetic context' };
}

function scanResponse(file, findings = [], overrides = {}) {
    const filename = file.name;
    const format = file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase();
    return { ok: true, json: async () => ({ filename, format, scanId: `scan-${filename}`, findings, ...overrides }) };
}

function workflowWith(routes = {}) {
    const calls = [];
    let active = 0;
    let maxActive = 0;
    const workflow = createBatchWorkflow({ fetchImpl: async (url, options) => {
        calls.push({ url, options });
        active += 1;
        maxActive = Math.max(maxActive, active);
        try {
            const value = routes[options.body.name];
            if (value instanceof Error) throw value;
            return typeof value === 'function' ? await value(options) : value || scanResponse(options.body);
        } finally {
            active -= 1;
        }
    } });
    return { workflow, calls, get maxActive() { return maxActive; } };
}

test('scans nested supported files sequentially and preserves each relative path and response identity', async () => {
    const harness = workflowWith({
        'private.md': (options) => scanResponse(options.body, [finding('same-id', 8, 25)]),
        'settings.json': (options) => scanResponse(options.body, [finding('json-id', 12, 29)])
    });
    const files = [
        makeFile('private.md', 'Contact alex@example.test', 'share/team/private.md'),
        makeFile('settings.json', '{"contact":"alex@example.test"}', 'share/team/settings.json')
    ];
    harness.workflow.selectFiles(files);
    const state = await harness.workflow.scan();

    assert.deepEqual(harness.calls.map((call) => call.options.headers['X-File-Name']), ['private.md', 'settings.json']);
    assert.equal(harness.maxActive, 1);
    assert.deepEqual(state.files.map((entry) => entry.relativePath), ['share/team/private.md', 'share/team/settings.json']);
    assert.deepEqual(state.files.map((entry) => entry.status), ['scanned', 'scanned']);
    assert.deepEqual(state.files.map((entry) => entry.selectedIds.size), [0, 0]);
    assert.equal(state.summary.scanned, 2);
    harness.workflow.selectAll();
    assert.equal(harness.workflow.state.summary.selected, 2);
    harness.workflow.deselectAll();
    assert.equal(harness.workflow.state.summary.selected, 0);
});

test('empty folder selection remains an explicit no-op', async () => {
    const harness = workflowWith();
    harness.workflow.selectFiles([]);
    const state = await harness.workflow.scan();
    assert.equal(state.summary.total, 0);
    assert.equal(state.scanning, false);
    assert.equal(harness.calls.length, 0);
});

test('sends an encoded Unicode basename and verifies the API returns the original name', async () => {
    let requestHeaders;
    const file = makeFile('résumé 😀.md', 'ordinary text', 'folder/résumé 😀.md');
    const workflow = createBatchWorkflow({ fetchImpl: async (_url, options) => {
        requestHeaders = options.headers;
        return scanResponse(options.body);
    } });
    workflow.selectFiles([file]);
    const state = await workflow.scan();
    assert.equal(requestHeaders['X-File-Name'], 'r_sum_ __.md');
    assert.equal(requestHeaders['X-File-Name-Encoded'], 'r%C3%A9sum%C3%A9%20%F0%9F%98%80.md');
    assert.equal(state.files[0].status, 'scanned');
    assert.equal(state.files[0].relativePath, 'folder/résumé 😀.md');
});

test('reports unsupported extensions and traversal paths without submitting them', async () => {
    const harness = workflowWith();
    harness.workflow.selectFiles([
        makeFile('readme.pdf', 'synthetic'),
        makeFile('escape.txt', 'Contact alex@example.test', '../outside/escape.txt'),
        makeFile('absolute.txt', 'synthetic', 'C:\\outside\\absolute.txt')
    ]);
    assert.equal(harness.workflow.state.incomplete, false, 'selection alone is not a completed scan');
    const state = await harness.workflow.scan();
    assert.equal(harness.calls.length, 0);
    assert.equal(state.summary.unsupported, 1);
    assert.equal(state.summary.skipped, 2);
    assert.equal(state.incomplete, false, 'no scan ran because no supported file was queued');
    assert.ok(state.files.every((entry) => entry.status !== 'scanned'));
});

test('keeps duplicate finding IDs isolated by file and redacts only the selected file', async () => {
    const harness = workflowWith({
        'notes.txt': (options) => scanResponse(options.body, [finding('duplicate', 8, 25)])
    });
    harness.workflow.selectFiles([
        makeFile('notes.txt', 'Contact alex@example.test', 'first/notes.txt'),
        makeFile('notes.txt', 'Contact alex@example.test', 'second/notes.txt')
    ]);
    await harness.workflow.scan();
    const [first, second] = harness.workflow.state.files;
    const originalBytes = await first.file.arrayBuffer();
    harness.workflow.toggleFinding(first.key, 'duplicate', true);
    assert.equal(harness.workflow.state.summary.selected, 1);
    assert.equal(harness.workflow.redact(first.key), 'Contact [REDACTED]');
    assert.throws(() => harness.workflow.redact(second.key), /Select at least one finding/);
    const firstDownload = harness.workflow.createDownload(first.key);
    assert.equal(firstDownload.content, 'Contact [REDACTED]');
    assert.equal(firstDownload.type, 'text/plain;charset=utf-8');
    assert.match(firstDownload.filename, /first__notes\.sanitized\.txt/);
    assert.throws(() => harness.workflow.createDownload(second.key), /Select at least one finding/);
    assert.deepEqual(new Uint8Array(await first.file.arrayBuffer()), new Uint8Array(originalBytes));
});

test('creates unique output names for repeated relative paths', async () => {
    const harness = workflowWith({
        'notes.txt': (options) => scanResponse(options.body, [finding('id', 8, 25)])
    });
    harness.workflow.selectFiles([
        makeFile('notes.txt', 'Contact alex@example.test', 'same/notes.txt'),
        makeFile('notes.txt', 'Contact alex@example.test', 'same/notes.txt')
    ]);
    await harness.workflow.scan();
    const [first, second] = harness.workflow.state.files;
    harness.workflow.toggleFinding(first.key, 'id', true);
    harness.workflow.toggleFinding(second.key, 'id', true);
    harness.workflow.redact(first.key);
    harness.workflow.redact(second.key);
    assert.notEqual(harness.workflow.createDownload(first.key).filename, harness.workflow.createDownload(second.key).filename);
});

test('rejects more than the selected-file count or aggregate-byte limit before requests', () => {
    const harness = workflowWith();
    harness.workflow.selectFiles(Array.from({ length: MAX_FILES }, (_, index) => sizedFile(`file${index}.txt`, 1)));
    assert.equal(harness.workflow.state.canScan, true);
    harness.workflow.selectFiles(Array.from({ length: MAX_FILES + 1 }, (_, index) => sizedFile(`file${index}.txt`, 1)));
    assert.equal(harness.workflow.state.canScan, false);
    assert.match(harness.workflow.state.error, /100/);
    assert.equal(harness.calls.length, 0);

    harness.workflow.selectFiles([sizedFile('at-limit.txt', MAX_TOTAL_BYTES)]);
    assert.equal(harness.workflow.state.canScan, true);
    harness.workflow.selectFiles([sizedFile('over-limit.txt', MAX_TOTAL_BYTES + 1)]);
    assert.equal(harness.workflow.state.canScan, false);
    assert.match(harness.workflow.state.error, /25 MiB/);
});

test('skips oversized files but scans other files and marks folder incomplete', async () => {
    const harness = workflowWith();
    harness.workflow.selectFiles([
        sizedFile('large.txt', 5 * 1024 * 1024 + 1, 'folder/large.txt'),
        makeFile('small.txt', 'ordinary text', 'folder/small.txt')
    ]);
    const state = await harness.workflow.scan();
    assert.deepEqual(state.files.map((entry) => entry.status), ['skipped', 'scanned']);
    assert.equal(state.summary.skipped, 1);
    assert.equal(state.summary.scanned, 1);
    assert.equal(state.incomplete, true);
    assert.equal(harness.calls.length, 1);
});

test('reports an empty supported file before any request is made', () => {
    const harness = workflowWith();
    harness.workflow.selectFiles([makeFile('empty.txt', '')]);
    const state = harness.workflow.state;
    assert.equal(state.files[0].status, 'failed');
    assert.match(state.files[0].message, /empty/i);
    assert.equal(state.canScan, false);
    assert.equal(harness.calls.length, 0);
});

test('stops explicitly when the aggregate finding limit would be exceeded', async () => {
    const manyFirst = Array.from({ length: MAX_TOTAL_FINDINGS }, (_, index) => finding(`first-${index}`, 0, 1));
    const harness = workflowWith({
        'first.txt': (options) => scanResponse(options.body, manyFirst),
        'second.txt': (options) => scanResponse(options.body, [finding('last', 0, 1)])
    });
    harness.workflow.selectFiles([
        makeFile('first.txt', 'x', 'first.txt'),
        makeFile('second.txt', 'x', 'second.txt'),
        makeFile('third.txt', 'x', 'third.txt')
    ]);
    const state = await harness.workflow.scan();
    assert.deepEqual(state.files.map((entry) => entry.status), ['scanned', 'skipped', 'skipped']);
    assert.equal(state.summary.findings, MAX_TOTAL_FINDINGS);
    assert.equal(state.incomplete, true);
    assert.equal(harness.calls.length, 2);
    assert.match(state.files[1].message, /finding limit/i);
});

test('continues after one per-file API failure and reports partial results', async () => {
    const harness = workflowWith({ 'bad.md': new Error('synthetic network fail') });
    harness.workflow.selectFiles([
        makeFile('bad.md', 'synthetic', 'bad.md'),
        makeFile('good.txt', 'ordinary', 'good.txt')
    ]);
    const state = await harness.workflow.scan();
    assert.deepEqual(state.files.map((entry) => entry.status), ['failed', 'scanned']);
    assert.equal(state.summary.failed, 1);
    assert.equal(state.summary.scanned, 1);
    assert.equal(state.incomplete, true);
});

test('cancel aborts the active request, preserves completed results, and marks remaining work skipped', async () => {
    let resolveSecond;
    let secondOptions;
    const harness = workflowWith({
        'first.txt': (options) => scanResponse(options.body, []),
        'second.txt': (options) => { secondOptions = options; return new Promise((resolve) => { resolveSecond = resolve; }); }
    });
    harness.workflow.selectFiles([
        makeFile('first.txt', 'ordinary', 'first.txt'),
        makeFile('second.txt', 'ordinary', 'second.txt'),
        makeFile('third.txt', 'ordinary', 'third.txt')
    ]);
    const pending = harness.workflow.scan();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(harness.workflow.state.scanning, true);
    harness.workflow.cancel();
    resolveSecond(scanResponse(secondOptions.body));
    await pending;
    assert.deepEqual(harness.workflow.state.files.map((entry) => entry.status), ['scanned', 'skipped', 'skipped']);
    assert.equal(secondOptions.signal.aborted, true);
    assert.equal(harness.workflow.state.incomplete, true);
});

test('reset during scanning clears every file and ignores late responses', async () => {
    let resolveResponse;
    const harness = workflowWith({
        'pending.txt': (options) => new Promise((resolve) => { resolveResponse = () => resolve(scanResponse(options.body)); })
    });
    harness.workflow.selectFiles([makeFile('pending.txt', 'ordinary', 'nested/pending.txt')]);
    const pending = harness.workflow.scan();
    await new Promise((resolve) => setImmediate(resolve));
    harness.workflow.reset();
    resolveResponse();
    await pending;
    assert.equal(harness.workflow.state.files.length, 0);
    assert.equal(harness.workflow.state.scanning, false);
    assert.equal(harness.workflow.state.summary.total, 0);
});

test('repeated selection replaces old files, and no-findings files remain explicit', async () => {
    const harness = workflowWith();
    harness.workflow.selectFiles([makeFile('old.txt', 'old', 'old.txt')]);
    harness.workflow.selectFiles([makeFile('clean.json', '{"status":"clean"}', 'nested/clean.json')]);
    const state = await harness.workflow.scan();
    assert.equal(state.files.length, 1);
    assert.equal(state.files[0].relativePath, 'nested/clean.json');
    assert.equal(state.files[0].status, 'scanned');
    assert.deepEqual(state.files[0].findings, []);
    assert.equal(state.summary.scanned, 1);
    assert.throws(() => harness.workflow.redact(state.files[0].key), /Select at least one finding/);
    harness.workflow.selectAll();
    assert.equal(harness.workflow.state.summary.selected, 0);
});

test('reports invalid response identity as a per-file failure', async () => {
    const harness = workflowWith({
        'wrong.json': (options) => scanResponse(options.body, [], { filename: 'other.json' })
    });
    harness.workflow.selectFiles([makeFile('wrong.json', '{"ok":true}', 'wrong.json')]);
    const state = await harness.workflow.scan();
    assert.equal(state.files[0].status, 'failed');
    assert.match(state.files[0].message, /invalid response/i);
});
