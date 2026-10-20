// Independent A1 audit probe; run from the pde-wire repository root.
import fs from 'node:fs/promises';
import {compose} from '../../../test/Composition.mjs';
import Ajv from 'ajv/dist/2020.js';
const root=new URL('../../../',import.meta.url).pathname;
const schema=JSON.parse(await fs.readFile(root+'/resources/wire-v1/schemas.json'));
const examples=JSON.parse(await fs.readFile(root+'/test/fixtures/wire-v1/examples.json'));
const ajv=new Ajv({strict:false,validateFormats:false});ajv.addSchema(schema);
const c=await compose(),dc=await c.get('Pde_Wire_Codec__decodeCommunication$'),dl=await c.get('Pde_Wire_Codec__decodeLogical$');
const limits={maxBytes:1000000,maxTokens:100000,maxDepth:100};
let checks=0,accepted=0;const mismatches=[];
const values=[null,false,true,0,1,-1,1.5,'','x',{},[],['x'],'A'.repeat(43),'0','18446744073709551616'];
for(const [kind,base] of Object.entries(examples)) {
 if(!base?.kind)continue;
 const valid=ajv.getSchema(schema.$id+'#/$defs/'+kind);
 if(!valid)throw new Error(kind);
 const decode=base.cv===1?dc:dl;
 const paths=[];
 function visit(node,path=[]){paths.push(path);if(node&&typeof node==='object')for(const [k,v]of Object.entries(node))visit(v,[...path,k]);}
 visit(base);
 const candidates=[{label:'base',value:base}];
 for(const path of paths){
  if(!path.length)continue;
  for(const replacement of values){
   const value=structuredClone(base);let p=value;
   for(const key of path.slice(0,-1))p=p[key];p[path.at(-1)]=replacement;
   candidates.push({label:path.join('.')+'='+JSON.stringify(replacement),value});
  }
  const node=path.reduce((p,k)=>p[k],base);
  if(node&&typeof node==='object'&&!Array.isArray(node)){
   const value=structuredClone(base);const p=path.reduce((p,k)=>p[k],value);p.auditExtra=1;
   candidates.push({label:path.join('.')+' +extra',value});
  }
 }
 for(const name of Object.keys(base)){
  const value=structuredClone(base);delete value[name];candidates.push({label:'delete '+name,value});
 }
 for(const {label,value}of candidates){
  checks++;const normative=valid(value);let actual=false,code;
  try{decode({bytes:new TextEncoder().encode(JSON.stringify(value)),limits});actual=true;accepted++;}catch(e){code=e.code;}
  if(actual&&!normative)mismatches.push({kind,label,errors:structuredClone(valid.errors)});
 }
}
console.log(JSON.stringify({kinds:Object.values(examples).filter(value=>value?.kind).length,checks,accepted,invalidAccepted:mismatches},null,2));
