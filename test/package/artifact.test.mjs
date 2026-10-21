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
            ['delivery/browser-assets.mjs', 'CHANGELOG.md', 'LICENSE', 'README.md', 'codec.d.mts', 'crypto-webcrypto.d.mts', 'package.json', 'resources/json-schema-2020-12/LICENSE', 'resources/json-schema-2020-12/source.json', 'src/Codec.mjs', 'src/Runtime/WebCrypto.mjs', 'src/Security.mjs', 'security.d.mts', 'src/Rules.mjs', 'rules.d.mts',
                'src/Internal/Communication.mjs', 'src/Internal/Definition.mjs', 'src/Internal/Json.mjs', 'src/Internal/Logical.mjs', 'src/Internal/Raw.mjs', 'src/Internal/Schema.mjs', 'types.d.ts'].sort());
        await fs.writeFile(path.join(temporary, 'package.json'), JSON.stringify({name: 'pde-wire-independent-consumer', version: '1.0.0', private: true, type: 'module'}));
        const output = run('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund',
            path.join(temporary, packed.filename), '@teqfw/di@2.11.0'], temporary);
        assert(output.includes('added'));
        for (const [source, target] of [['test/Composition.mjs', 'Composition.mjs'], ['test/ContextFixtures.mjs', 'ContextFixtures.mjs'], ['test/EvidenceFixtures.mjs', 'EvidenceFixtures.mjs'],
            ['test/package/consumer.mjs', 'consumer.mjs'], ['test/package/consumer.mts', 'consumer.mts'],
            ['test/fixtures/wire-v1/examples.json', 'examples.json'],
            ['test/fixtures/wire-v1/vectors.json', 'vectors.json'],
            ['test/fixtures/wire-v1/definition-vectors.json', 'definition-vectors.json']]) {
            await fs.copyFile(path.join(repo, source), path.join(temporary, target));
        }
        const lock = JSON.parse(await fs.readFile(path.join(temporary, 'package-lock.json'), 'utf8'));
        assert.equal(lock.packages['node_modules/@flancer32/pde-wire'].link, undefined);
        assert.equal(lock.packages['node_modules/@teqfw/di'].version, '2.11.0');
        assert.equal(lock.packages['node_modules/canonicalize'].version, '5.1.0');
        assert.equal(lock.packages['node_modules/jose'].version, '6.2.13');
        const current = run(process.execPath, ['consumer.mjs'], temporary);
        assert.match(current, /Installed Raw consumer passed/);
        assert.match(current, /Installed Crypto consumer passed/);
        assert.match(current, /Installed C1 weak-key regressions passed/);
        assert.match(current, /Installed Security consumer passed/);
        assert.match(current, /Installed S3 derivations passed/);
        assert.match(current, /Installed S4 Rules passed/);
        assert.match(current, /Installed S5.1 context checks passed/);
        assert.match(current, /Installed S5.2 context evidence passed/);
        assert.match(current, /Installed Codec consumer passed/);
        assert.match(current, /Installed complete 22-kind communication consumer passed/);
        assert.match(current, /Installed stabilization regressions passed/);
        assert.match(current, /Installed Definition consumer passed/);
        assert.match(current, /Installed Definition stabilization regressions passed/);
        assert.match(current, /Installed complete twelve-kind Logical consumer passed/);
        assert.match(current, /Installed audit corrections passed/);
        assert.match(current, /Installed S6.1 Snapshot comparison passed/);
        assert.match(current, /Installed S6.2 time rules passed/);
        t.diagnostic(current.trim());
        await fs.writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({compilerOptions: {
            strict: true, module: 'NodeNext', moduleResolution: 'NodeNext', noEmit: true,
            allowJs: false, checkJs: false, skipLibCheck: false, target: 'ES2024', types: [],
        }, files: ['consumer.mts']}));
        run(process.execPath, [path.join(repo, 'node_modules/typescript/bin/tsc'), '-p', temporary], temporary);
        run(process.execPath, [path.join(repo, 'node_modules/typescript/bin/tsc'), '-p', temporary,
            '--exactOptionalPropertyTypes'], temporary);
        if (process.env.PDE_WIRE_MIN_NODE) {
            const minimum = run(process.env.PDE_WIRE_MIN_NODE, ['consumer.mjs'], temporary);
            assert.match(minimum, /Installed Raw consumer passed on v24\.0\.0/);
            assert.match(minimum, /Installed Crypto consumer passed on v24\.0\.0/);
            assert.match(minimum, /Installed C1 weak-key regressions passed on v24\.0\.0/);
            assert.match(minimum, /Installed Security consumer passed on v24\.0\.0/);
            assert.match(minimum, /Installed S3 derivations passed on v24\.0\.0/);
            assert.match(minimum, /Installed S4 Rules passed on v24\.0\.0/);
            assert.match(minimum, /Installed S5.1 context checks passed on v24\.0\.0/);
            assert.match(minimum, /Installed S5.2 context evidence passed on v24\.0\.0/);
            assert.match(minimum, /Installed Codec consumer passed on v24\.0\.0/);
            assert.match(minimum, /Installed complete 22-kind communication consumer passed/);
            assert.match(minimum, /Installed stabilization regressions passed/);
            assert.match(minimum, /Installed Definition consumer passed on v24\.0\.0/);
            assert.match(minimum, /Installed Definition stabilization regressions passed/);
            assert.match(minimum, /Installed complete twelve-kind Logical consumer passed on v24\.0\.0/);
            assert.match(minimum, /Installed audit corrections passed on v24\.0\.0/);
            assert.match(minimum, /Installed S6.1 Snapshot comparison passed on v24\.0\.0/);
            assert.match(minimum, /Installed S6.2 time rules passed on v24\.0\.0/);
            t.diagnostic(minimum.trim());
        }
    } finally {
        await fs.rm(temporary, {recursive: true, force: true});
    }
});
