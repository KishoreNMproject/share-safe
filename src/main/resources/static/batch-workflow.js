(function (root, factory) {
    const api = factory(root.ShareSafeWorkflow || (typeof require === 'function' ? require('./workflow.js') : null));
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.ShareSafeBatchWorkflow = api;
}(typeof globalThis === 'object' ? globalThis : this, function (single) {
    'use strict';

    const MAX_FILES = 100;
    const MAX_FILE_BYTES = 5 * 1024 * 1024;
    const MAX_TOTAL_BYTES = 25 * 1024 * 1024;
    const MAX_TOTAL_FINDINGS = 1000;
    const SUPPORTED_EXTENSIONS = Object.freeze(['txt', 'md', 'csv', 'log', 'ini', 'conf', 'properties', 'env', 'java', 'js', 'ts', 'py', 'html', 'css', 'sql', 'sh', 'json', 'xml']);

    function normalizedPath(file) {
        const raw = typeof file.webkitRelativePath === 'string' && file.webkitRelativePath ? file.webkitRelativePath : file.name;
        const path = raw.replace(/\\/g, '/');
        if (typeof file.name !== 'string' || file.name.length > 255 || /[\\/\u0000-\u001f\u007f]/.test(file.name)
                || path.length > 4096 || path.startsWith('/') || /^[A-Za-z]:/.test(path)
                || path.split('/').some((part) => !part || part === '.' || part === '..' || /[\u0000-\u001f\u007f]/.test(part))) return null;
        return path;
    }

    function extension(path) { return path.slice(path.lastIndexOf('.') + 1).toLowerCase(); }
    function makeSummary(files) {
        const summary = { total: files.length, scanned: 0, unsupported: 0, failed: 0, skipped: 0, findings: 0, selected: 0 };
        for (const file of files) {
            if (file.status === 'scanned') { summary.scanned += 1; summary.findings += file.findings.length; summary.selected += file.selectedIds.size; }
            else if (file.status === 'unsupported') summary.unsupported += 1;
            else if (file.status === 'failed') summary.failed += 1;
            else if (file.status === 'skipped') summary.skipped += 1;
        }
        return summary;
    }

    function snapshot(state) {
        const files = state.files.map((file) => ({ ...file, selectedIds: new Set(file.selectedIds) }));
        const summary = makeSummary(files);
        return { ...state, files, summary, progress: { complete: files.filter((f) => !['queued', 'scanning'].includes(f.status)).length, total: files.length } };
    }

    function createBatchWorkflow(options = {}) {
        const fetchImpl = options.fetchImpl || ((...args) => fetch(...args));
        let state = { files: [], scanning: false, incomplete: false, error: null, canScan: false };
        let generation = 0;
        let activeController = null;
        let listeners = new Set();
        function emit() { const view = snapshot(state); listeners.forEach((listener) => listener(view)); return view; }
        function updateFile(key, updater) { state = { ...state, files: state.files.map((file) => file.key === key ? updater(file) : file) }; }

        function selectFiles(input) {
            cancel();
            const files = Array.from(input || []).map((file, index) => {
                const path = normalizedPath(file);
                const ext = path ? extension(path) : '';
                let status = 'queued'; let message = null;
                if (!path) { status = 'skipped'; message = 'Unsafe relative path; this file was not submitted.'; }
                else if (!SUPPORTED_EXTENSIONS.includes(ext)) { status = 'unsupported'; message = 'Unsupported file format; this file was not submitted.'; }
                else if (!Number.isFinite(file.size) || file.size <= 0) { status = 'failed'; message = 'This file is empty or has an invalid size.'; }
                return { key: `file-${index + 1}`, file, relativePath: path || String(file.name || 'invalid path'), status, message,
                    findings: [], selectedIds: new Set(), workflow: null, sanitizedText: null };
            });
            let error = null;
            if (files.length > MAX_FILES) error = `Select no more than ${MAX_FILES} files at a time.`;
            const bytes = files.reduce((sum, item) => sum + (Number.isFinite(item.file.size) ? item.file.size : 0), 0);
            if (!error && bytes > MAX_TOTAL_BYTES) error = 'Selected files exceed the 25 MiB total size limit.';
            state = { files, scanning: false, incomplete: false, error,
                canScan: !error && files.some((file) => file.status === 'queued') };
            return emit();
        }

        async function scan() {
            if (state.scanning || !state.canScan) return emit();
            const run = ++generation;
            state = { ...state, scanning: true, incomplete: state.files.some((file) => file.status !== 'queued'), error: null };
            emit();
            let findingsCount = 0;
            for (let index = 0; index < state.files.length; index += 1) {
                if (run !== generation) break;
                let item = state.files[index];
                if (item.status !== 'queued') continue;
                if (item.file.size > MAX_FILE_BYTES) {
                    updateFile(item.key, (current) => ({ ...current, status: 'skipped', message: 'This file exceeds the 5 MiB per-file limit.' }));
                    state = { ...state, incomplete: true }; emit(); continue;
                }
                item = state.files.find((file) => file.key === item.key);
                activeController = null;
                updateFile(item.key, (current) => ({ ...current, status: 'scanning' })); emit();
                const originalFetch = fetchImpl;
                // Child workflows use this bridge so cancellation can abort the active per-file request.
                const controller = new AbortController(); activeController = controller;
                const requestAware = single.createWorkflow({
                    allowedExtensions: SUPPORTED_EXTENSIONS,
                    fetchImpl: (url, request) => originalFetch(url, { ...request, signal: controller.signal })
                });
                requestAware.selectFile(item.file);
                try {
                    const result = await requestAware.scan();
                    if (run !== generation) break;
                    if (!result.scan) {
                        updateFile(item.key, (current) => ({ ...current, status: controller.signal.aborted ? 'skipped' : 'failed', message: controller.signal.aborted ? 'Scan cancelled.' : result.error }));
                        state = { ...state, incomplete: true };
                    } else {
                        const expectedName = item.file.name;
                        const expectedFormat = extension(item.relativePath);
                        if (result.scan.filename !== expectedName || result.scan.format !== expectedFormat) throw new Error('invalid response identity');
                        if (findingsCount + result.scan.findings.length > MAX_TOTAL_FINDINGS) {
                            updateFile(item.key, (current) => ({ ...current, status: 'skipped', message: 'Not included because the 1,000 finding limit for this batch would be exceeded.' }));
                            for (const remaining of state.files.slice(index + 1)) if (remaining.status === 'queued') updateFile(remaining.key, (current) => ({ ...current, status: 'skipped', message: 'Not scanned because the 1,000 finding batch limit was reached.' }));
                            state = { ...state, incomplete: true }; break;
                        }
                        findingsCount += result.scan.findings.length;
                        updateFile(item.key, (current) => ({ ...current, status: 'scanned', findings: result.scan.findings,
                            selectedIds: new Set(), workflow: requestAware, message: null }));
                    }
                } catch {
                    if (run !== generation) break;
                    updateFile(item.key, (current) => ({ ...current, status: 'failed', message: 'ShareSafe received an invalid response from the local scanner.' }));
                    state = { ...state, incomplete: true };
                }
                activeController = null; emit();
                if (controller.signal.aborted) {
                    for (const remaining of state.files.slice(index + 1)) if (remaining.status === 'queued') updateFile(remaining.key, (current) => ({ ...current, status: 'skipped', message: 'Not scanned because the workflow was cancelled.' }));
                    state = { ...state, incomplete: true }; break;
                }
            }
            if (run === generation) { state = { ...state, scanning: false, canScan: false }; emit(); }
            return snapshot(state);
        }

        function toggleFinding(key, id, selected) {
            updateFile(key, (item) => {
                if (item.status !== 'scanned' || !item.findings.some((finding) => finding.id === id)) return item;
                const ids = new Set(item.selectedIds); if (selected) ids.add(id); else ids.delete(id);
                item.workflow.toggleFinding(id, selected);
                return { ...item, selectedIds: ids, sanitizedText: null, outputName: null };
            }); return emit();
        }
        function selectAll() { for (const item of state.files) if (item.status === 'scanned' && item.workflow) { item.workflow.selectAll(); item.selectedIds = new Set(item.findings.map((f) => f.id)); item.sanitizedText = null; } return emit(); }
        function deselectAll() { for (const item of state.files) if (item.status === 'scanned' && item.workflow) { item.workflow.deselectAll(); item.selectedIds = new Set(); item.sanitizedText = null; } return emit(); }
        function redact(key) {
            const item = state.files.find((file) => file.key === key);
            if (!item || item.status !== 'scanned' || item.selectedIds.size === 0) throw new Error('Select at least one finding for this file.');
            const content = item.workflow.redact();
            updateFile(key, (current) => ({ ...current, sanitizedText: content }));
            return content;
        }
        function uniqueOutputName(item) {
            const safe = item.relativePath.replace(/[\\/]/g, '__').replace(/[^\p{L}\p{N}._ -]/gu, '_');
            const base = single.sanitizedFilename(safe);
            const same = state.files.filter((entry) => entry.status === 'scanned' && single.sanitizedFilename(entry.relativePath.replace(/[\\/]/g, '__').replace(/[^\p{L}\p{N}._ -]/gu, '_')) === base);
            return same.length > 1 ? base.replace(/(\.sanitized\.)/i, `-${state.files.indexOf(item) + 1}$1`) : base;
        }
        function createDownload(key) {
            const item = state.files.find((file) => file.key === key);
            if (!item || item.status !== 'scanned') throw new Error('Create a sanitized copy before downloading.');
            if (item.selectedIds.size === 0) throw new Error('Select at least one finding for this file.');
            if (item.sanitizedText === null) throw new Error('Create a sanitized copy before downloading.');
            const download = item.workflow.createDownload();
            return { ...download, filename: uniqueOutputName(item), type: 'text/plain;charset=utf-8' };
        }
        function cancel() {
            if (!state.scanning) return;
            generation += 1;
            if (activeController) activeController.abort();
            state = { ...state, scanning: false, incomplete: true, canScan: false,
                files: state.files.map((item) => item.status === 'scanning' ? { ...item, status: 'skipped', message: 'Scan cancelled.' } : item.status === 'queued' ? { ...item, status: 'skipped', message: 'Not scanned because the workflow was cancelled.' } : item) };
            emit();
        }
        function reset() { cancel(); generation += 1; if (activeController) activeController.abort(); activeController = null; state = { files: [], scanning: false, incomplete: false, error: null, canScan: false }; return emit(); }
        function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
        return { get state() { return snapshot(state); }, selectFiles, scan, toggleFinding, selectAll, deselectAll, redact, createDownload, cancel, reset, subscribe };
    }

    return { createBatchWorkflow, MAX_FILES, MAX_FILE_BYTES, MAX_TOTAL_BYTES, MAX_TOTAL_FINDINGS, SUPPORTED_EXTENSIONS };
}));
