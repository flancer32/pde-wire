import fs from 'node:fs/promises';
import {compose} from '../../../test/Composition.mjs';
import {vectors} from '../../../test/CryptoFixtures.mjs';
import {runCryptoVectors} from './crypto-vectors.mjs';
const points = JSON.parse(await fs.readFile(new URL('../../../test/fixtures/ed25519-public-points.json', import.meta.url)));
const wycheproof = JSON.parse(await fs.readFile(new URL('../../../test/fixtures/ed25519-wycheproof.json', import.meta.url)));
const provider = await (await compose({cryptoProvider: true})).get('Pde_Wire_Api_Crypto$');
const results = await runCryptoVectors({provider, subtle: crypto.subtle, points,
    records: vectors.records, keys: vectors.keys, wycheproof});
console.log(JSON.stringify({node: process.version, openssl: process.versions.openssl, ...results}, null, 2));
if (results.mismatches.length) process.exitCode = 1;
