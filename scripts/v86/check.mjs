import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
import {decodePNG} from '../v7/png.mjs'
import {crop,compareROI,regression,parity} from '../v8/roi.mjs'
import {diff,darkMask,rows} from '../v83/ink.mjs'
import {joinPresets,copyPresets,joinInk,rankCandidates} from './glyph.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
async function verify(path,hash){const b=await readFile(path);if(sha(b)!==hash)throw Error('digest '+path);return b}
const history=JSON.parse(await verify('semantic-v85/v85/content.json','038a3ad6258d80143a20f46d2bdaaae417b56e41db4074abafd6f6a9da97f95d'))
for(const shot of history.shots)await verify(shot.path.replace('recovery-output','semantic-v85'),shot.sha256)
if(history.shots.length!==62||history.ink.changedPriorSpill!==18||!history.ink.geometrySame)throw Error('historical census')
const oldHeader=new Map(history.reports.find(r=>r.mode==='join').records.filter(r=>r.id.endsWith('-header')).map(r=>[r.id,r.metrics]))
const oldMobile=new Map(history.reports.find(r=>r.mode==='mobile-copy').records.filter(r=>['mobile-0-hero-typography','mobile-0-hero-cta','mobile-1-intro-icons'].includes(r.id)).map(r=>[r.id,r.metrics]))
if(oldHeader.size!==12||oldMobile.size!==3)throw Error('protected census')
const baseline=JSON.parse(await verify('baseline/visual.json','3390f6ddf493cf4364ec42ff5f37fdaf3314ce700880e775cd8e4a5ef59e54d8'))
const frozen=JSON.parse(await verify('frozen-v8/v8/regions.json','193d1d93e3def4ec03fd8e3eb433b6ed1e369ea006b9ef8484968207522edde2'))
const registry=JSON.parse(await readFile('docs/v8/roi-registry.json')),byId=new Map(frozen.records.map(r=>[r.id,r.v8])),expected=new Map(frozen.images.map(x=>[x.path,x.sha256]))
const original=new Map(),prior=new Map()
for(const f of baseline.pairs){
 original.set(f.name,decodePNG(await verify('baseline/'+f.name+'-original.png',f.originalSHA256)))
 prior.set(f.name,decodePNG(await verify('frozen-v8/candidate/'+f.name+'-candidate.png',expected.get('recovery-output/candidate/'+f.name+'-candidate.png'))))
}
const modes=['control','join','mobile-copy'],browser=await chromium.launch(),reports=[],shots=[],control=new Map()
await mkdir('recovery-output/v86',{recursive:true})
async function pageFor(label,mode){
 const c=await browser.newContext({viewport:label==='desktop'?{width:1440,height:900}:{width:390,height:844},deviceScaleFactor:1})
 await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:4173/__recovery/visual?semantic='+mode);await p.locator('.v7-layout').waitFor();await p.evaluate(()=>document.fonts.ready);return {c,p,errors}
}
async function snap(p,name){const path='recovery-output/v86/'+name+'.png',b=await p.screenshot({path});shots.push({path,sha256:sha(b)});return decodePNG(b)}
const measure=p=>p.evaluate(()=>{
 const r=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}
 const one=s=>{const e=document.querySelector(s);return e?r(e):null}
 const all=s=>[...document.querySelectorAll(s)].map(r)
 return {header:one('.v7-header'),button:one('.v7-header button'),mark:one('.v7-header a'),hero:one('#hero-story'),sections:['hold','spend','why','how','join'].map(id=>one('#'+id)),canvas:all('.v7-layout canvas'),copy:one('.v7-copy'),h1:one('.v7-copy h1'),story:one('.v84-story'),tech:one('.v84-tech-row'),cards:all('.v84-tech-row article'),cta:one('.v84-cta'),icons:one('.v84-icons'),intro:one('.v84-intro p'),newH1:one('.v84-start h1')}
})
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const calibration=[],selected={},diagnostics=[]
const seek=async(p,f)=>{await p.evaluate(q=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*q)),f.fraction);await p.waitForTimeout(180)}
const apply=async(p,rule)=>{const st=await p.addStyleTag({content:rule});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(80);return st}
const frozenShot=async(mode,frame)=>{const sh=history.shots.find(s=>s.path.endsWith('/'+mode+'-'+frame+'.png'));return decodePNG(await verify(sh.path.replace('recovery-output','semantic-v85'),sh.sha256))}
const measureFont=async(p,selector)=>p.locator(selector).evaluate(e=>{const s=getComputedStyle(e),c=document.createElement('canvas').getContext('2d');c.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;const m=c.measureText(e.textContent||'');return {font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,tracking:s.letterSpacing,lineHeight:s.lineHeight,width:m.width,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}})
try{
 // Calibration uses desktop-1 and mobile-1 only. Remaining 8 visible Join states are held out.
 for(const label of ['desktop','mobile']){
  const frame=label+'-1',f=baseline.pairs.find(f=>f.name===frame),r=registry.regions.find(r=>r.id===frame+'-join'),{c,p,errors}=await pageFor(label,'join')
  await seek(p,f);const natural=await snap(p,'cal-join-baseline-'+label),arch=await frozenShot('join',frame)
  if(diff(natural,arch).count)throw Error('V85 join baseline RGB mismatch')
  const rect=[label==='desktop'?1282:308,20,58,26]
  diagnostics.push({label,original:joinInk(original.get(frame),rect),v85:joinInk(natural,rect),font:await measureFont(p,'.v85-join-action')})
  for(const preset of joinPresets){
   const st=await apply(p,preset.css),im=await snap(p,'cal-'+preset.id+'-'+label),m=compareROI(crop(original.get(frame),r.rect),crop(im,r.rect))
   calibration.push({family:'join',label,id:preset.id,metrics:m,regressions:regression(byId.get(r.id),m),ink:joinInk(im,rect),font:await measureFont(p,'.v85-join-action')});await st.evaluate(e=>e.remove())
  }await c.close();if(errors.length)throw Error(errors.join(';'))
 }
 // Only one original frame contains Intro Copy: calibration, not independent original holdout.
 {const frame='mobile-1',f=baseline.pairs.find(f=>f.name===frame),r=registry.regions.find(r=>r.id===frame+'-intro-copy'),icons=registry.regions.find(r=>r.id===frame+'-intro-icons'),{c,p,errors}=await pageFor('mobile','mobile-copy')
  await seek(p,f);const natural=await snap(p,'cal-copy-baseline'),arch=await frozenShot('mobile-copy',frame)
  if(diff(natural,arch).count)throw Error('V85 copy baseline RGB mismatch')
  for(const preset of copyPresets){
   const st=await apply(p,preset.css),im=await snap(p,'cal-'+preset.id),m=compareROI(crop(original.get(frame),r.rect),crop(im,r.rect)),i=compareROI(crop(original.get(frame),icons.rect),crop(im,icons.rect))
   calibration.push({family:'copy',id:preset.id,metrics:m,regressions:regression(byId.get(r.id),m),preservation:regression(oldMobile.get(icons.id),i),font:await measureFont(p,'.v84-intro p'),ink:rows(darkMask(im,[20,415,350,100]))});await st.evaluate(e=>e.remove())
  }await c.close();if(errors.length)throw Error(errors.join(';'))
 }
 selected.join=rankCandidates(joinPresets,calibration.filter(x=>x.family==='join'))[0]
 selected.copy=rankCandidates(copyPresets,calibration.filter(x=>x.family==='copy'))[0]
 for(const mode of modes){
  const records=[],boundaries=[],geometries=[],glyph=[]
  for(const label of ['desktop','mobile']){
   const {c,p,errors}=await pageFor(label,mode)
   if(mode==='join')await apply(p,selected.join.css)
   if(mode==='mobile-copy'&&label==='mobile')await apply(p,selected.copy.css)
   for(const f of baseline.pairs.filter(x=>x.name.startsWith(label))){
    await p.evaluate(q=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*q)),f.fraction);await p.waitForTimeout(180)
    const g=await measure(p),im=await snap(p,mode+'-'+f.name)
    if(mode==='control')control.set(f.name,{g,im})
    const ctl=control.get(f.name),keys=['header',...(mode.startsWith('join')?[]:['button']),'hero','sections','canvas',...(mode.startsWith('join')?[]:['mark'])]
    const geomErrors=keys.filter(k=>!equal(ctl.g[k],g[k]))
    // Declared whole semantic section is the allowed region for new content, not a crop
    // of the desired pixel change. Old strict regional gates still run for every ROI.
    const allowed=[]
    if(g.tech){allowed.push(g.sections[3])}
    if(mode.startsWith('join'))allowed.push(ctl.g.mark,g.mark,ctl.g.button,g.button)
    if(g.story){allowed.push(g.hero)}
    const d=diff(ctl.im,im,null,allowed)
    boundaries.push({frame:f.name,changed:d.count,outside:d.outside,geometryErrors:geomErrors,frozenRGB:mode==='control'?diff(prior.get(f.name),im).count:null})
    const joinGeometry=mode.startsWith('join')&&f.fraction>0?{rect:g.button,expected:[label==='desktop'?1282:308,20,58,26],maxError:Math.max(...g.button.map((v,i)=>Math.abs(v-[label==='desktop'?1282:308,20,58,26][i])))}:null
    if(joinGeometry&&joinGeometry.maxError>1)geomErrors.push('semanticJoinMeasuredBox')
    geometries.push({frame:f.name,...g,joinGeometry})
    if(g.newH1&&f.name==='mobile-0')glyph.push({frame:f.name,originalRows:rows(darkMask(original.get(f.name),[20,180,350,140])),candidateRows:rows(darkMask(im,[20,180,350,140]))})
    for(const r of registry.regions.filter(x=>x.frame===f.name)){
     const before=byId.get(r.id),m=compareROI(crop(original.get(f.name),r.rect),crop(im,r.rect));records.push({id:r.id,metrics:m,regressions:regression(before,m),parity:parity(m,r.kind,registry.thresholds),deltaSSIM:m.ssim-before.ssim,deltaMAE:m.mae-before.mae})
    }
   }await c.close();if(errors.length)throw Error(errors.join(';'))
  }
  if(records.length!==51||boundaries.length!==12)throw Error('census')
  const headerPreservation=mode.startsWith('join')?records.filter(r=>oldHeader.has(r.id)).map(r=>({id:r.id,againstV84:regression(oldHeader.get(r.id),r.metrics),againstV8:r.regressions,improved:r.deltaSSIM>1e-9||r.deltaMAE< -1e-9})):[] 
  const mobilePreservation=mode==='mobile-copy'?records.filter(r=>oldMobile.has(r.id)).map(r=>({id:r.id,againstV85:regression(oldMobile.get(r.id),r.metrics),againstV8:r.regressions})):[] 
  const bad=records.filter(r=>r.regressions.length),good=records.filter(r=>!r.regressions.length&&(r.deltaSSIM>1e-9||r.deltaMAE< -1e-9)),fail=boundaries.filter(r=>r.outside||r.geometryErrors.length||r.frozenRGB)
  reports.push({mode,records,boundaries,geometries,glyph,headerPreservation,mobilePreservation,summary:{regressions:bad.length,improved:good.length,boundaryFailures:fail.length,v84HeaderRegressions:headerPreservation.filter(x=>x.againstV84.length).length,headerImprovements:headerPreservation.filter(x=>x.improved&&!x.againstV8.length).length,v85MobileRegressions:mobilePreservation.filter(x=>x.againstV85.length).length,pixelProxyPass:records.filter(r=>r.parity.status==='PASS_PIXEL_PROXY_GEOMETRY_HOLD').length},decision:bad.length||fail.length||headerPreservation.some(x=>x.againstV84.length)||mobilePreservation.some(x=>x.againstV85.length)?'REJECT':mode==='control'?'PASS_CONTROL':'REVIEW_ONLY'})
 }
 // Causal visibility ablation: only H1 visibility changes, not its box or any other element.
 const {c,p}=await pageFor('mobile','control'),before=await snap(p,'ink-visible')
 const g0=await measure(p);await p.locator('.v7-copy h1').evaluate(e=>e.style.visibility='hidden');await p.waitForTimeout(100)
 const after=await snap(p,'ink-hidden'),g1=await measure(p),ablation=diff(before,after,null,[g0.h1])
 const coords=[...Array.from({length:8},(_,i)=>83+i),...Array.from({length:10},(_,i)=>244+i)].map(x=>{const k=(367*before.width+x)*4;return {x,y:367,changed:before.data[k]!==after.data[k]||before.data[k+1]!==after.data[k+1]||before.data[k+2]!==after.data[k+2]}})
 await c.close()
 const ink={ablation,geometrySame:equal(g0,g1),controlRGB:diff(before,prior.get('mobile-0')).count,priorSpill:coords,changedPriorSpill:coords.filter(x=>x.changed).length}
 const out={historicalContentVerified:62,diagnostics,calibration,selected,reports,ink,shots,summary:{screenshots:shots.length,regionalComparisons:reports.length*51,semanticComponentsAccepted:0}}
 const json=JSON.stringify(out,null,2)+'\n';await writeFile('recovery-output/v86/content.json',json)
 console.log('V86_GLYPH',JSON.stringify({sha256:sha(json),summary:out.summary,diagnostics,selected,calibration:calibration.map(x=>({family:x.family,id:x.id,label:x.label,ssim:x.metrics.ssim,mae:x.metrics.mae,changed:x.metrics.changedPixelFraction,recall:x.metrics.fg.recall,regressions:x.regressions,preservation:x.preservation})),ink:{geometrySame:ink.geometrySame,controlRGB:ink.controlRGB,changedPriorSpill:ink.changedPriorSpill,count:ablation.count,outside:ablation.outside,bbox:ablation.bbox},reports:reports.map(r=>({mode:r.mode,summary:r.summary,decision:r.decision,headerPreservation:r.headerPreservation,mobilePreservation:r.mobilePreservation,regressed:r.records.filter(x=>x.regressions.length).map(x=>({id:x.id,metrics:x.regressions})),improved:r.records.filter(x=>!x.regressions.length&&(x.deltaSSIM>1e-9||x.deltaMAE< -1e-9)).map(x=>x.id),boundaryFailures:r.boundaries.filter(x=>x.outside||x.geometryErrors.length||x.frozenRGB),targetMetrics:r.records.filter(x=>['desktop-5-header','desktop-5-join','mobile-0-hero-typography','mobile-0-hero-cta','mobile-1-intro-icons','mobile-1-intro-copy'].includes(x.id)).map(x=>({id:x.id,ssim:x.metrics.ssim,bbox:x.metrics.bboxError,recall:x.metrics.fg.recall}))}))}))
 if(reports[0].decision!=='PASS_CONTROL'||!ink.geometrySame||ink.controlRGB||ink.changedPriorSpill!==18)process.exitCode=1
}finally{await browser.close()}
