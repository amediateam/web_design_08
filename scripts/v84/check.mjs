import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
import {decodePNG} from '../v7/png.mjs'
import {crop,compareROI,regression,parity} from '../v8/roi.mjs'
import {diff,darkMask,rows} from '../v83/ink.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
async function verify(path,hash){const b=await readFile(path);if(sha(b)!==hash)throw Error('digest '+path);return b}
const optical=JSON.parse(await verify('optical/v83/optical.json','2f41b32adfafc9edd86a4b0074bfe6f90923ed97ccd9a753409c202033801847'))
for(const s of optical.shots)await verify(s.path.replace('recovery-output','optical'),s.sha256)
if(optical.shots.length!==58)throw Error('optical census')
const baseline=JSON.parse(await verify('baseline/visual.json','3390f6ddf493cf4364ec42ff5f37fdaf3314ce700880e775cd8e4a5ef59e54d8'))
const frozen=JSON.parse(await verify('frozen-v8/v8/regions.json','193d1d93e3def4ec03fd8e3eb433b6ed1e369ea006b9ef8484968207522edde2'))
const registry=JSON.parse(await readFile('docs/v8/roi-registry.json')),byId=new Map(frozen.records.map(r=>[r.id,r.v8])),expected=new Map(frozen.images.map(x=>[x.path,x.sha256]))
const original=new Map(),prior=new Map()
for(const f of baseline.pairs){
 original.set(f.name,decodePNG(await verify('baseline/'+f.name+'-original.png',f.originalSHA256)))
 prior.set(f.name,decodePNG(await verify('frozen-v8/candidate/'+f.name+'-candidate.png',expected.get('recovery-output/candidate/'+f.name+'-candidate.png'))))
}
const modes=['control','tech','tech-mark','mobile-story'],browser=await chromium.launch(),reports=[],shots=[],control=new Map()
await mkdir('recovery-output/v84',{recursive:true})
async function pageFor(label,mode){
 const c=await browser.newContext({viewport:label==='desktop'?{width:1440,height:900}:{width:390,height:844},deviceScaleFactor:1})
 await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:4173/__recovery/visual?content='+mode);await p.locator('.v7-layout').waitFor();await p.evaluate(()=>document.fonts.ready);return {c,p,errors}
}
async function snap(p,name){const path='recovery-output/v84/'+name+'.png',b=await p.screenshot({path});shots.push({path,sha256:sha(b)});return decodePNG(b)}
const measure=p=>p.evaluate(()=>{
 const r=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}
 const one=s=>{const e=document.querySelector(s);return e?r(e):null}
 const all=s=>[...document.querySelectorAll(s)].map(r)
 return {header:one('.v7-header'),button:one('.v7-header button'),mark:one('.v7-header a'),hero:one('#hero-story'),sections:['hold','spend','why','how','join'].map(id=>one('#'+id)),canvas:all('.v7-layout canvas'),copy:one('.v7-copy'),h1:one('.v7-copy h1'),story:one('.v84-story'),tech:one('.v84-tech-row'),cards:all('.v84-tech-row article'),cta:one('.v84-cta'),icons:one('.v84-icons'),intro:one('.v84-intro p'),newH1:one('.v84-start h1')}
})
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
try{
 for(const mode of modes){
  const records=[],boundaries=[],geometries=[],glyph=[]
  for(const label of ['desktop','mobile']){
   const {c,p,errors}=await pageFor(label,mode)
   for(const f of baseline.pairs.filter(x=>x.name.startsWith(label))){
    await p.evaluate(q=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*q)),f.fraction);await p.waitForTimeout(180)
    const g=await measure(p),im=await snap(p,mode+'-'+f.name)
    if(mode==='control')control.set(f.name,{g,im})
    const ctl=control.get(f.name),keys=['header','button','hero','sections','canvas',...(mode==='tech-mark'?[]:['mark'])]
    const geomErrors=keys.filter(k=>!equal(ctl.g[k],g[k]))
    // Declared whole semantic section is the allowed region for new content, not a crop
    // of the desired pixel change. Old strict regional gates still run for every ROI.
    const allowed=[]
    if(g.tech){allowed.push(g.sections[3])}
    if(mode==='tech-mark')allowed.push(ctl.g.mark,g.mark)
    if(g.story){allowed.push(g.hero)}
    const d=diff(ctl.im,im,null,allowed)
    boundaries.push({frame:f.name,changed:d.count,outside:d.outside,geometryErrors:geomErrors,frozenRGB:mode==='control'?diff(prior.get(f.name),im).count:null})
    geometries.push({frame:f.name,...g})
    if(g.newH1&&f.name==='mobile-0')glyph.push({frame:f.name,originalRows:rows(darkMask(original.get(f.name),[20,180,350,140])),candidateRows:rows(darkMask(im,[20,180,350,140]))})
    for(const r of registry.regions.filter(x=>x.frame===f.name)){
     const before=byId.get(r.id),m=compareROI(crop(original.get(f.name),r.rect),crop(im,r.rect));records.push({id:r.id,metrics:m,regressions:regression(before,m),parity:parity(m,r.kind,registry.thresholds),deltaSSIM:m.ssim-before.ssim,deltaMAE:m.mae-before.mae})
    }
   }await c.close();if(errors.length)throw Error(errors.join(';'))
  }
  if(records.length!==51||boundaries.length!==12)throw Error('census')
  const bad=records.filter(r=>r.regressions.length),good=records.filter(r=>!r.regressions.length&&(r.deltaSSIM>1e-9||r.deltaMAE< -1e-9)),fail=boundaries.filter(r=>r.outside||r.geometryErrors.length||r.frozenRGB)
  reports.push({mode,records,boundaries,geometries,glyph,summary:{regressions:bad.length,improved:good.length,boundaryFailures:fail.length,pixelProxyPass:records.filter(r=>r.parity.status==='PASS_PIXEL_PROXY_GEOMETRY_HOLD').length},decision:bad.length||fail.length?'REJECT':mode==='control'?'PASS_CONTROL':'REVIEW_ONLY'})
 }
 // Causal visibility ablation: only H1 visibility changes, not its box or any other element.
 const {c,p}=await pageFor('mobile','control'),before=await snap(p,'ink-visible')
 const g0=await measure(p);await p.locator('.v7-copy h1').evaluate(e=>e.style.visibility='hidden');await p.waitForTimeout(100)
 const after=await snap(p,'ink-hidden'),g1=await measure(p),ablation=diff(before,after,null,[g0.h1])
 const coords=[...Array.from({length:8},(_,i)=>83+i),...Array.from({length:10},(_,i)=>244+i)].map(x=>{const k=(367*before.width+x)*4;return {x,y:367,changed:before.data[k]!==after.data[k]||before.data[k+1]!==after.data[k+1]||before.data[k+2]!==after.data[k+2]}})
 await c.close()
 const ink={ablation,geometrySame:equal(g0,g1),controlRGB:diff(before,prior.get('mobile-0')).count,priorSpill:coords,changedPriorSpill:coords.filter(x=>x.changed).length}
 const out={historicalOpticalVerified:58,reports,ink,shots,summary:{screenshots:shots.length,regionalComparisons:reports.length*51,semanticComponentsAccepted:0}}
 const json=JSON.stringify(out,null,2)+'\n';await writeFile('recovery-output/v84/content.json',json)
 console.log('V84_CONTENT',JSON.stringify({sha256:sha(json),summary:out.summary,ink:{geometrySame:ink.geometrySame,controlRGB:ink.controlRGB,changedPriorSpill:ink.changedPriorSpill,count:ablation.count,outside:ablation.outside,bbox:ablation.bbox},reports:reports.map(r=>({mode:r.mode,summary:r.summary,decision:r.decision,regressed:r.records.filter(x=>x.regressions.length).map(x=>({id:x.id,metrics:x.regressions})),improved:r.records.filter(x=>!x.regressions.length&&(x.deltaSSIM>1e-9||x.deltaMAE< -1e-9)).map(x=>x.id),boundaryFailures:r.boundaries.filter(x=>x.outside||x.geometryErrors.length||x.frozenRGB),targetMetrics:r.records.filter(x=>['desktop-5-header','mobile-0-hero-typography','mobile-0-hero-cta','mobile-1-intro-icons','mobile-1-intro-copy'].includes(x.id)).map(x=>({id:x.id,ssim:x.metrics.ssim,bbox:x.metrics.bboxError,recall:x.metrics.fg.recall}))}))}))
 if(reports[0].decision!=='PASS_CONTROL'||!ink.geometrySame||ink.controlRGB||ink.changedPriorSpill!==18)process.exitCode=1
}finally{await browser.close()}
