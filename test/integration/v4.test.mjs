import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {wireAssetFiles, wireAssets} from '../../delivery/browser-assets.mjs';
test('browser delivery contains only the portable service with no platform imports', async () => {
    const files = wireAssetFiles(); assert.equal(files.size, 1);
    const source = await readFile(files.get('/vendor/Wire.mjs'), 'utf8');
    assert.doesNotMatch(source, /from ['"](?:node:|@flancer32\/pde-(?:gate|office|desk))/);
    assert.equal((await wireAssets()).get('/vendor/Wire.mjs').type, 'text/javascript; charset=utf-8');
});
