(() => {
    'use strict';

    const workflow = window.ShareSafeBatchWorkflow.createBatchWorkflow({ fetchImpl: window.fetch.bind(window) });
    const byId = (id) => document.getElementById(id);
    const ui = {
        fileInput: byId('file-input'), folderInput: byId('folder-input'), selected: byId('selected-files'), scan: byId('scan-button'),
        cancel: byId('cancel-button'), reset: byId('reset-button'), status: byId('workflow-status'), results: byId('results-panel'),
        summary: byId('summary'), progress: byId('progress'), tools: byId('batch-tools'), list: byId('file-results'),
        appStatus: byId('application-status')
    };
    const sizeText = (bytes) => bytes < 1024 ? `${bytes} bytes` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KiB` : `${(bytes / 1024 / 1024).toFixed(2)} MiB`;
    const create = (tag, className, text) => { const element = document.createElement(tag); if (className) element.className = className; if (text !== undefined) element.textContent = text; return element; };

    function findingCard(file, finding, index) {
        const li = create('li', 'finding-card');
        const label = create('label', 'finding-select');
        const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = file.selectedIds.has(finding.id);
        checkbox.setAttribute('aria-label', `Select ${finding.type.replaceAll('_', ' ')} in ${file.relativePath}, finding ${index + 1}, for redaction`);
        checkbox.disabled = workflow.state.scanning;
        checkbox.addEventListener('change', () => workflow.toggleFinding(file.key, finding.id, checkbox.checked));
        const body = create('span', 'finding-content'); const header = create('span', 'finding-header');
        header.append(create('strong', 'category-pill', finding.type.replaceAll('_', ' ')), create('span', 'finding-location', `Line ${finding.line}, column ${finding.column}`));
        body.append(header, create('span', 'finding-context', finding.context)); label.append(checkbox, body); li.append(label); return li;
    }

    function fileCard(file) {
        const li = create('li', 'file-card');
        const heading = create('div', 'file-card-heading');
        const title = create('h3', 'file-path', file.relativePath);
        const stateLabel = create('span', `file-state state-${file.status}`, ({ queued: 'Waiting', scanning: 'Scanning', scanned: 'Scanned', unsupported: 'Unsupported', failed: 'Failed', skipped: 'Skipped' })[file.status] || file.status);
        heading.append(title, stateLabel); li.append(heading);
        li.append(create('p', 'file-meta', `${sizeText(file.file.size)}${file.message ? ` · ${file.message}` : ''}`));
        if (file.status === 'scanned') {
            const selected = file.selectedIds.size;
            li.append(create('p', 'finding-count', `${file.findings.length} ${file.findings.length === 1 ? 'finding' : 'findings'} · ${selected} selected`));
            if (!file.findings.length) li.append(create('p', 'empty-state', 'No likely sensitive values were detected in this file.'));
            if (file.findings.length) {
                const findings = create('ul', 'findings-list');
                file.findings.forEach((finding, index) => findings.append(findingCard(file, finding, index)));
                li.append(findings);
                const controls = create('div', 'actions file-actions');
                const redact = create('button', 'button primary', selected === 1 ? 'Create sanitized copy (1 finding)' : `Create sanitized copy (${selected} findings)`);
                redact.type = 'button'; redact.disabled = selected === 0 || workflow.state.scanning;
                redact.addEventListener('click', () => { try { workflow.redact(file.key); render(); } catch { announce('Select at least one finding in this file first.', true); } });
                controls.append(redact); li.append(controls);
            }
            if (file.sanitizedText !== null) {
                const download = workflow.createDownload(file.key);
                li.append(create('p', 'download-note', `Separate copy ready: ${download.filename}. Inspect it before sharing.`));
                const button = create('button', 'button download', `Download ${download.filename}`); button.type = 'button';
                button.addEventListener('click', () => downloadFile(workflow.createDownload(file.key)));
                li.append(button);
            }
        }
        return li;
    }

    function announce(message, error = false) { ui.status.textContent = message; ui.status.classList.toggle('error-message', error); }

    function render(state = workflow.state) {
        const fileCount = state.files.length;
        const totalBytes = state.files.reduce((sum, file) => sum + (Number.isFinite(file.file.size) ? file.file.size : 0), 0);
        ui.fileInput.disabled = state.scanning; ui.folderInput.disabled = state.scanning;
        ui.scan.disabled = state.scanning || !state.canScan; ui.scan.textContent = state.scanning ? 'Scanning files…' : 'Scan selected files';
        ui.cancel.hidden = !state.scanning;
        ui.selected.textContent = fileCount ? `${fileCount} selected · ${sizeText(totalBytes)} total` : 'No files selected';
        ui.results.hidden = fileCount === 0;
        ui.summary.textContent = `${state.summary.scanned} scanned · ${state.summary.unsupported} unsupported · ${state.summary.failed} failed · ${state.summary.skipped} skipped · ${state.summary.findings} findings · ${state.summary.selected} selected`;
        ui.progress.max = Math.max(1, state.progress.total); ui.progress.value = state.progress.complete;
        ui.tools.hidden = !state.summary.findings;
        ui.list.replaceChildren(...state.files.map(fileCard));
        if (state.error) announce(state.error, true);
        else if (state.scanning) announce(`Scanning locally · ${state.summary.scanned} of ${fileCount} files complete.`);
        else if (state.incomplete) announce('Scan finished with skipped or failed files. Review the per-file results; this batch is incomplete.', true);
        else if (state.summary.scanned) announce(`Scan complete. ${state.summary.scanned} files scanned; ${state.summary.findings} findings need review.`);
        else if (fileCount && state.summary.failed + state.summary.unsupported + state.summary.skipped > 0) announce('Some selected entries cannot be scanned. Review each file status and choose supported files to continue.');
        else if (fileCount) announce('Selection ready. Unsupported and unsafe entries will be reported and not submitted.');
        else announce('Choose supported text files or a folder to begin.');
    }

    function setFiles(input) {
        const selected = Array.from(input.files || []);
        workflow.selectFiles(selected);
        input.value = '';
        render();
    }

    function downloadFile(download) {
        const url = URL.createObjectURL(new Blob([download.content], { type: download.type }));
        const link = document.createElement('a'); link.href = url; link.download = download.filename; link.hidden = true;
        document.body.append(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    ui.fileInput.addEventListener('change', () => setFiles(ui.fileInput));
    ui.folderInput.addEventListener('change', () => setFiles(ui.folderInput));
    ui.scan.addEventListener('click', () => { const pending = workflow.scan(); render(); return pending.then(render); });
    ui.cancel.addEventListener('click', () => workflow.cancel());
    ui.reset.addEventListener('click', () => { workflow.reset(); ui.fileInput.value = ''; ui.folderInput.value = ''; render(); ui.fileInput.focus(); });
    byId('select-all-button').addEventListener('click', () => workflow.selectAll());
    byId('deselect-all-button').addEventListener('click', () => workflow.deselectAll());
    workflow.subscribe(render);

    window.fetch('/api/status', { headers: { Accept: 'application/json' } }).then((response) => {
        if (!response.ok) throw new Error('unavailable'); return response.json();
    }).then((status) => { ui.appStatus.textContent = `${status.application} is ${status.status.toLowerCase()} at 127.0.0.1.`; })
        .catch(() => { ui.appStatus.textContent = 'The local ShareSafe service is unavailable.'; });
    render();
})();
