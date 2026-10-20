// Independent A1 audit probe; run from the pde-wire repository root.
import fs from 'node:fs/promises';
const data=JSON.parse(await fs.readFile(process.argv[2]));
const totals={valid:0,invalid:0},mismatches=[];
for(const g of data.testGroups){
 const jwk={kty:'OKP',crv:'Ed25519',x:Buffer.from(g.publicKey.pk,'hex').toString('base64url')};
 const key=await crypto.subtle.importKey('jwk',jwk,'Ed25519',false,['verify']);
 for(const t of g.tests){
  let accepted;try{accepted=await crypto.subtle.verify('Ed25519',key,Buffer.from(t.sig,'hex'),Buffer.from(t.msg,'hex'));}catch{accepted=false;}
  totals[t.result]++;
  if(accepted!==(t.result==='valid'))mismatches.push({id:t.tcId,result:t.result,accepted,flags:t.flags});
 }
}
const lowOrder=[];
for(const value of [0,1]){
 const point=new Uint8Array(32);point[0]=value;
 const key=await crypto.subtle.importKey('raw',point,'Ed25519',false,['verify']);
 const sig=new Uint8Array(64);sig[0]=1;
 lowOrder.push({point:value,accepted:await crypto.subtle.verify('Ed25519',key,sig,new TextEncoder().encode('audit'))});
}
console.log(JSON.stringify({node:process.version,openssl:process.versions.openssl,totals,mismatches,lowOrder},null,2));
