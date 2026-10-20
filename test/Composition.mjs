// The sole test Composition Root; also copied unchanged into installed consumers.
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/** @param {{appRoot?: string, substitutions?: [string, unknown][], cryptoProvider?: boolean}} [options] */
export async function compose({appRoot = fileURLToPath(new URL('../', import.meta.url)), substitutions = [], cryptoProvider = false} = {}) {
    const mappings = await new NamespaceRegistry({fs, path, appRoot}).build();
    const container = new Container({
        namespaces: [...mappings.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext})),
            {prefix: 'Pde_Test_', target: fileURLToPath(new URL('./', import.meta.url)), defaultExt: '.mjs'}],
        preprocessors: cryptoProvider ? ['Pde_Test_Composition__cryptoPolicy$'] : [],
    });
    if (substitutions.length) container.enableTestMode();
    for (const [identifier, value] of substitutions) container.register(identifier, value);
    return container;
}

// Ordinary host policy producer; no test registration is involved. Carrier
// fields are verified against installed @teqfw/di 2.11.0, not a new public DTO.
export function cryptoPolicy() {
    return function (id) {
        if (id.addressKind !== 'teq') return id;
        if (id.address === 'Pde_Wire_Api_Crypto') return {...id, address: 'Pde_Wire_Runtime_WebCrypto'};
        if (id.address === 'Pde_Wire_Api_WebCrypto') return {...id,
            address: 'Pde_Test_Composition', exportName: 'webCrypto', lifestyle: 'S'};
        return id;
    };
}
export function webCrypto() { return globalThis.crypto; }
