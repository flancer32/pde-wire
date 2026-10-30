import {readFile} from 'node:fs/promises';
/** Closed public delivery surface; no provider internals or request-derived paths. */
export function wireAssetFiles() {
    return new Map([['/vendor/Wire.mjs', new URL('../src/Wire.mjs', import.meta.url)]]);
}
export async function wireAssets() {
    const result = new Map();
    for (const [path, file] of wireAssetFiles()) result.set(path, {body: await readFile(file), type: 'text/javascript; charset=utf-8'});
    return result;
}
