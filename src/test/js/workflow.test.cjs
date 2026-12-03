const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createWorkflow, MAX_FILE_BYTES, requestFilename, sanitizedFilename } = require('../../main/resources/static/workflow.js');

const encoder = new TextEncoder();

function makeFile(name, text) {
    const bytes = encoder.encode(text);
    return {
        name,
        size: bytes.length,
        arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    };
}

function makeByteFile(name, bytes) {
    return {
        name,
        size: bytes.length,
        arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    };
}

function response(body, ok = true, status = 200) {
    return { ok, status, json: async () => body };
}

function finding(id, start, end, extra = {}) {
    return { id, type: 'EMAIL', span: { start, end }, line: 1, column: 1, context: '<synthetic context>', ...extra };
}

test('accepts only non-empty .txt files up to the 5 MiB boundary', () => {
    let requests = 0;
    const workflow = createWorkflow({ fetchImpl: async () => { requests += 1; return response({ scanId: 's', findings: [] }); } });
    assert.equal(workflow.selectFile(makeFile('notes.txt', 'abc')).file.name, 'notes.txt');
    assert.equal(requests, 0, 'selection must not submit automatically');
    assert.equal(workflow.selectFile(makeFile('notes.pdf', 'abc')).error, 'Choose a .txt file.');
    assert.equal(workflow.selectFile({ name: 'empty.txt', size: 0 }).error, 'The selected file is empty.');
    assert.equal(workflow.selectFile({ name: 'large.txt', size: MAX_FILE_BYTES + 1 }).error, 'Files must be 5 MiB or smaller.');
    assert.equal(workflow.selectFile({ name: 'limit.txt', size: MAX_FILE_BYTES }).file.name, 'limit.txt');
});

test('posts raw file bytes with the existing scan request contract and accepts findings', async () => {
    let request;
    const file = makeFile('notes.txt', 'abc alice@example.test');
    const workflow = createWorkflow({ fetchImpl: async (url, options) => {
        request = { url, options };
        return response({ scanId: 'scan-1', findings: [finding('f-1', 4, 22)] });
    } });
    workflow.selectFile(file);
    const state = await workflow.scan();
    assert.equal(request.url, '/api/scans');
    assert.equal(request.options.method, 'POST');
    assert.equal(request.options.headers['Content-Type'], 'application/octet-stream');
    assert.equal(request.options.headers['X-File-Name'], 'notes.txt');
    assert.equal(request.options.headers['X-File-Name-Encoded'], 'notes.txt');
    assert.equal(request.options.body, file);
    assert.equal(state.scan.scanId, 'scan-1');
    assert.equal(state.scan.findings.length, 1);
    assert.equal(state.selectedIds.size, 0, 'findings require explicit user selection');
});

test('uses a safe ASCII request filename for browsers that cannot send Unicode header values', async () => {
    let sentName;
    let encodedName;
    const workflow = createWorkflow({ fetchImpl: async (_url, options) => {
        sentName = options.headers['X-File-Name'];
        encodedName = options.headers['X-File-Name-Encoded'];
        return response({ scanId: 'scan-name', findings: [] });
    } });
    workflow.selectFile(makeFile('résumé 😀.txt', 'ordinary'));
    await workflow.scan();
    assert.equal(sentName, 'r_sum_ __.txt');
    assert.equal(encodedName, 'r%C3%A9sum%C3%A9%20%F0%9F%98%80.txt');
    assert.equal(requestFilename('file.txt'), 'file.txt');
});

test('reports safe API and network failures without claiming a successful scan', async () => {
    const failedResponse = createWorkflow({ fetchImpl: async () => response({ code: 'INVALID_UTF8' }, false, 400) });
    failedResponse.selectFile(makeFile('bad.txt', 'synthetic'));
    const failureState = await failedResponse.scan();
    assert.match(failureState.error, /UTF-8/);
    assert.equal(failureState.scan, null);

    const networkFailure = createWorkflow({ fetchImpl: async () => { throw new Error('private implementation detail'); } });
    networkFailure.selectFile(makeFile('notes.txt', 'synthetic'));
    const networkState = await networkFailure.scan();
    assert.equal(networkState.error, 'ShareSafe could not reach the local scan service. Check that the application is running and try again.');
    assert.equal(networkState.scan, null);
});

