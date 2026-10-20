// A1-02 independent call-count evidence; the real Schema component, a counted meta collaborator.
import {compose} from '../../../test/Composition.mjs';
let calls=0;
const meta=()=>{calls++;return true;};
class CountAjv {constructor(){this.opts={uriResolver:{resolve:(base,id)=>new URL(id,base).href}};} getSchema(){return meta;}}
const formats=Object.assign(()=>{}, {get:()=>()=>true});
const c=await compose({substitutions:[['npm:ajv/dist/2020.js__Ajv2020',CountAjv],['npm:ajv-formats__default',formats]]});
const schema=await c.get('Pde_Wire_Internal_Schema$');
for(const n of [1,2,100]){
 calls=0;const custom={allOf:Array.from({length:n},()=>({type:'string'}))};
 const input={type:'object',custom,properties:Object.fromEntries(Array.from({length:n},(_,i)=>['p'+i,{$ref:'#/custom'}]))};
 const issues=new Set();schema(input,issues);console.log(JSON.stringify({references:n,metaCalls:calls,sameTarget:custom.allOf.length,issues:[...issues]}));
}
