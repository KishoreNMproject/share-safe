const { readdir, readFile, stat } = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const excluded = new Set(['.git', 'target', 'node_modules']);

async function markdownFiles(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
        if (entry.isDirectory() && !excluded.has(entry.name)) {
            files.push(...await markdownFiles(path.join(directory, entry.name)));
        } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
            files.push(path.join(directory, entry.name));
        }
    }
    return files;
}

async function main() {
    const files = await markdownFiles(root);
    const broken = [];
    for (const file of files) {
        const content = await readFile(file, 'utf8');
        for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
            const destination = match[1].trim().replace(/^<|>$/g, '');
            if (/^(?:https?:|mailto:|#)/i.test(destination)) continue;
            const localTarget = decodeURIComponent(destination.split(/[?#]/, 1)[0]);
            if (!localTarget) continue;
            const resolved = path.resolve(path.dirname(file), localTarget);
            try {
                await stat(resolved);
            } catch {
                broken.push(`${path.relative(root, file)} -> ${destination}`);
            }
        }
    }
    if (broken.length) {
        console.error(broken.join('\n'));
        process.exitCode = 1;
        return;
    }
    console.log(`Local Markdown file links valid across ${files.length} files (anchors are not checked).`);
}

main().catch((error) => {
    console.error(`Documentation link check failed: ${error.message}`);
    process.exitCode = 1;
});