test('rejects unreadable API JSON, malformed UTF-8, and NUL data with safe errors', async () => {
    const unreadable = createWorkflow({ fetchImpl: async () => ({ ok: true, json: async () => { throw new Error('raw internal error'); } }) });
    unreadable.selectFile(makeFile('unreadable.txt', 'text'));
    assert.match((await unreadable.scan()).error, /unreadable response/i);

    for (const [name, bytes, expected] of [
        ['invalid.txt', Uint8Array.from([0xC3, 0x28]), /UTF-8/],
        ['nul.txt', Uint8Array.from([0x61, 0x00, 0x62]), /binary data/]
    ]) {
        const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-input-check', findings: [] }) });
        workflow.selectFile(makeByteFile(name, bytes));
        const state = await workflow.scan();
        assert.match(state.error, expected);
        assert.equal(state.scan, null);
    }
});

test('handles a successful scan with no findings', async () => {
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-empty', findings: [] }) });
    workflow.selectFile(makeFile('clean.txt', 'ordinary text'));
    const state = await workflow.scan();
    assert.deepEqual(state.scan.findings, []);
    assert.equal(state.selectedIds.size, 0);
});

test('rejects malformed finding data and duplicate finding identifiers', async () => {
    for (const findings of [
        [finding('duplicate', 0, 1), finding('duplicate', 1, 2)],
        [finding('bad-line', 0, 1, { line: 0 })],
        [finding('bad-context', 0, 1, { context: { text: 'not text' } })],
        [finding('zero-length', 1, 1)],
        [finding('out-of-range', 0, 3)]
    ]) {
        const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-malformed', findings }) });
        workflow.selectFile(makeFile('malformed.txt', 'ab'));
        const state = await workflow.scan();
        assert.equal(state.scan, null);
        assert.match(state.error, /invalid/i);
    }
});

test('exposes a loading state while the scan request is pending', async () => {
    let resolveRequest;
    const workflow = createWorkflow({ fetchImpl: () => new Promise((resolve) => { resolveRequest = resolve; }) });
    workflow.selectFile(makeFile('pending.txt', 'ordinary'));
    const pending = workflow.scan();
    assert.equal(workflow.state.scanning, true);
    resolveRequest(response({ scanId: 'scan-pending', findings: [] }));
    await pending;
    assert.equal(workflow.state.scanning, false);
});

test('ignores a scan response that arrives after reset', async () => {
    let resolveRequest;
    const workflow = createWorkflow({ fetchImpl: () => new Promise((resolve) => { resolveRequest = resolve; }) });
    workflow.selectFile(makeFile('pending.txt', 'synthetic'));
    const pending = workflow.scan();
    workflow.reset();
    resolveRequest(response({ scanId: 'stale-scan', findings: [finding('stale', 0, 1)] }));
    await pending;
    assert.equal(workflow.state.file, null);
    assert.equal(workflow.state.scan, null);
    assert.equal(workflow.state.scanning, false);
});

test('ignores an old scan response after the selected file is replaced', async () => {
    let resolveRequest;
    const workflow = createWorkflow({ fetchImpl: () => new Promise((resolve) => { resolveRequest = resolve; }) });
    workflow.selectFile(makeFile('first.txt', 'first content'));
    const pending = workflow.scan();
    workflow.selectFile(makeFile('second.txt', 'second content'));
    resolveRequest(response({ scanId: 'stale-scan', findings: [] }));
    await pending;
    assert.equal(workflow.state.file.name, 'second.txt');
    assert.equal(workflow.state.scan, null);
    assert.equal(workflow.state.scanning, false);
});

test('does not send a second scan request while one is in progress', async () => {
    let calls = 0;
    let resolveRequest;
    const workflow = createWorkflow({ fetchImpl: () => { calls += 1; return new Promise((resolve) => { resolveRequest = resolve; }); } });
    workflow.selectFile(makeFile('pending.txt', 'ordinary'));
    const first = workflow.scan();
    const secondState = await workflow.scan();
    assert.equal(calls, 1);
    assert.equal(secondState.scanning, true);
    resolveRequest(response({ scanId: 'single-scan', findings: [] }));
    await first;
});

test('supports individual selection, deselection, select all, and deselect all', async () => {
    const workflow = createWorkflow({ fetchImpl: async () => response({
        scanId: 'scan-many', findings: [finding('one', 0, 1), finding('two', 2, 3)]
    }) });
    workflow.selectFile(makeFile('two.txt', 'a b'));
    await workflow.scan();
    workflow.toggleFinding('one', true);
    assert.deepEqual([...workflow.state.selectedIds], ['one']);
    assert.equal(workflow.redact(), '[REDACTED] b', 'an unselected finding must remain untouched');
    workflow.toggleFinding('one', false);
    assert.equal(workflow.state.selectedIds.size, 0);
    workflow.selectAll();
    assert.equal(workflow.state.selectedIds.size, 2);
    workflow.deselectAll();
    assert.equal(workflow.state.selectedIds.size, 0);
});

