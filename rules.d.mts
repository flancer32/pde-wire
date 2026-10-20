import type {AdvanceReplay, AllocateSequence, CheckHandshakeContext, CheckSessionContext, CheckCommunicationContext, CheckResult, CompareSnapshot, DeskTime, OfficeTime} from './types.js';
/** Pure proposals only; the host selects, preserves, serializes and commits state. */
export declare const advanceReplay: AdvanceReplay;
export declare const allocateSequence: AllocateSequence;

/** Applicability to supplied trusted context only; no current authority or state effects. */
export declare const checkHandshakeContext: CheckHandshakeContext;
export declare const checkSessionContext: CheckSessionContext;

/** Supplied transport applicability and original-attempt evidence; no authority transition. */
export declare const checkCommunicationContext: CheckCommunicationContext;
export declare const checkResult: CheckResult;

/** Same-Authorization content comparison only; host owns atomic Permission effects. */
export declare const compareSnapshot: CompareSnapshot;

/** Qualified numerical upper bounds only; host owns clock truth and effects. */
export declare const deskTime: DeskTime;
export declare const officeTime: OfficeTime;
