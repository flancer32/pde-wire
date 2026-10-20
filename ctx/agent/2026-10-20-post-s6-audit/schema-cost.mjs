// Independent A1 audit probe; run from the pde-wire repository root.
import {performance} from 'node:perf_hooks';
import {compose} from '../../../test/Composition.mjs';
const check=await (await compose()).get('Pde_Wire_Codec__checkDefinition$');
const limits={maxBytes:2000000,maxDepth:100,maxTokens:1000000};
// Default stays bounded for review; pass 800 or 1600 to repeat the larger measured cases.
for(const n of [0,100,200,400,...process.argv.slice(2).map(Number)]){
 const def={format:'urn:pde:definition:json-schema:1',document:{description:'Audit schema complexity',input:{type:'object',custom:{allOf:Array.from({length:n},()=>({type:'string'}))},properties:Object.fromEntries(Array.from({length:n},(_,i)=>['p'+i,{$ref:'#/custom'}]))}}};
 let milliseconds=[];let issues;
 for(let i=0;i<3;i++){const start=performance.now();issues=check({definition:def,limits}).issues;milliseconds.push(+(performance.now()-start).toFixed(3));}
 console.log(JSON.stringify({n,bytes:JSON.stringify(def).length,milliseconds,issues}));
}
