import type {JsonValue} from '@flancer32/pde-wire';
const value: JsonValue = {extension: [null, true, 1.5, '雪']};
// @ts-expect-error JSON values cannot contain functions.
const invalid: JsonValue = {callback: () => 1};
void value;
void invalid;
