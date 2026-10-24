import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {wireAssetFiles, wireAssets} from '../../delivery/browser-assets.mjs';

test('file mounts and byte delivery describe the same Wire browser inventory', async () => {
    const files = await wireAssetFiles();
    const assets = await wireAssets();
    assert.deepEqual([...files.keys()], [...assets.keys()]);
    assert.ok(files.has('/vendor/Codec.mjs'));
    assert.ok(files.has('/vendor/jose/index.js'));
    for (const [url, file] of files) {
        assert.equal(file.protocol, 'file:', url);
        assert.deepEqual(assets.get(url).body, await readFile(file), url);
    }
});
