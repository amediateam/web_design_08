import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {decodePNG} from '../v7/png.mjs'
import {crop,compareROI,parity,regression} from './roi.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
const registry=JSON.parse(await readFile('docs/v8/roi-registry.json','utf8'))
const raw=await readFile('baseline/visual.json')
if(hash(raw)!=='3390f6ddf493cf4364ec42ff5f37fdaf3314ce700880e775cd8e4a5ef59e54d8')throw Error('baseline metadata hash')
const baseline=JSON.parse(raw),accept=JSON.parse(await readFile('docs/v7/acceptance.json','utf8'))
if(baseline.pairs.length!==12||accept.pairs.length!==12||new Set(registry.regions.map(r=>r.id)).size!==registry.regions.length)throw Error('census')
const records=[],images=[],frameSet=new Set()
async function load(path,expected){const b=await readFile(path);const sha256=hash(b);if(expected&&sha256!==expected)throw Error('image integrity: '+path);const im=decodePNG(b);images.push({path,sha256,width:im.width,height:im.height});return im}
for(const p of baseline.pairs){
 if(frameSet.has(p.name))throw Error('duplicate frame');frameSet.add(p.name)
 const prior=accept.pairs.find(x=>x.name===p.name);if(!prior||prior.originalSHA256!==p.originalSHA256)throw Error('frame manifest')
 const a=await load('baseline/'+p.name+'-original.png',p.originalSHA256),b=await load('baseline/'+p.name+'-local.png',p.localSHA256),c=await load('previous/'+p.name+'-candidate.png',prior.candidateSHA256),d=await load('recovery-output/candidate/'+p.name+'-candidate.png')
 for(const r of registry.regions.filter(r=>r.frame===p.name)){
  const x=crop(a,r.rect),old=compareROI(x,crop(b,r.rect)),v7=compareROI(x,crop(c,r.rect)),v8=compareROI(x,crop(d,r.rect))
  records.push({...r,baseline:old,v7,v8,parity:parity(v8,r.kind,registry.thresholds),regressions:regression(v7,v8)})
 }
}
if(records.length!==registry.regions.length||images.length!==48||frameSet.size!==12)throw Error('incomplete evidence')
const summary={regions:records.length,historicalImages:36,newImages:12,historicalAndCurrentRegionComparisons:records.length*3,failedParity:records.filter(r=>r.parity.status==='FAIL_VISUAL').length,holdNoForeground:records.filter(r=>r.parity.status==='HOLD_NO_FOREGROUND').length,pixelProxyPass:records.filter(r=>r.parity.status==='PASS_PIXEL_PROXY_GEOMETRY_HOLD').length,regressedRegions:records.filter(r=>r.regressions.length).length,acceptedComponents:0}
await mkdir('recovery-output/v8',{recursive:true})
const output={summary,registrySHA256:hash(await readFile('docs/v8/roi-registry.json')),images,records,notes:'No semantic component accepted without independently aligned DOM geometry. Strict regression compares every fixed ROI to frozen V7 candidate; absolute parity is a separate release gate.'}
const json=JSON.stringify(output,null,2)+'\n';await writeFile('recovery-output/v8/regions.json',json)
console.log('V8_SUMMARY',JSON.stringify({summary,sha256:hash(json),records:records.map(r=>({id:r.id,component:r.component,ssim:r.v8.ssim,mae:r.v8.mae,changed:r.v8.changedPixelFraction,fgRecall:r.v8.fg.recall,edgeRecall:r.v8.edge.recall,bboxError:r.v8.bboxError,status:r.parity.status,regressions:r.regressions}))}))
if(summary.regressedRegions||process.argv.includes('--require-parity')&&summary.acceptedComponents!==summary.regions)process.exitCode=1
