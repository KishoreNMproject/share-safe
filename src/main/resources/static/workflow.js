(function (root, factory) {
    const workflow = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = workflow;
    }
    if (root) {
        root.ShareSafeWorkflow = workflow;
    }
}(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';

    const MAX_FILE_BYTES = 5 * 1024 * 1024;
    const DEFAULT_EXTENSIONS = ['txt'];
    const REPLACEMENT = '[REDACTED]';
    const ERROR_MESSAGES = Object.freeze({
        EMPTY_FILE: 'The selected file is empty.',
        FILE_TOO_LARGE: 'This file is larger than the 5 MiB limit.',
        INVALID_UTF8: 'This file is not valid UTF-8 text.',
        NUL_BYTE: 'This file contains unsupported binary data.',
        BINARY_CONTENT: 'This file contains binary control data and cannot be scanned as text.',
        MALFORMED_STRUCTURED_TEXT: 'This JSON or XML file is malformed or uses unsupported XML features.',
        SCAN_BUSY: 'The local scanner is busy. Try again shortly.',
        UNSUPPORTED_FILE_TYPE: 'Choose a supported text file.',
        UNSUPPORTED_MEDIA_TYPE: 'ShareSafe could not send this file in the supported format.',
        TOO_MANY_FINDINGS: 'This file produced too many findings to review safely.',
        INVALID_FILE_NAME: 'The selected filename is not supported.'
    });

    function validateFile(file) {
        const extensions = arguments.length > 1 ? arguments[1] : DEFAULT_EXTENSIONS;
        if (!file || typeof file.name !== 'string' || !extensions.includes(file.name.split('.').pop().toLowerCase()) || !file.name.includes('.')) {
            return extensions.length === 1 && extensions[0] === 'txt' ? 'Choose a .txt file.' : 'Choose a supported text file.';
        }
        if (!Number.isFinite(file.size) || file.size === 0) {
            return 'The selected file is empty.';
        }
        if (file.size > MAX_FILE_BYTES) {
            return 'Files must be 5 MiB or smaller.';
        }
        return null;
    }

    function sanitizedFilename(filename) {
        const basename = String(filename || 'file.txt').replace(/^.*[\\/]/, '');
        const extension = basename.includes('.') ? basename.split('.').pop().toLowerCase() : 'txt';
        const stem = basename.includes('.') ? basename.slice(0, basename.lastIndexOf('.')) : basename;
        return `${stem || 'file'}.sanitized.${extension}`;
    }

    function requestFilename(filename) {
        const safeName = String(filename || 'sharesafe-upload.txt').replace(/[^\x20-\x7E]/g, '_');
        return safeName.includes('.') ? safeName : 'sharesafe-upload.txt';
    }

    function errorForCode(code) {
        return ERROR_MESSAGES[code] || 'The scan could not be completed. Check the file and try again.';
    }

    function safeFailureMessage(error) {
        const message = error && typeof error.message === 'string' ? error.message : '';
        if (message.startsWith('The local scan service returned') || Object.values(ERROR_MESSAGES).includes(message)) {
            return message;
        }
        return 'ShareSafe could not reach the local scan service. Check that the application is running and try again.';
    }

    function snapshot(state) {
        return { ...state, selectedIds: new Set(state.selectedIds) };
    }

    function createWorkflow(options) {
        const fetchImpl = options && options.fetchImpl ? options.fetchImpl : (...args) => fetch(...args);
        const allowedExtensions = options && Array.isArray(options.allowedExtensions) ? options.allowedExtensions : DEFAULT_EXTENSIONS;
        let state = {
            file: null,
            scan: null,
            originalText: null,
            hadBom: false,
            selectedIds: new Set(),
            sanitizedText: null,
            error: null,
            scanning: false
        };
        let scanGeneration = 0;
        let scanController = null;

        function invalidatePendingScan() {
            scanGeneration += 1;
            if (scanController) {
                scanController.abort();
                scanController = null;
            }
        }

        function getState() {
            return snapshot(state);
        }

        function selectFile(file) {
            invalidatePendingScan();
            const validationError = validateFile(file, allowedExtensions);
            state = { ...state, file: validationError ? null : file, scan: null, originalText: null,
                hadBom: false, selectedIds: new Set(), sanitizedText: null, error: validationError, scanning: false };
            return getState();
        }

        async function scan() {
            if (state.scanning) return getState();
            if (!state.file) {
                state = { ...state, error: state.error || 'Choose a supported text file before scanning.' };
                return getState();
            }
            const file = state.file;
            const generation = ++scanGeneration;
            const controller = new AbortController();
            scanController = controller;
            state = { ...state, scanning: true, error: null, scan: null, selectedIds: new Set(), sanitizedText: null };
            try {
                const response = await fetchImpl('/api/scans', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': requestFilename(file.name),
                        'X-File-Name-Encoded': encodeURIComponent(file.name) },
                    body: file,
                    signal: controller.signal
                });
                let body;
                try {
                    body = await response.json();
                } catch {
                    throw new Error('The local scan service returned an unreadable response.');
                }
                if (!response.ok) {
                    throw new Error(errorForCode(body && body.code));
                }
                if (generation !== scanGeneration) return getState();
                if (!body || typeof body.scanId !== 'string' || body.scanId.length === 0 || !Array.isArray(body.findings)) {
                    throw new Error('The local scan service returned an invalid response.');
                }
                const bytes = new Uint8Array(await file.arrayBuffer());
                if (generation !== scanGeneration) return getState();
                const hadBom = bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF;
                let originalText;
                try {
                    originalText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
                } catch {
                    throw new Error(errorForCode('INVALID_UTF8'));
                }
                if (originalText.includes('\0')) {
                    throw new Error(errorForCode('NUL_BYTE'));
                }
                const findingIds = new Set();
                for (const finding of body.findings) {
                    if (!finding || typeof finding.id !== 'string' || finding.id.length === 0 || typeof finding.type !== 'string'
                            || !['EMAIL', 'PHONE', 'CREDENTIAL', 'API_TOKEN', 'PRIVATE_KEY'].includes(finding.type)
                            || findingIds.has(finding.id)
                            || !Number.isInteger(finding.line) || finding.line < 1
                            || !Number.isInteger(finding.column) || finding.column < 1
                            || typeof finding.context !== 'string'
                            || !finding.span || !Number.isInteger(finding.span.start) || !Number.isInteger(finding.span.end)
                            || finding.span.start < 0 || finding.span.end <= finding.span.start
                            || finding.span.end > originalText.length) {
                        throw new Error('The local scan service returned an invalid finding.');
                    }
                    findingIds.add(finding.id);
                }
                if (generation !== scanGeneration) return getState();
                scanController = null;
                state = { ...state, scan: body, originalText, hadBom, selectedIds: new Set(), scanning: false, error: null };
            } catch (error) {
                if (generation !== scanGeneration) return getState();
                scanController = null;
                state = { ...state, scan: null, originalText: null, selectedIds: new Set(), sanitizedText: null,
                    scanning: false, error: safeFailureMessage(error) };
            }
            return getState();
        }

        function toggleFinding(id, selected) {
            if (!state.scan || !state.scan.findings.some((finding) => finding.id === id)) {
                return getState();
            }
            const selectedIds = new Set(state.selectedIds);
            if (selected) selectedIds.add(id);
            else selectedIds.delete(id);
            state = { ...state, selectedIds, sanitizedText: null, error: null };
            return getState();
        }

        function selectAll() {
            state = { ...state, selectedIds: new Set((state.scan ? state.scan.findings : []).map((finding) => finding.id)), sanitizedText: null };
            return getState();
        }

        function deselectAll() {
            state = { ...state, selectedIds: new Set(), sanitizedText: null };
            return getState();
        }

        function redact() {
            if (!state.originalText || state.selectedIds.size === 0) {
                throw new Error('Select at least one finding to create a sanitized copy.');
            }
            const ranges = state.scan.findings
                .filter((finding) => state.selectedIds.has(finding.id))
                .map(({ span }) => ({ start: span.start, end: span.end }))
                .sort((a, b) => a.start - b.start || a.end - b.end);
            const merged = [];
            for (const range of ranges) {
                const prior = merged[merged.length - 1];
                if (prior && range.start < prior.end) {
                    prior.end = Math.max(prior.end, range.end);
                } else {
                    merged.push({ ...range });
                }
            }
            let output = state.originalText;
            for (let index = merged.length - 1; index >= 0; index -= 1) {
                const { start, end } = merged[index];
                const selectedText = output.slice(start, end);
                const lineBreaks = selectedText.match(/\r\n|\r|\n/g) || [];
                output = output.slice(0, start) + REPLACEMENT + lineBreaks.join('') + output.slice(end);
            }
            state = { ...state, sanitizedText: output, error: null };
            return output;
        }

        function createDownload() {
            if (state.sanitizedText === null) {
                throw new Error('Create a sanitized copy before downloading.');
            }
            return {
                filename: sanitizedFilename(state.file.name),
                content: `${state.hadBom ? '\uFEFF' : ''}${state.sanitizedText}`
            };
        }

        function reset() {
            invalidatePendingScan();
            state = { file: null, scan: null, originalText: null, hadBom: false, selectedIds: new Set(),
                sanitizedText: null, error: null, scanning: false };
            return getState();
        }

        return { get state() { return getState(); }, selectFile, scan, toggleFinding, selectAll, deselectAll, redact, createDownload, reset };
    }

    return { MAX_FILE_BYTES, createWorkflow, requestFilename, safeFailureMessage, sanitizedFilename, validateFile };
}));
