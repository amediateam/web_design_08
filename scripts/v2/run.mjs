import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {analyzeHTML,analyzeCSS,analyzeJS,analyzeSitemap,hash} from './analyze.mjs'
const baseline=JSON.parse(await readFile(new URL('../../docs/v2/baseline.json',import.meta.url)))
const records=[];let stopped=null
for(const [path,kind,oldBytes,oldHash] of baseline.records){
 if(path.endsWith('.map')||baseline.blocked.includes(path))throw Error('Blocked path in allowlist')
 const rec={path,kind};records.push(rec)
 try{
  const response=await fetch(baseline.origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'TaraRecoveryInventory/1.0','Accept-Encoding':'identity'}})
  rec.status=response.status;rec.contentType=response.headers.get('content-type')
  if(response.status===403||response.status===429){await response.body?.cancel();stopped='HTTP '+response.status+'; no retries';break}
  if(response.status!==200){await response.body?.cancel();stopped='unexpected HTTP '+response.status+'; no redirects/retries';break}
  const reader=response.body.getReader();let size=0;const chunks=[]
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2*1024*1024){await reader.cancel();throw Error('size limit')}chunks.push(value)}
  const bytes=Buffer.concat(chunks),body=bytes.toString('utf8')
  rec.bytes=size;rec.sha256=hash(bytes);rec.baselineMatch=rec.sha256===oldHash&&size===oldBytes
  const mime={html:/text\/html/i,css:/text\/css/i,js:/javascript/i,sitemap:/xml/i,robots:/text\/plain/i}[kind]
  if(!mime.test(rec.contentType??'')){rec.error='unexpected MIME';continue}
  rec.analysis=kind==='html'?analyzeHTML(body,path):kind==='css'?analyzeCSS(body,path):kind==='js'?analyzeJS(body,path):kind==='sitemap'?analyzeSitemap(body):{directives:body.split(/\r?\n/).filter(s=>/^(user-agent|allow|disallow|sitemap):/i.test(s)).length}
 }catch(e){rec.error=e.name;stopped='network or analysis error; no retries';break}
 await new Promise(r=>setTimeout(r,350))
}
const summary={records:records.length,http200:records.filter(r=>r.status===200).length,hashMatches:records.filter(r=>r.baselineMatch).length,analyzed:records.filter(r=>r.analysis).length,stopped}
await mkdir('recovery-output',{recursive:true});await writeFile('recovery-output/v2.json',JSON.stringify({summary,records,excluded:baseline.blocked},null,2)+'\n')
console.log(JSON.stringify(summary))
