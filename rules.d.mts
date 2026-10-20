import type {AdvanceReplay, AllocateSequence, CheckHandshakeContext, CheckSessionContext, CheckCommunicationContext, CheckResult} from './types.js';
/** Pure proposals only; the host selects, preserves, serializes and commits state. */
export declare const advanceReplay: AdvanceReplay;
export declare const allocateSequence: AllocateSequence;

/** Applicability to supplied trusted context only; no current authority or state effects. */
export declare const checkHandshakeContext: CheckHandshakeContext;
export declare const checkSessionContext: CheckSessionContext;

/** Supplied transport applicability and original-attempt evidence; no authority transition. */
export declare const checkCommunicationContext: CheckCommunicationContext;
export declare const checkResult: CheckResult;
