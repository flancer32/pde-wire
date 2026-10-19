// The sole test Composition Root; also copied unchanged into installed consumers.
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/** @param {{appRoot?: string, substitutions?: [string, unknown][]}} [options] */
export async function compose({appRoot = fileURLToPath(new URL('../', import.meta.url)), substitutions = []} = {}) {
    const mappings = await new NamespaceRegistry({fs, path, appRoot}).build();
    const container = new Container({
        namespaces: mappings.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext})),
    });
    if (substitutions.length) container.enableTestMode();
    for (const [identifier, value] of substitutions) container.register(identifier, value);
    return container;
}
