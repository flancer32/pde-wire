import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const repo = fileURLToPath(new URL('../../', import.meta.url));
test('packed artifact works in an independent installed host with strict NodeNext declarations', async (t) => {
    const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'pde-wire-consumer-'));
    const env = {...process.env};
    delete env.npm_config_allow_scripts;
    const run = (command, args, cwd) => execFileSync(command, args, {cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
    try {
        const [packed] = JSON.parse(run('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', temporary], repo));
        assert.deepEqual(packed.files.map(file => file.path).sort(),
            ['CHANGELOG.md', 'LICENSE', 'README.md', 'package.json', 'src/Internal/Raw.mjs', 'types.d.ts']);
        await fs.writeFile(path.join(temporary, 'package.json'), JSON.stringify({name: 'pde-wire-independent-consumer', version: '1.0.0', private: true, type: 'module'}));
        const output = run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund',
            path.join(temporary, packed.filename), '@teqfw/di@2.11.0'], temporary);
        assert(output.includes('added'));
        for (const [source, target] of [['test/Composition.mjs', 'Composition.mjs'],
            ['test/package/consumer.mjs', 'consumer.mjs'], ['test/package/consumer.mts', 'consumer.mts']]) {
            await fs.copyFile(path.join(repo, source), path.join(temporary, target));
        }
        const lock = JSON.parse(await fs.readFile(path.join(temporary, 'package-lock.json'), 'utf8'));
        assert.equal(lock.packages['node_modules/@flancer32/pde-wire'].link, undefined);
        assert.equal(lock.packages['node_modules/@teqfw/di'].version, '2.11.0');
        assert.match(run(process.execPath, ['consumer.mjs'], temporary), /Installed Raw consumer passed/);
        await fs.writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({compilerOptions: {
            strict: true, module: 'NodeNext', moduleResolution: 'NodeNext', noEmit: true,
            allowJs: false, checkJs: false, skipLibCheck: false, target: 'ES2024', types: [],
        }, files: ['consumer.mts']}));
        run(process.execPath, [path.join(repo, 'node_modules/typescript/bin/tsc'), '-p', temporary], temporary);
        if (process.env.PDE_WIRE_MIN_NODE) {
            const minimum = run(process.env.PDE_WIRE_MIN_NODE, ['consumer.mjs'], temporary);
            assert.match(minimum, /v24\.0\.0/);
            t.diagnostic(minimum.trim());
        }
    } finally {
        await fs.rm(temporary, {recursive: true, force: true});
    }
});
