const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
let count = 0;
function check(dir) { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory())
        check(file);
    else if (file.endsWith('.js')) {
        const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
        if (result.status !== 0)
            process.exit(result.status || 1);
        count++;
    }
} }
for (const dir of ['src', 'scripts', 'test'])
    check(dir);
console.log(`Syntax check passed: ${count} JavaScript files`);
