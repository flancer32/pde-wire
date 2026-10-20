// @ts-check
/**
 * @namespace Pde_Wire_Rules
 * @description Pure uint64 allocation and 256-bit replay proposals for caller-selected state.
 */

const MAX = (1n << 64n) - 1n;
const MASK = (1n << 256n) - 1n;

/** @param {Pde_Wire_FailureCode} code @returns {never} */
function fail(code) {
    throw Object.assign(new Error(`Wire rules: ${code}`), {code});
}

/**
 * Capture closed local records without executing submitted getters or hooks.
 * As elsewhere in Wire, trusted local callers must not supply hostile Proxies.
 * @param {unknown} source
 * @param {ReadonlyArray<string>} fields
 * @returns {Record<string, any>}
 */
function record(source, fields) {
    if (source === null || typeof source !== 'object') fail('INVALID_INPUT');
    const prototype = Object.getPrototypeOf(source);
    if (prototype !== Object.prototype && prototype !== null) fail('INVALID_INPUT');
    if (Reflect.ownKeys(source).length !== fields.length) fail('INVALID_INPUT');
    const result = Object.create(null);
    for (const field of fields) {
        const descriptor = Object.getOwnPropertyDescriptor(source, field);
        if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) fail('INVALID_INPUT');
        result[field] = descriptor.value;
    }
    return result;
}

/**
 * Propose a receive window; this calculation does not reserve or commit admission.
 * @param {Pde_Wire_AdvanceReplayInput} input
 * @returns {Pde_Wire_ReplayState}
 */
export function advanceReplay(input) {
    const args = record(input, ['state', 'sequence']);
    let {top, bitmap} = record(args.state, ['top', 'bitmap']);
    if (typeof top !== 'bigint' || typeof bitmap !== 'bigint' || top < -1n || top > MAX ||
        bitmap < 0n || bitmap > MASK) fail('INVALID_INPUT');
    if (top === -1n) {
        if (bitmap !== 0n) fail('INVALID_INPUT');
    } else if ((bitmap & 1n) === 0n || (top < 255n && (bitmap >> (top + 1n)) !== 0n)) {
        fail('INVALID_INPUT');
    }
    const sequence = args.sequence;
    // Bound text length before the lexical scan and BigInt conversion.
    if (typeof sequence !== 'string' || sequence.length > 20 || !/^(?:0|[1-9][0-9]*)(?![\s\S])/.test(sequence)) fail('MALFORMED');
    const seq = BigInt(sequence);
    if (seq > MAX) fail('MALFORMED');
    if (seq > top) {
        const delta = seq - top;
        // Never construct a shifted integer proportional to an authenticated jump.
        bitmap = top === -1n || delta >= 256n ? 1n : ((bitmap << delta) & MASK) | 1n;
        top = seq;
    } else {
        const distance = top - seq;
        if (distance >= 256n) fail('REPLAY_REJECTED');
        const bit = 1n << distance;
        if ((bitmap & bit) !== 0n) fail('REPLAY_REJECTED');
        bitmap |= bit;
    }
    return Object.freeze({top, bitmap});
}

/**
 * Propose one outgoing allocation; the host serializes and commits the new state.
 * @param {Pde_Wire_AllocateSequenceInput} input
 * @returns {Pde_Wire_AllocatedSequence}
 */
export function allocateSequence(input) {
    const args = record(input, ['state']);
    const {next} = record(args.state, ['next']);
    if (next === null) fail('SEQUENCE_EXHAUSTED');
    if (typeof next !== 'bigint' || next < 0n || next > MAX) fail('INVALID_INPUT');
    return Object.freeze({sequence: next.toString(10),
        state: Object.freeze({next: next === MAX ? null : next + 1n})});
}
