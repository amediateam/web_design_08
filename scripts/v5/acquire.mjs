import {mkdir,writeFile} from 'node:fs/promises'
import {hash,extractHTML} from '../v3/graph.mjs'
import {vectorSamples} from './vector-oracle.mjs'
import {analyze} from './static.mjs'
const d={status:'HOLD',request:{path:'/'}}
try{
 const r=await fetch('https://tara.com/',{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'TaraRecoveryInventory/1.0','Accept-Encoding':'identity'}})
 d.request.status=r.status
 if(r.status!==200||!/text\/html/i.test(r.headers.get('content-type')??'')){await r.body?.cancel();d.reason='non-200 or unexpected MIME; no retries'}
 else{
  const rd=r.body.getReader(),chunks=[];let bytes=0
  while(true){const {done,value}=await rd.read();if(done)break;bytes+=value.length;if(bytes>1024*1024){await rd.cancel();throw Error('size limit')}chunks.push(value)}
  const b=Buffer.concat(chunks);d.request.bytes=b.length;d.request.sha256=hash(b)
  if(d.request.sha256!=='e8fac4f7814c5d3389610390b0d3a4691176776683aba78fdc5bccde672d100a')d.reason='baseline drift'
  else{const s=extractHTML(b.toString('utf8')).scripts[11];d.module={bytes:Buffer.byteLength(s.body),sha256:hash(s.body)}
   if(d.module.sha256!=='dcb96b5b456c56518040caeef2d214276137eb1b71dfca40a27744ce3e5b05f6')d.reason='module drift'
   else{d.static=analyze(s.body);d.vector=vectorSamples(s.body);d.status='STATIC_EVIDENCE'}
  }
 }
}catch(e){d.reason=e.message}
await mkdir('recovery-output',{recursive:true})
const out=JSON.stringify(d,null,2)+'\n';await writeFile('recovery-output/v5.json',out)
console.log('V5_SUMMARY',JSON.stringify({status:d.status,request:d.request,module:d.module,reason:d.reason,sha256:hash(out),pose:d.static?.poseBindings,targets:d.vector?.targets.map(t=>({name:t.name,status:t.status,attempted:t.attempted,samples:t.samples.length,errors:t.errors,first:t.samples[1],last:t.samples.at(-1)})),positions:d.static?.positionRecords,phone:d.static?.phoneRecords.map(x=>({name:x.name,guards:x.guards,writes:x.writes})),functions:d.static?.functionRecords.map(f=>({name:f.name,dependencies:f.dependencies.length,guards:f.guards.length,writes:f.writes.length,calls:f.calls.length}))}))
if(d.status==='STATIC_EVIDENCE'){
 const t=d.vector.targets[0];const f=JSON.stringify({sourceHash:d.module.sha256,sourceArtifactHash:hash(out),samples:t.samples.map(s=>({input:s.input,output:s.output.result})),positions:d.static.positionRecords.filter(x=>x.status==='CONST_EXPRESSION')})+'\n'
 await writeFile('recovery-output/v5-fixtures.json',f)
 for(let i=0;i<f.length;i+=2000)console.log('V5_FIXTURE '+i+' '+JSON.stringify(f.slice(i,i+2000)))
 console.log('V5_FIXTURE_SHA '+hash(f)+' '+f.length)
}
