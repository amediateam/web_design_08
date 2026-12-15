import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
import {decodePNG} from '../v7/png.mjs'
import {crop,compareROI,regression,parity} from '../v8/roi.mjs'
import {diff,darkMask,rows} from '../v83/ink.mjs'
import {mandatoryGates,diagnosticMask,inkRows} from '../v810/gates.mjs'
import {cardGeometry,splitRGB,edgeBands} from '../v812/trials.mjs'
import {presets,experimentModes,selectPreset,protectedIds,checkPreserved} from './trials.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
async function verify(path,hash){const b=await readFile(path);if(sha(b)!==hash)throw Error('digest '+path);return b}
const history=JSON.parse(await verify('semantic-v85/v85/content.json','038a3ad6258d80143a20f46d2bdaaae417b56e41db4074abafd6f6a9da97f95d'))
const v86=JSON.parse(await verify('glyph-v86/v86/content.json','0c3a797f0aa2b5daba23ab6b4f23b43bd85fc14ecb930bbfc319cbcc959d0209'))
for(const shot of v86.shots)await verify(shot.path.replace('recovery-output','glyph-v86'),shot.sha256)
if(v86.shots.length!==69)throw Error('V86 census')
const closingInput=JSON.parse(await verify('context-v87/v87/content.json','97c6cad7674366a348c3275b99513429ac2b69249499294ff8c702945fc3dfe4'))
const rasterInput=JSON.parse(await verify('context-v87/v87/raster.json','e27d7b7d5ce3f5428424561d5fdff8750c30f54c7671393fa889c2f25204deda'))
if(closingInput.shots.length!==38||rasterInput.length!==6||new Set(rasterInput.map(x=>x.engine)).size!==3)throw Error('V87 census')
for(const shot of [...closingInput.shots,...rasterInput])await verify(shot.path.replace('recovery-output','context-v87'),shot.sha256)
const closingV87=JSON.parse(await verify('closing-v87/v87-final/content.json','992f26e650596cde7b3f2e1a05c94ffb502603fee05c9889325591a6df7ab206'))
if(closingV87.shots.length!==38)throw Error('closing V87 census')
for(const shot of closingV87.shots)await verify(shot.path.replace('recovery-output','closing-v87'),shot.sha256)
const v88=JSON.parse(await verify('integration-v88/v88/content.json','af3751884d91c686bb727fc3d6e2c7a06c1dc7ce7c6a40e4f1c121703e02fe06'))
if(v88.shots.length!==50)throw Error('V88 census')
for(const shot of v88.shots)await verify(shot.path.replace('recovery-output','integration-v88'),shot.sha256)
const acceptedDesktop=v88.reports.find(r=>r.mode==='desktop')
if(acceptedDesktop.decision!=='PASS_ISOLATED_NONREGRESSION')throw Error('V88 accepted baseline')
const acceptedByFrame=new Map()
for(const shot of acceptedDesktop===undefined?[]:v88.shots.filter(x=>x.path.includes('/desktop-'))){const name=shot.path.split('/').pop().replace(/^desktop-/,'').replace(/\.png$/,'');acceptedByFrame.set(name,decodePNG(await verify(shot.path.replace('recovery-output','integration-v88'),shot.sha256)))}
if(acceptedByFrame.size!==12)throw Error('desktop frame census')
const chainBaseline=v88.reports.find(r=>r.mode==='context').records.find(r=>r.id==='mobile-4-chain-media').metrics
const v89=JSON.parse(await verify('isolation-v89/v89/content.json','47e5f497c03c4bb091d64871264b59ca280819fb9bd1376cb4f4c8f438d8361a'))
if(v89.shots.length!==62)throw Error('V89 census')
for(const shot of v89.shots)await verify(shot.path.replace('recovery-output','isolation-v89'),shot.sha256)
const acceptedChain=v89.reports.find(r=>r.mode==='chain')
if(acceptedChain?.decision!=='PASS_ISOLATED_NONREGRESSION')throw Error('chain baseline not accepted')
const acceptedChainFrames=new Map()
for(const shot of v89.shots.filter(x=>x.path.includes('/chain-'))){const name=shot.path.split('/').pop().replace(/^chain-/,'').replace(/\.png$/,'');acceptedChainFrames.set(name,decodePNG(await verify(shot.path.replace('recovery-output','isolation-v89'),shot.sha256)))}
if(acceptedChainFrames.size!==12)throw Error('chain archive census')
const v810=JSON.parse(await verify('protected-v810/v810/content.json','3072f019a657c950fb4d8f8c0a819ab88be132c790f833497fbfdaee2dc06f71'))
if(v810.shots.length!==62||!v810.required.pass)throw Error('V810 census/gate')
for(const shot of v810.shots)await verify(shot.path.replace('recovery-output','protected-v810'),shot.sha256)
const colorArchive=v810.reports.find(r=>r.mode==='color810')
const v811=JSON.parse(await verify('isolation-v811/v811/content.json','3c9781c3c8d43522e07943205cd855838d15e411791a4c988775f25e7c2bb706'))
if(v811.shots.length!==74||!v811.required.pass)throw Error('V811 census/gate')
for(const shot of v811.shots)await verify(shot.path.replace('recovery-output','isolation-v811'),shot.sha256)
const gradientArchive=v811.reports.find(r=>r.mode==='gradient811')
const glyphArchive=v811.reports.find(r=>r.mode==='glyph811')
const v812=JSON.parse(await verify('isolation-v812/v812/content.json','26984cdf2a70087ad04016c107de7f61f32c9fef31be495fec670a0b80ef0c4d'))
if(v812.shots.length!==74||!v812.required.pass)throw Error('V812 census')
for(const shot of v812.shots)await verify(shot.path.replace('recovery-output','isolation-v812'),shot.sha256)
const textArchive=v812.reports.find(r=>r.mode==='text812')
if(textArchive.summary.regressions!==2||textArchive.summary.v85HeaderRegressions||textArchive.summary.v85MobileRegressions)throw Error('Text812 baseline')
const textFrames=new Map()
for(const shot of v812.shots.filter(x=>x.path.includes('/text812-'))){const name=shot.path.split('/').pop().replace(/^text812-/,'').replace(/\.png$/,'');textFrames.set(name,decodePNG(await verify(shot.path.replace('recovery-output','isolation-v812'),shot.sha256)))}
if(textFrames.size!==12)throw Error('Text812 frames')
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
const modes=['control','desktop','chain',...experimentModes],browser=await chromium.launch(),reports=[],shots=[],control=new Map()
await mkdir('recovery-output/v813',{recursive:true})
async function pageFor(label,mode){
 const c=await browser.newContext({viewport:label==='desktop'?{width:1440,height:900}:{width:390,height:844},deviceScaleFactor:1})
 await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:4173/__recovery/visual?'+(mode==='control'||mode==='desktop'?'integration='+mode:'mobileIsolation='+(experimentModes.includes(mode)?'protected813':mode)));await p.locator('.v7-layout').waitFor();await p.evaluate(()=>document.fonts.ready);return {c,p,errors}
}
async function snap(p,name){const path='recovery-output/v813/'+name+'.png',b=await p.screenshot({path});shots.push({path,sha256:sha(b)});return decodePNG(b)}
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
async function wrapBenefits(p){
 await p.locator('.v87-benefits article:first-child p').evaluate(e=>{
  const original=e.textContent, nodes=[...e.childNodes]
  for(const n of nodes)if(n.nodeType===3&&n.textContent){const span=document.createElement('span');span.className='v813-line';span.textContent=n.textContent;n.replaceWith(span)}
  if(e.textContent!==original)throw Error('Benefits text changed')
 })
}
async function applyTrial(p,mode){
 if(mode==='benefits813'||mode==='combined813'){await wrapBenefits(p);await apply(p,selected.benefits.css)}
 if(mode==='intro813'||mode==='combined813')await apply(p,selected.intro.css)
}
try{
 // Fixed candidates chosen from measured line widths, never from holdout frames.
 // Only one original frame per copy exists: independent original holdout remains HOLD.
 for(const family of ['benefits','intro']){
  const frame=family==='benefits'?'mobile-4':'mobile-1',id=family==='benefits'?'mobile-4-benefits-copy':'mobile-1-intro-copy',f=baseline.pairs.find(x=>x.name===frame),roi=registry.regions.find(x=>x.id===id)
  const {c,p,errors}=await pageFor('mobile','base813')
  await seek(p,f)
  if(diff(textFrames.get(frame),decodePNG(await p.screenshot())).count)throw Error('Text812 reproduction '+frame)
  if(family==='benefits')await wrapBenefits(p)
  for(const preset of presets[family]){
   const st=await apply(p,preset.css),im=await snap(p,'cal-'+preset.id),m=compareROI(crop(original.get(frame),roi.rect),crop(im,roi.rect))
   const preserved=registry.regions.filter(r=>r.frame===frame&&protectedIds.includes(r.id)).map(r=>({id:r.id,regressions:regression(textArchive.records.find(x=>x.id===r.id).metrics,compareROI(crop(original.get(frame),r.rect),crop(im,r.rect)))}))
   calibration.push({family,id:preset.id,frame,metrics:m,regressions:regression(byId.get(id),m),preserved,font:await measureFont(p,family==='benefits'?'.v87-benefits article:first-child p':'.v84-intro p')})
   await st.evaluate(e=>e.remove())
  }
  await c.close();if(errors.length)throw Error(errors.join(';'))
  selected[family]=selectPreset(presets[family],calibration.filter(r=>r.family===family))
 }
 for(const mode of modes){
  const records=[],boundaries=[],geometries=[],glyph=[]
  for(const label of ['desktop','mobile']){
   const {c,p,errors}=await pageFor(label,mode)
   if(label==='mobile'&&experimentModes.includes(mode))await applyTrial(p,mode)
   for(const f of baseline.pairs.filter(x=>x.name.startsWith(label))){
    await p.evaluate(q=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*q)),f.fraction);await p.waitForTimeout(180)
    const g=await measure(p),im=await snap(p,mode+'-'+f.name)
    if(mode==='control')control.set(f.name,{g,im})
    const active=mode!=='control'&&(label==='desktop'||experimentModes.includes(mode)),storyActive=active&&label==='mobile'
    const ctl=control.get(f.name),keys=['header',...(active?[]:['button']),'hero','sections','canvas',...(active?[]:['mark'])]
    const geomErrors=keys.filter(k=>!equal(ctl.g[k],g[k]))
    // Declared whole semantic section is the allowed region for new content, not a crop
    // of the desired pixel change. Old strict regional gates still run for every ROI.
    const allowed=[]
    if(g.tech){allowed.push(g.sections[3])}
    if(active)allowed.push(ctl.g.mark,g.mark,ctl.g.button,g.button,...(experimentModes.includes(mode)&&label==='mobile'?[g.sections[2]]:[]))
    if(g.story){allowed.push(g.hero)}
    const chainBox=mode==='chain'&&label==='mobile'?await p.locator('.v89-chain-position .v87-chain-art').evaluate(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}):null
    if(chainBox)allowed.push(chainBox)
    const d=diff(ctl.im,im,null,allowed)
    boundaries.push({frame:f.name,changed:d.count,outside:d.outside,geometryErrors:geomErrors,frozenRGB:!active&&!chainBox?diff(prior.get(f.name),im).count:null,acceptedDesktopRGB:mode!=='control'&&label==='desktop'?diff(acceptedByFrame.get(f.name),im).count:null,acceptedChainRGB:mode==='chain'?diff(acceptedChainFrames.get(f.name),im).count:null,textBaseRGB:mode==='base813'?diff(textFrames.get(f.name),im).count:null,noticeRGB:experimentModes.includes(mode)&&label==='mobile'?diff(crop(textFrames.get(f.name),[0,827,390,17]),crop(im,[0,827,390,17])).count:null})
    const joinGeometry=active&&f.fraction>0?{rect:g.button,expected:[label==='desktop'?1282:308,20,58,26],maxError:Math.max(...g.button.map((v,i)=>Math.abs(v-[label==='desktop'?1282:308,20,58,26][i])))}:null
    if(joinGeometry&&joinGeometry.maxError>1)geomErrors.push('semanticJoinMeasuredBox')
    const contextGeometry=experimentModes.includes(mode)&&f.name==='mobile-4'?await p.locator('.v87-benefits').evaluate(e=>{const box=s=>{const r=e.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]};return {card:box('.v87-card-art'),inner:box('.v87-card-art div'),chain:box('.v87-chain-art'),heading:box('h3'),copy:box('p'),innerTransform:getComputedStyle(e.querySelector('.v87-card-art div')).transform}}):null
    geometries.push({frame:f.name,...g,joinGeometry,contextGeometry,chainBox})
    if(g.newH1&&f.name==='mobile-0')glyph.push({frame:f.name,originalRows:rows(darkMask(original.get(f.name),[20,180,350,140])),candidateRows:rows(darkMask(im,[20,180,350,140]))})
    for(const r of registry.regions.filter(x=>x.frame===f.name)){
     const before=byId.get(r.id),m=compareROI(crop(original.get(f.name),r.rect),crop(im,r.rect));records.push({id:r.id,metrics:m,regressions:regression(before,m),parity:parity(m,r.kind,registry.thresholds),deltaSSIM:m.ssim-before.ssim,deltaMAE:m.mae-before.mae})
    }
   }await c.close();if(errors.length)throw Error(errors.join(';'))
  }
  if(records.length!==51||boundaries.length!==12)throw Error('census')
  const headerPreservation=mode!=='control'?records.filter(r=>oldHeader.has(r.id)&&(!['desktop','chain'].includes(mode)||r.id.startsWith('desktop-'))).map(r=>({id:r.id,againstV85:regression(oldHeader.get(r.id),r.metrics),againstV8:r.regressions,improved:r.deltaSSIM>1e-9||r.deltaMAE< -1e-9})):[] 
  const mobilePreservation=experimentModes.includes(mode)?records.filter(r=>oldMobile.has(r.id)).map(r=>({id:r.id,againstV85:regression(oldMobile.get(r.id),r.metrics),againstV8:r.regressions})):[] 
  const chainCheck=mode==='chain'||experimentModes.includes(mode)?{geometry:mode==='chain'?geometries.find(r=>r.frame==='mobile-4').chainBox:geometries.find(r=>r.frame==='mobile-4').contextGeometry.chain,regressions:regression(chainBaseline,records.find(r=>r.id==='mobile-4-chain-media').metrics)}:null
  const colorComparison=experimentModes.includes(mode)?records.filter(r=>['mobile-4-header','mobile-4-join','mobile-4-benefits-copy','mobile-4-chain-copy','mobile-1-intro-copy'].includes(r.id)).map(r=>({id:r.id,regressions:regression(textArchive.records.find(x=>x.id===r.id).metrics,r.metrics)})):[]
  const stable=experimentModes.includes(mode)?checkPreserved(records,textArchive.records):null
  const bad=records.filter(r=>r.regressions.length),good=records.filter(r=>!r.regressions.length&&(r.deltaSSIM>1e-9||r.deltaMAE< -1e-9)),fail=boundaries.filter(r=>r.outside||r.geometryErrors.length||r.frozenRGB||r.acceptedDesktopRGB||r.acceptedChainRGB||r.textBaseRGB||r.noticeRGB)
  reports.push({mode,records,boundaries,geometries,glyph,headerPreservation,mobilePreservation,chainCheck,colorComparison,stable,summary:{regressions:bad.length,improved:good.length,boundaryFailures:fail.length,v85HeaderRegressions:headerPreservation.filter(x=>x.againstV85.length).length,headerImprovements:headerPreservation.filter(x=>x.improved&&!x.againstV8.length).length,v85MobileRegressions:mobilePreservation.filter(x=>x.againstV85.length).length,pixelProxyPass:records.filter(r=>r.parity.status==='PASS_PIXEL_PROXY_GEOMETRY_HOLD').length},decision:bad.length||fail.length||headerPreservation.some(x=>x.againstV85.length)||mobilePreservation.some(x=>x.againstV85.length)||(stable&&!stable.pass)||(chainCheck&&(chainCheck.regressions.length||chainCheck.geometry.some((v,i)=>Math.abs(v-[24,377,342,342][i])>0.015625)))?'REJECT':mode==='control'?'PASS_CONTROL':['desktop','chain'].includes(mode)?'PASS_ISOLATED_NONREGRESSION':'REVIEW_ONLY'})
 }
 // Causal visibility ablation: only H1 visibility changes, not its box or any other element.
 const {c,p}=await pageFor('mobile','control'),before=await snap(p,'ink-visible')
 const g0=await measure(p);await p.locator('.v7-copy h1').evaluate(e=>e.style.visibility='hidden');await p.waitForTimeout(100)
 const after=await snap(p,'ink-hidden'),g1=await measure(p),ablation=diff(before,after,null,[g0.h1])
 const coords=[...Array.from({length:8},(_,i)=>83+i),...Array.from({length:10},(_,i)=>244+i)].map(x=>{const k=(367*before.width+x)*4;return {x,y:367,changed:before.data[k]!==after.data[k]||before.data[k+1]!==after.data[k+1]||before.data[k+2]!==after.data[k+2]}})
 await c.close()
 const ink={ablation,geometrySame:equal(g0,g1),controlRGB:diff(before,prior.get('mobile-0')).count,priorSpill:coords,changedPriorSpill:coords.filter(x=>x.changed).length}
 const required=mandatoryGates(reports,registry.regions.map(r=>r.id))
 const baseReport=reports.find(r=>r.mode==='base813')
 const textProtection={pass:baseReport?.stable?.pass===true&&baseReport.boundaries.length===12&&baseReport.boundaries.every(b=>b.textBaseRGB===0&&(!b.frame.startsWith('mobile')||b.noticeRGB===0))&&baseReport.summary.regressions===2&&baseReport.summary.v85HeaderRegressions===0&&baseReport.summary.v85MobileRegressions===0,frames:baseReport?.boundaries.map(b=>({frame:b.frame,changed:b.textBaseRGB,notice:b.noticeRGB})),stable:baseReport?.stable}
 const r4=registry.regions.filter(r=>['mobile-4-header','mobile-4-join','mobile-4-benefits-copy','mobile-4-chain-copy'].includes(r.id))
 const source=original.get('mobile-4')
 for(const [label,im] of [['v88',decodePNG(await verify('integration-v88/v88/context-mobile-4.png',v88.shots.find(x=>x.path.endsWith('/context-mobile-4.png')).sha256))],['v89',decodePNG(await verify('isolation-v89/v89/context89-mobile-4.png',v89.shots.find(x=>x.path.endsWith('/context89-mobile-4.png')).sha256))],['gradient811',decodePNG(await verify('isolation-v811/v811/gradient811-mobile-4.png',v811.shots.find(x=>x.path.endsWith('/gradient811-mobile-4.png')).sha256))],['text812',textFrames.get('mobile-4')],...await Promise.all(experimentModes.map(async mode=>[mode,decodePNG(await readFile('recovery-output/v813/'+mode+'-mobile-4.png'))]))]){
  for(const r of r4){const a=crop(source,r.rect),b=crop(im,r.rect),m=diagnosticMask(a,b,r.id==='mobile-4-join'?[18,20,58,26]:null);diagnostics.push({label,id:r.id,...m,rgbSplit:splitRGB(a,b,r.rect[1]),edgeBands:r.id==='mobile-4-header'?edgeBands(a,b):null,originalRows:inkRows(a,r.rect[1]),candidateRows:inkRows(b,r.rect[1])})}
 }
 const cardProfiles=[{label:'original',...cardGeometry(source)},{label:'color810',...cardGeometry(decodePNG(await verify('protected-v810/v810/color810-mobile-4.png',v810.shots.find(x=>x.path.endsWith('/color810-mobile-4.png')).sha256)))}]
 for(const mode of experimentModes)cardProfiles.push({label:mode,...cardGeometry(decodePNG(await readFile('recovery-output/v813/'+mode+'-mobile-4.png')))})
 const out={cardProfiles,required,textProtection,verifiedV812:74,verifiedV811:74,verifiedV810:62,historicalContentVerified:69,verifiedPriorV87:82,verifiedV88:50,verifiedV89:62,diagnostics,calibration,selected,reports,ink,shots,summary:{screenshots:shots.length,regionalComparisons:reports.length*51,semanticComponentsAccepted:0}}
 const json=JSON.stringify(out,null,2)+'\n';await writeFile('recovery-output/v813/content.json',json)
 console.log('V813_ISOLATION',JSON.stringify({sha256:sha(json),summary:out.summary,required,textProtection,cardProfiles,diagnostics,selected,calibration:calibration.map(x=>({family:x.family,id:x.id,label:x.label,ssim:x.metrics.ssim,mae:x.metrics.mae,changed:x.metrics.changedPixelFraction,recall:x.metrics.fg.recall,regressions:x.regressions,preservation:x.preservation})),ink:{geometrySame:ink.geometrySame,controlRGB:ink.controlRGB,changedPriorSpill:ink.changedPriorSpill,count:ablation.count,outside:ablation.outside,bbox:ablation.bbox},reports:reports.map(r=>({mode:r.mode,summary:r.summary,decision:r.decision,stable:r.stable,colorComparison:r.colorComparison,chainCheck:r.chainCheck,headerPreservation:r.headerPreservation,mobilePreservation:r.mobilePreservation,regressed:r.records.filter(x=>x.regressions.length).map(x=>({id:x.id,metrics:x.regressions})),improved:r.records.filter(x=>!x.regressions.length&&(x.deltaSSIM>1e-9||x.deltaMAE< -1e-9)).map(x=>x.id),boundaryFailures:r.boundaries.filter(x=>x.outside||x.geometryErrors.length||x.frozenRGB),contextGeometry:r.geometries.find(x=>x.frame==='mobile-4')?.contextGeometry,targetMetrics:r.records.filter(x=>['desktop-5-header','desktop-5-join','mobile-4-header','mobile-4-join','mobile-4-benefits-copy','mobile-4-chain-media','mobile-4-chain-copy','mobile-0-hero-typography','mobile-0-hero-cta','mobile-1-intro-icons','mobile-1-intro-copy'].includes(x.id)).map(x=>({id:x.id,ssim:x.metrics.ssim,bbox:x.metrics.bboxError,recall:x.metrics.fg.recall}))}))}))
 if(!required.pass||!textProtection.pass||!ink.geometrySame||ink.controlRGB||ink.changedPriorSpill!==18)process.exitCode=1
}finally{await browser.close()}
