/** JSON data only; this increment exports no executable public capability. */
export type JsonValue = null | boolean | number | string |
    readonly JsonValue[] | {readonly [key: string]: JsonValue};
declare global {
    type Pde_Wire_Internal_JsonValue = JsonValue;
    type Pde_Wire_Internal_FailureCode = 'INVALID_INPUT' | 'MALFORMED' | 'LIMIT_EXCEEDED';
}