test('redacts selected UTF-16 spans after emoji and preserves LF and CRLF line endings', async () => {
    const text = '😀 alice@example.test\npassword=synthetic\r\nend';
    const start = text.indexOf('alice@example.test');
    const passStart = text.indexOf('synthetic');
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-unicode', findings: [
        finding('email', start, start + 'alice@example.test'.length),
        finding('password', passStart, passStart + 'synthetic'.length, { type: 'CREDENTIAL' })
    ] }) });
    workflow.selectFile(makeFile('unicode.txt', text));
    await workflow.scan();
    workflow.toggleFinding('email', true);
    workflow.toggleFinding('password', true);
    assert.equal(workflow.redact(), '😀 [REDACTED]\npassword=[REDACTED]\r\nend');
});

test('preserves line break sequences inside selected multiline findings', async () => {
    const text = 'BEGIN synthetic\r\nmaterial\nEND done';
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-lines', findings: [
        finding('pem', 0, text.indexOf(' done'))
    ] }) });
    workflow.selectFile(makeFile('multiline.txt', text));
    await workflow.scan();
    workflow.toggleFinding('pem', true);
    assert.equal(workflow.redact(), '[REDACTED]\r\n\n done');
});

test('merges overlapping and duplicate selected spans deterministically', async () => {
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-overlap', findings: [
        finding('outer', 2, 8), finding('inner', 4, 6), finding('duplicate', 2, 8)
    ] }) });
    workflow.selectFile(makeFile('overlap.txt', '0123456789'));
    await workflow.scan();
    workflow.selectAll();
    assert.equal(workflow.redact(), '01[REDACTED]89');
});

test('redacts adjacent selected spans independently and leaves unselected spans untouched', async () => {
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-adjacent', findings: [
        finding('first', 0, 2), finding('second', 2, 4), finding('third', 5, 7)
    ] }) });
    const original = makeFile('adjacent.txt', 'aabb cc');
    const originalBytes = await original.arrayBuffer();
    workflow.selectFile(original);
    await workflow.scan();
    workflow.toggleFinding('first', true);
    workflow.toggleFinding('second', true);
    assert.equal(workflow.redact(), '[REDACTED][REDACTED] cc');
    assert.deepEqual(new Uint8Array(await original.arrayBuffer()), new Uint8Array(originalBytes));
});

test('requires at least one explicit selection before redaction', async () => {
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-none', findings: [finding('f', 0, 1)] }) });
    workflow.selectFile(makeFile('one.txt', 'x'));
    await workflow.scan();
    assert.throws(() => workflow.redact(), /Select at least one finding/);
});

test('creates a separate sanitized filename and content', async () => {
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-download', findings: [finding('f', 0, 1)] }) });
    workflow.selectFile(makeFile('report.final.TXT', 'x'));
    await workflow.scan();
    workflow.toggleFinding('f', true);
    workflow.redact();
    const download = workflow.createDownload();
    assert.equal(download.filename, 'report.final.sanitized.txt');
    assert.equal(download.content, '[REDACTED]');
    assert.equal(sanitizedFilename('notes.txt'), 'notes.sanitized.txt');
});

test('preserves a leading UTF-8 BOM in the sanitized copy', async () => {
    const bytes = Uint8Array.from([0xEF, 0xBB, 0xBF, ...encoder.encode('alice@example.test')]);
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-bom', findings: [finding('f', 0, 18)] }) });
    workflow.selectFile(makeByteFile('bom.txt', bytes));
    await workflow.scan();
    workflow.toggleFinding('f', true);
    workflow.redact();
    assert.equal(workflow.createDownload().content, '\uFEFF[REDACTED]');
});

test('reset clears selected file, findings, selected IDs, errors, and generated output', async () => {
    const workflow = createWorkflow({ fetchImpl: async () => response({ scanId: 'scan-reset', findings: [finding('f', 0, 1)] }) });
    workflow.selectFile(makeFile('one.txt', 'x'));
    await workflow.scan();
    workflow.toggleFinding('f', true);
    workflow.redact();
    workflow.reset();
    assert.equal(workflow.state.file, null);
    assert.equal(workflow.state.scan, null);
    assert.equal(workflow.state.selectedIds.size, 0);
    assert.equal(workflow.state.sanitizedText, null);
    assert.equal(workflow.state.error, null);
});
