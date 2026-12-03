(() => {
    'use strict';

    const workflow = window.ShareSafeWorkflow.createWorkflow({ fetchImpl: window.fetch.bind(window) });
    const elements = {
        fileInput: document.querySelector('#file-input'),
        selectedFile: document.querySelector('#selected-file'),
        scanButton: document.querySelector('#scan-button'),
        resetButton: document.querySelector('#reset-button'),
        status: document.querySelector('#workflow-status'),
        findingsPanel: document.querySelector('#findings-panel'),
        findingCount: document.querySelector('#finding-count'),
        findingTools: document.querySelector('#finding-tools'),
        findingsList: document.querySelector('#findings-list'),
        noFindings: document.querySelector('#no-findings'),
        selectAllButton: document.querySelector('#select-all-button'),
        deselectAllButton: document.querySelector('#deselect-all-button'),
        redactButton: document.querySelector('#redact-button'),
        downloadPanel: document.querySelector('#download-panel'),
        downloadName: document.querySelector('#download-name'),
        downloadButton: document.querySelector('#download-button'),
        applicationStatus: document.querySelector('#application-status')
    };

    function readableSize(bytes) {
        if (bytes < 1024) return `${bytes} bytes`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
    }

    function announce(message, isError = false) {
        elements.status.textContent = message;
        elements.status.classList.toggle('error-message', isError);
    }

    function renderFinding(finding, index, selectedIds) {
        const item = document.createElement('li');
        item.className = 'finding-card';

        const label = document.createElement('label');
        label.className = 'finding-select';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = selectedIds.has(finding.id);
        checkbox.setAttribute('aria-label', `Select ${finding.type} finding ${index + 1} for redaction`);
        checkbox.addEventListener('change', () => {
            const state = workflow.toggleFinding(finding.id, checkbox.checked);
            render(state);
        });

        const content = document.createElement('span');
        content.className = 'finding-content';
        const header = document.createElement('span');
        header.className = 'finding-header';
        const category = document.createElement('strong');
        category.className = 'category-pill';
        category.textContent = finding.type.replaceAll('_', ' ');
        const location = document.createElement('span');
        location.className = 'finding-location';
        location.textContent = `Line ${finding.line}, column ${finding.column}`;
        header.append(category, location);
        const context = document.createElement('span');
        context.className = 'finding-context';
        context.textContent = typeof finding.context === 'string' ? finding.context : 'Context unavailable';
        content.append(header, context);
        label.append(checkbox, content);
        item.append(label);
        return item;
    }

    function render(state = workflow.state) {
        const findings = state.scan ? state.scan.findings : [];
        const count = findings.length;
        const selected = state.selectedIds.size;
        elements.fileInput.disabled = state.scanning;
        elements.resetButton.disabled = state.scanning;
        elements.scanButton.disabled = state.scanning || !state.file;
        elements.scanButton.textContent = state.scanning ? 'Scanning…' : 'Scan file';

        if (state.file) {
            elements.selectedFile.textContent = `${state.file.name} · ${readableSize(state.file.size)}`;
        } else if (elements.fileInput.files && elements.fileInput.files.length > 0) {
            const rejected = elements.fileInput.files[0];
            elements.selectedFile.textContent = `${rejected.name} · ${readableSize(rejected.size)}`;
        } else {
            elements.selectedFile.textContent = 'No file selected';
        }

        elements.findingsPanel.hidden = !state.scan;
        elements.findingCount.textContent = `${count} ${count === 1 ? 'finding' : 'findings'} detected · ${selected} selected`;
        elements.findingTools.hidden = count === 0;
        elements.findingsList.replaceChildren(...findings.map((finding, index) => renderFinding(finding, index, state.selectedIds)));
        elements.noFindings.hidden = count !== 0 || !state.scan;
        elements.redactButton.hidden = count === 0;
        elements.redactButton.disabled = selected === 0 || state.scanning;
        elements.redactButton.textContent = selected === 1 ? 'Create sanitized copy (1 finding)' : `Create sanitized copy (${selected} findings)`;
        elements.downloadPanel.hidden = state.sanitizedText === null;
        elements.downloadName.textContent = state.sanitizedText === null ? '' : workflow.createDownload().filename;

        if (state.error) {
            announce(state.error, true);
        } else if (state.scanning) {
            announce('Scanning locally. Please wait…');
        } else if (state.scan && count === 0) {
            announce('Scan complete. No likely sensitive values were detected.');
        } else if (state.scan) {
            announce(`Scan complete. Review ${count} ${count === 1 ? 'finding' : 'findings'} and select any to redact.`);
        } else if (state.file) {
            announce('File ready. Scanning will start only when you choose Scan file.');
        } else {
            announce('Choose a .txt file to begin.');
        }
    }

    elements.fileInput.addEventListener('change', () => {
        const file = elements.fileInput.files && elements.fileInput.files[0];
        workflow.selectFile(file || null);
        render();
    });

    elements.scanButton.addEventListener('click', async () => {
        const scanPromise = workflow.scan();
        render(workflow.state);
        const state = await scanPromise;
        render(state);
    });

    elements.selectAllButton.addEventListener('click', () => render(workflow.selectAll()));
    elements.deselectAllButton.addEventListener('click', () => render(workflow.deselectAll()));

    elements.redactButton.addEventListener('click', () => {
        try {
            workflow.redact();
            render();
        } catch (error) {
            announce(error.message, true);
        }
    });

    elements.downloadButton.addEventListener('click', () => {
        const download = workflow.createDownload();
        const objectUrl = URL.createObjectURL(new Blob([download.content], { type: 'text/plain;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = download.filename;
        link.hidden = true;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    });

    elements.resetButton.addEventListener('click', () => {
        workflow.reset();
        elements.fileInput.value = '';
        render();
        elements.fileInput.focus();
    });

    fetch('/api/status', { headers: { Accept: 'application/json' } })
        .then((response) => {
            if (!response.ok) throw new Error('unavailable');
            return response.json();
        })
        .then((status) => {
            elements.applicationStatus.textContent = `${status.application} is ${status.status.toLowerCase()} at 127.0.0.1.`;
        })
        .catch(() => {
            elements.applicationStatus.textContent = 'The local ShareSafe service is unavailable.';
        });

    render();
})();
