const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { basename, resolve } = require('node:path');
const { createWorkflow } = require('../src/main/resources/static/workflow.js');

const fixturePath = resolve(process.argv[2] || 'docs/evidence-pack/synthetic-demo.txt');
const serviceOrigin = 'http://127.0.0.1:8080';

function sha256(bytes) {
    return createHash('sha256').update(bytes).digest('hex');
}

async function main() {
    const originalBefore = await readFile(fixturePath);
    const hashBefore = sha256(originalBefore);
    const file = {
        name: basename(fixturePath),
        size: originalBefore.length,
        arrayBuffer: async () => originalBefore.buffer.slice(
            originalBefore.byteOffset,
            originalBefore.byteOffset + originalBefore.byteLength
        )
    };
    const workflow = createWorkflow({
        fetchImpl: (url, options) => fetch(new URL(url, serviceOrigin), {
            ...options,
            headers: { ...options.headers, Origin: serviceOrigin },
            body: originalBefore
        })
    });

    const selection = workflow.selectFile(file);
    assert.equal(selection.error, null, 'synthetic fixture should be accepted by the workflow');
    const scanState = await workflow.scan();
    assert.equal(scanState.error, null, 'local scan should succeed');
    assert.ok(scanState.scan, 'local API should return a scan');

    const email = scanState.scan.findings.find((finding) => finding.type === 'EMAIL');
    assert.ok(email, 'synthetic fixture should produce an email finding');
    workflow.toggleFinding(email.id, true);
    const sanitized = workflow.redact();
    assert.ok(sanitized.includes('[REDACTED]'), 'selected email should be redacted in memory');
    assert.ok(sanitized.includes('password=synthetic-demo-value'), 'unselected synthetic credential should remain');

    const download = workflow.createDownload();
    assert.equal(download.filename, 'synthetic-demo.sanitized.txt');
    const originalAfter = await readFile(fixturePath);
    const hashAfter = sha256(originalAfter);
    assert.equal(hashAfter, hashBefore, 'scan and redaction must leave the source fixture byte-identical');
    workflow.reset();

    console.log(JSON.stringify({
        result: 'PASS',
        verificationLevel: 'localhost HTTP API plus Node workflow module; no graphical browser or download dialog',
        fixture: basename(fixturePath),
        sourceBytes: originalBefore.length,
        findings: scanState.scan.findings.length,
        selectedCategory: email.type,
        sanitizedDownloadName: download.filename,
        sourceSha256Before: hashBefore,
        sourceSha256After: hashAfter,
        sourceUnchanged: true
    }, null, 2));
}

main().catch((error) => {
    console.error(`Original-preservation verification failed: ${error.message}`);
    process.exitCode = 1;
});
