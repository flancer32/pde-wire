import {readdir, readFile} from 'node:fs/promises';
export async function wireAssetFiles() {
    const assets = new Map();
    const root = new URL('../src/', import.meta.url);
    for (const name of ['Codec.mjs', 'Security.mjs', 'Rules.mjs', 'Runtime/WebCrypto.mjs', 'Internal/Raw.mjs', 'Internal/Communication.mjs', 'Internal/Logical.mjs', 'Internal/Json.mjs'])
        assets.set('/vendor/' + name, new URL(name, root));
    // Fixed installed dependency roots, served unchanged; never resolve a request path on disk.
    const roots = [
        ['/vendor/jose/', new URL('./', import.meta.resolve('jose'))],
        ['/vendor/curves/', new URL('./', import.meta.resolve('@noble/curves/ed25519.js'))],
        ['/vendor/hashes/', new URL('./', import.meta.resolve('@noble/hashes/sha2.js'))],
    ];
    const collect = async (prefix, directory) => {
        for (const entry of await readdir(directory, {withFileTypes: true})) {
            if (entry.isDirectory() && !['src', 'node_modules'].includes(entry.name))
                await collect(prefix + entry.name + '/', new URL(entry.name + '/', directory));
            else if (entry.isFile() && entry.name.endsWith('.js')) assets.set(prefix + entry.name,
                new URL(entry.name, directory));
        }
    };
    for (const [prefix, directory] of roots) await collect(prefix, directory);
    assets.set('/vendor/canonicalize.js', new URL(import.meta.resolve('canonicalize')));
    return assets;
}

export async function wireAssets() {
    const assets = new Map();
    for (const [url, file] of await wireAssetFiles())
        assets.set(url, {body: await readFile(file), type: 'text/javascript; charset=utf-8'});
    return assets;
}
