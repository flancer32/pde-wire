// Independent A1 audit probe; run from the pde-wire repository root.
import assert from 'node:assert/strict';
import {compose} from '../../../test/Composition.mjs';
const c=await compose(),r=await c.get('Pde_Wire_Rules'),raw=await c.get('Pde_Wire_Internal_Raw$');
const limits={maxBytes:1000000,maxDepth:10000,maxTokens:100000};
const te=new TextEncoder(),MAX=(1n<<64n)-1n,SAFE=9007199254740991n;
let seed=0x71920a1;function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n;}
const counts={raw:0,replay:0,snapshot:0,deskTime:0,officeTime:0};
for(let i=0;i<6000;i++){
 const sign=rand(2)?'':'-',whole=String(rand(2)?rand(1000000):9007199254740000+rand(2000));
 const frac=rand(3)?'.'+String(rand(1000000)).padStart(6,'0'):'';const exp=rand(61)-30;
 const text=sign+whole+frac+'e'+exp;
 const mantissa=BigInt(whole+(frac.slice(1)||'')),power=exp-(frac.length?frac.length-1:0);
 const num=power>=0?mantissa*10n**BigInt(power):mantissa,den=power>=0?1n:10n**BigInt(-power);
 const native=Number(text);
 const acceptable=Number.isFinite(native)&&(!Number.isInteger(native)||Number.isSafeInteger(native))&&!(num%den===0n&&num/den>SAFE);
 let ok=true;try{assert.equal(raw.parse({bytes:te.encode(text),limits}),native);}catch(e){if(e.code==='MALFORMED')ok=false;else throw e;}
 assert.equal(ok,acceptable,text);counts.raw++;
}
let state={top:-1n,bitmap:0n},top=-1n,seen=new Set();
for(let i=0;i<16000;i++){
 let seq;if(i%127===0){state={top:-1n,bitmap:0n};top=-1n;seen.clear();seq=rand(2)?MAX-BigInt(rand(1000)):BigInt(rand(1000));}
 else seq=top<1000n?BigInt(rand(2000)):top-BigInt(rand(600));
 if(seq<0n)seq=0n;if(seq>MAX)seq=MAX;
 const ok=top<0n||seq>top||top-seq<256n&&!seen.has(seq);
 let proposal,error;try{proposal=r.advanceReplay({state,sequence:seq.toString()});}catch(e){error=e;}
 assert.equal(!error,ok,`seq ${seq}`);
 if(ok){top=seq>top?seq:top;seen.add(seq);seen=new Set([...seen].filter(v=>top-v<256n));
 let bitmap=0n;for(const v of seen)bitmap|=1n<<(top-v);assert.deepEqual(proposal,{top,bitmap});state=proposal;
 }else assert.equal(error.code,'REPLAY_REJECTED');counts.replay++;
}
const hashes=['A'.repeat(43),'B'.repeat(42)+'A'];
for(let i=0;i<2000;i++){
 const prev=rand(2)?null:{revision:String(9007199254740990n+BigInt(rand(9))),contentHash:hashes[rand(2)],snapshot:{operations:['a','b','c','d'].filter(()=>rand(2)).map(code=>({code}))},canonicalBytes:te.encode(String(rand(3)))};
 const publication=!!rand(2);const incoming={kind:publication?'publication':'current-report',revision:String(9007199254740990n+BigInt(rand(9))),contentHash:hashes[rand(2)]};
 if(publication)Object.assign(incoming,{snapshot:{operations:['a','b','c','d'].filter(()=>rand(2)).map(code=>({code}))},canonicalBytes:te.encode(String(rand(3)))});
 let expected,conflict=false,removed=[];
 if(!publication){if(!prev||BigInt(incoming.revision)>BigInt(prev.revision))expected='request-publication';else if(BigInt(incoming.revision)<BigInt(prev.revision)||incoming.contentHash!==prev.contentHash)conflict=true;else expected='equal';}
 else if(!prev||BigInt(incoming.revision)>BigInt(prev.revision)){expected='apply';removed=(prev?.snapshot.operations??[]).map(o=>o.code).filter(code=>!incoming.snapshot.operations.some(o=>o.code===code));}
 else if(BigInt(incoming.revision)<BigInt(prev.revision))expected='ignore-older';else if(incoming.contentHash!==prev.contentHash||Buffer.compare(incoming.canonicalBytes,prev.canonicalBytes))conflict=true;else expected='duplicate';
 try{const actual=r.compareSnapshot({accepted:prev,incoming});assert(!conflict);assert.deepEqual(actual,{action:expected,removedCodes:removed});assert(Object.isFrozen(actual)&&Object.isFrozen(actual.removedCodes));}catch(e){if(!conflict)throw e;assert.equal(e.code,'CONTENT_CONFLICT');}
 counts.snapshot++;
}
function ceilFraction(n,d){const q=n/d;return n%d?q+1n:q;}
function decision(upper,start,timeout){const limit=BigInt(start)+BigInt(timeout);if(upper<0n||upper>SAFE||limit>SAFE)return 'TIME_UNSAFE';return {withinBudget:upper<limit,gateUpperMs:Number(upper),gateLimitMs:Number(limit)};}
for(let i=0;i<5000;i++){
 const readings={g1Ms:rand(1000000),g4Ms:rand(1000000),d2Ms:rand(1000000),d3Ms:rand(1000000),deskEpoch:'d'};
 if(rand(2))readings.g4Ms=readings.g1Ms+rand(1000);if(rand(2))readings.d3Ms=readings.d2Ms+rand(1000);
 const bounds={rate:{numerator:BigInt(rand(100000)),denominator:BigInt(rand(1000000)+1)},epsilonMs:rand(100),epsilonNowMs:rand(100)};
 const sample={epoch:'d',ms:readings.d3Ms+rand(100000),continuous:true};
 const startMs=rand(10)?rand(1000000):Number(SAFE)-rand(100),timeoutMs=rand(10000);
 const [g1,g4,d2,d3,now]=[readings.g1Ms,readings.g4Ms,readings.d2Ms,readings.d3Ms,sample.ms].map(BigInt);
 const drift=dt=>ceilFraction(bounds.rate.numerator*dt,bounds.rate.denominator);
 let expected='TIME_UNSAFE';if(g4>=g1&&d3>=d2){const e=BigInt(bounds.epsilonMs)+drift(d3-d2);if(g1-d2-e<=g4-d3+e)expected=decision(now+g4-d3+e+drift(now-d3)+BigInt(bounds.epsilonNowMs),startMs,timeoutMs);}
 try{const actual=r.deskTime({readings,bounds,sample,startMs,timeoutMs});assert.deepEqual(actual,expected);}catch(e){assert.equal(e.code,expected);}
 counts.deskTime++;
 const kind=rand(2)?'prepared':'confirm';const reference=rand(1000000),gate=rand(1000000);const evidence=kind==='prepared'?{kind,epoch:'o',oReadyMs:reference,gateMs:gate}:{kind,epoch:'o',o3Ms:reference,g4Ms:gate};
 const officeSample={epoch:'o',ms:reference+rand(1000000),continuous:true};const elapsed=BigInt(officeSample.ms-reference),officeBounds={rate:bounds.rate,epsilonMs:bounds.epsilonMs};
 const officeExpected=decision(BigInt(gate)+elapsed+drift(elapsed)+BigInt(bounds.epsilonMs),startMs,timeoutMs);
 try{assert.deepEqual(r.officeTime({evidence,bounds:officeBounds,sample:officeSample,startMs,timeoutMs}),officeExpected);}catch(e){assert.equal(e.code,officeExpected);}
 counts.officeTime++;
}
console.log(JSON.stringify({node:process.version,seed:'0x71920a1',counts,mismatches:0}));
