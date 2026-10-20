// Portable runner: the caller supplies an actual Crypto product and WebCrypto.
// All fixtures are public/synthetic. No Node APIs, private keys or network access.
export async function runCryptoVectors({provider, subtle, points, records, keys, wycheproof}) {
    const hexBytes = hex => Uint8Array.from(hex.match(/../g) || [], x => parseInt(x, 16));
    const base64url = bytes => btoa(Array.from(bytes, x => String.fromCharCode(x)).join(''))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const encoder = new TextEncoder();
    const outcomes = [];
    for (const point of points.cases) {
        const publicJwk = {kty: 'OKP', crv: 'Ed25519', x: base64url(hexBytes(point.hex))};
        const compact = [base64url(encoder.encode('{"alg":"Ed25519","typ":"pde+jws"}')),
            base64url(encoder.encode('synthetic')), base64url(hexBytes('01' + '00'.repeat(63)))].join('.');
        let actual = 'ACCEPTED';
        try {await provider.verifyCompact({compact, publicJwk});} catch (error) {actual = error.code;}
        outcomes.push({surface: 'crypto.verifyCompact', name: point.name, expected: 'INVALID_INPUT', actual});
    }
    for (const record of records) {
        let actual = 'ACCEPTED';
        try {await provider.verifyCompact({compact: record.compact, publicJwk: keys[record.signer].jwk});}
        catch (error) {actual = error.code;}
        outcomes.push({surface: 'crypto.verifyCompact', name: record.name, expected: 'ACCEPTED', actual});
    }
    for (const group of wycheproof.testGroups) {
        const key = await subtle.importKey('raw', hexBytes(group.publicKey.pk), 'Ed25519', false, ['verify']);
        for (const record of group.tests) {
            let actual = false;
            try {actual = await subtle.verify('Ed25519', key, hexBytes(record.sig), hexBytes(record.msg));} catch {}
            outcomes.push({surface: 'subtle.verify/raw-Wycheproof', name: record.tcId,
                expected: record.result === 'valid', actual});
        }
    }
    return {checks: outcomes.length, mismatches: outcomes.filter(x => x.actual !== x.expected), outcomes};
}
