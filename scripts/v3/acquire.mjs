import {mkdir,writeFile} from 'node:fs/promises'
import {extractHTML,graph,hash,resolveImport} from './graph.mjs'
const origin='https://tara.com',records=[],graphs=[];let stopped=null
const expected='e8fac4f7814c5d3389610390b0d3a4691176776683aba78fdc5bccde672d100a'
async function obtain(path,kind){
 if(!['/','/phone-scene/scene-core.js'].includes(path))throw Error('not allowlisted')
 const rec={path,kind};records.push(rec)
 try{
  const response=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'TaraRecoveryInventory/1.0','Accept-Encoding':'identity'}})
  rec.status=response.status;rec.contentType=response.headers.get('content-type')
  if(response.status!==200){await response.body?.cancel();stopped='HTTP '+response.status+'; stop, no retries';return}
  const valid=kind==='html'?/text\/html/i:/javascript|ecmascript/i
  if(!valid.test(rec.contentType??'')){await response.body?.cancel();stopped='unexpected MIME';return}
  const reader=response.body.getReader(),chunks=[];let size=0
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2*1024*1024){await reader.cancel();throw Error('size limit')}chunks.push(value)}
  const b=Buffer.concat(chunks);rec.bytes=b.length;rec.sha256=hash(b);return b.toString('utf8')
 }catch(e){rec.error=e.name;stopped='network or size error; stop, no retries'}
}
let map={},mapEntries=[],mapScopeCount=0,coreReference=false
const html=await obtain('/','html')
if(html){
 records[0].baselineMatch=records[0].sha256===expected
 if(!records[0].baselineMatch)stopped='home baseline drift; no further acquisition'
 else{
  const {scripts,maps}=extractHTML(html);map=maps[0]??{};mapScopeCount=Object.keys(map.scopes??{}).length
  mapEntries=Object.keys(map.imports??{}).map(k=>resolveImport(k,map))
  for(const s of scripts)if(!s.src&&['classic','module','text/javascript','application/javascript'].includes(s.type))graphs.push(graph(s.body,'home#'+s.index,map,origin+'/'))
  coreReference=graphs.some(g=>g.imports.some(i=>!i.external&&i.path==='/phone-scene/scene-core.js'&&!i.queryPresent))
  if(coreReference&&!stopped){await new Promise(r=>setTimeout(r,350));const core=await obtain('/phone-scene/scene-core.js','js');if(core)graphs.push(graph(core,'scene-core',map,origin+'/phone-scene/scene-core.js'))}
 }
}
const summary={records:records.length,success:records.filter(r=>r.status===200).length,graphs:graphs.length,nodes:graphs.reduce((n,g)=>n+g.nodes.length,0),edges:graphs.reduce((n,g)=>n+g.edges.length,0),calls:graphs.reduce((n,g)=>n+g.calls.length,0),constructors:graphs.reduce((n,g)=>n+g.constructors.length,0),cleanup:graphs.reduce((n,g)=>n+g.cleanup.length,0),diagnostics:graphs.reduce((n,g)=>n+g.diagnostics,0),coreReference,mapScopeCount,stopped}
await mkdir('recovery-output',{recursive:true});await writeFile('recovery-output/v3.json',JSON.stringify({summary,records,mapEntries,graphs},null,2)+'\n');console.log(JSON.stringify(summary))
