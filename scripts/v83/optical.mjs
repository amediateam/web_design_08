import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
import {decodePNG} from '../v7/png.mjs'
import {crop,compareROI,parity,regression} from '../v8/roi.mjs'
import {darkMask,intersect,bounds,match,diff,rows} from './ink.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
async function verified(path,hash){const b=await readFile(path);if(sha(b)!==hash)throw Error('digest '+path);return b}
const baseline=JSON.parse(await verified('baseline/visual.json','3390f6ddf493cf4364ec42ff5f37fdaf3314ce700880e775cd8e4a5ef59e54d8'))
const old=JSON.parse(await verified('isolation/v82/isolation.json','fba161fee3c8970bf3878670aa41408ce25c348b971699ac26b0b8e8d7f9d6f3'))
const closing=JSON.parse(await verified('closing/v81/experiments.json','635698e619d20c5bf5079aba8bdcf35ce5e0a98c7b320c32ad3cadfe9af4386f'))
const frozen=JSON.parse(await verified('frozen-v8/v8/regions.json','193d1d93e3def4ec03fd8e3eb433b6ed1e369ea006b9ef8484968207522edde2'))
const registry=JSON.parse(await readFile('docs/v8/roi-registry.json')),byId=new Map(frozen.records.map(r=>[r.id,r.v8])),expected=new Map(frozen.images.map(x=>[x.path,x.sha256]))
if(old.reports.length!==5||closing.reports.length!==5||registry.regions.length!==51)throw Error('census')
let historic=0;const frames=new Map(),controls=new Map(),archive=new Map()
for(const p of baseline.pairs){
 frames.set(p.name,decodePNG(await verified('baseline/'+p.name+'-original.png',p.originalSHA256)))
 controls.set(p.name,decodePNG(await verified('frozen-v8/candidate/'+p.name+'-candidate.png',expected.get('recovery-output/candidate/'+p.name+'-candidate.png'))))
 for(const r of old.reports){const s=r.screens.find(x=>x.frame===p.name);const im=decodePNG(await verified(s.path.replace('recovery-output','isolation'),s.sha256));archive.set(r.mode+'-'+p.name,im);historic++}
 for(const r of closing.reports){const s=r.screens.find(x=>x.frame===p.name);await verified(s.path.replace('recovery-output','closing'),s.sha256);historic++}
}
const markRects={desktop:[70,0,160,70],mobile:[8,0,100,66]},titleRect=[20,180,350,190],stable={},foreground=[],oldMetrics=[]
for(const label of ['desktop','mobile']){
 const masks=Array.from({length:6},(_,i)=>darkMask(frames.get(label+'-'+i),markRects[label]))
 stable[label]=intersect(masks.slice(0,3))
 for(let i=0;i<6;i++)foreground.push({label,frame:i,split:i<3?'calibration':'holdout',...match(stable[label],masks[i]),extraDark:bounds(masks[i]).count-bounds(stable[label]).count})
 for(const mode of ['mark-natural','mark-wide'])oldMetrics.push({label,mode,...match(stable[label],darkMask(archive.get(mode+'-'+label+'-0'),markRects[label]))})
}
const archivedCTA=['desktop','mobile'].map(label=>{const a=archive.get('mark-natural-'+label+'-0'),b=archive.get('mark-wide-'+label+'-0'),x=Math.floor(a.width/2);return {label,...diff(a,b,[x,0,a.width-x,a.height])}})
if(archivedCTA[0].count!==518||archivedCTA[1].count!==503)throw Error('historical CTA count')
const titleReference=darkMask(frames.get('mobile-0'),titleRect),titleRows=rows(titleReference)
const browser=await chromium.launch(),shots=[],calibration=[],composition=[],spill=[],reports=[]
await mkdir('recovery-output/v83',{recursive:true})
const view={desktop:{width:1440,height:900},mobile:{width:390,height:844}}
async function pageFor(label,mode){
 const c=await browser.newContext({viewport:view[label],deviceScaleFactor:1});await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort());const p=await c.newPage()
 await p.goto('http://127.0.0.1:4173/__recovery/visual?isolation='+mode);await p.locator('.v7-layout').waitFor();await p.evaluate(()=>document.fonts.ready);return {c,p}
}
async function snap(p,name){const path='recovery-output/v83/'+name+'.png',b=await p.screenshot({path});shots.push({path,sha256:sha(b)});return decodePNG(b)}
const rects=p=>p.evaluate(()=>{const r=s=>{const e=document.querySelector(s);const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};return {mark:r('.v7-header a'),button:r('.v7-header button'),header:r('.v7-header'),title:r('.v7-copy h1'),ink:document.querySelector('.v82-title-ink')?r('.v82-title-ink'):r('.v7-copy h1'),paragraph:r('.v7-copy p'),hero:r('#hero-story'),sections:['hold','spend','why','how','join'].map(id=>r('#'+id)),canvas:[...document.querySelectorAll('.v7-layout canvas')].map(e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,e.width,e.height]})}})
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
async function css(p,s){const style=await p.addStyleTag({content:s});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(100);return style}
const markPresets=[
 {id:'arial-track',font:'Arial',size:30,weight:800,tracking:0.25},
 {id:'arial-size',font:'Arial',size:32,weight:800,tracking:-0.4},
 {id:'liberation-track',font:'Liberation Sans',size:31,weight:700,tracking:0.2},
 {id:'dejavu-track',font:'DejaVu Sans',size:29,weight:700,tracking:-0.9}
]
const titlePresets=[
 {id:'arial-ink',font:'Arial',size:56,weight:700,tracking:0.8,shift:-7},
 {id:'dejavu-ink',font:'DejaVu Sans',size:54,weight:700,tracking:-1.1,shift:-7},
 {id:'liberation-ink',font:'Liberation Sans',size:58,weight:700,tracking:-0.3,shift:-7}
]
const markCSS=v=>'.v7-header .v82-mark{font-family:"'+v.font+'",Arial,sans-serif;font-size:'+v.size+'px;font-weight:'+v.weight+';letter-spacing:'+v.tracking+'px;line-height:30px;transform:none}'
const titleCSS=v=>'.v82-title-ink{font-family:"'+v.font+'",Arial,sans-serif;font-size:'+v.size+'px;line-height:54px;font-weight:'+v.weight+';letter-spacing:'+v.tracking+'px;position:relative;top:'+v.shift+'px;transform:none}'
async function fontMetrics(p,sel){return p.locator(sel).evaluate(e=>{const s=getComputedStyle(e),canvas=document.createElement('canvas'),c=canvas.getContext('2d');c.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;const t=e.textContent??'',m=c.measureText(t);return {family:s.fontFamily,size:s.fontSize,weight:s.fontWeight,tracking:s.letterSpacing,width:m.width,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent,inkLeft:m.actualBoundingBoxLeft,inkRight:m.actualBoundingBoxRight}})}
try{
 // Reproduction for diagnosis only: old variants are not new acceptance candidates.
 for(const label of ['desktop','mobile']){
  const {c,p}=await pageFor(label,'mark-natural')
  const natural=await snap(p,'diagnostic-natural-'+label),g=await rects(p)
  if(diff(natural,archive.get('mark-natural-'+label+'-0')).count)throw Error('diagnostic natural mismatch')
  for(const [id,rule] of [['link-transform','.v82-mark{transform:scaleX(1.12)}'],['paint-contained','.v82-mark{transform:scaleX(1.12);contain:paint}'],['header-isolation','.v82-mark{transform:scaleX(1.12)}.v7-header{isolation:isolate}'],['button-layer','.v82-mark{transform:scaleX(1.12)}.v7-header button{transform:translateZ(0)}']]){
   const st=await css(p,rule),im=await snap(p,'diagnostic-'+id+'-'+label),x=Math.floor(im.width/2)
   composition.push({label,id,right:diff(natural,im,[x,0,im.width-x,im.height]),buttonGeometrySame:same(g.button,(await rects(p)).button)})
   await st.evaluate(e=>e.remove())
  }
  // Calibration only uses frame zero; all other archived frames excluded from selection.
  for(const v of markPresets){const st=await css(p,markCSS(v)),im=await snap(p,'cal-mark-'+v.id+'-'+label);calibration.push({type:'mark',label,preset:v,match:match(stable[label],darkMask(im,markRects[label])),font:await fontMetrics(p,'.v82-mark')});await st.evaluate(e=>e.remove())}
  await c.close()
 }
 {const {c,p}=await pageFor('mobile','title-natural'),g=await rects(p)
  const local=await snap(p,'diagnostic-title-mobile')
  const {c:cc,p:pc}=await pageFor('mobile','control'),cg=await rects(pc);await cc.close()
  const d=diff(archive.get('control-mobile-0'),local,null,[cg.title,g.ink]);spill.push({frame:'mobile-0',...d,title:g.title,ink:g.ink,originalControlTitle:cg.title})
  for(const v of titlePresets){const st=await css(p,titleCSS(v)),im=await snap(p,'cal-title-'+v.id);calibration.push({type:'title',label:'mobile',preset:v,match:match(titleReference,darkMask(im,titleRect)),rows:rows(darkMask(im,titleRect)),font:await fontMetrics(p,'.v82-title-ink')});await st.evaluate(e=>e.remove())}
  await c.close()
 }
 const rankedMark=markPresets.map(preset=>({preset,score:calibration.filter(x=>x.type==='mark'&&x.preset.id===preset.id).reduce((s,x)=>s+x.match.iou,0)/2})).sort((a,b)=>b.score-a.score)
 const rankedTitle=calibration.filter(x=>x.type==='title').map(x=>({preset:x.preset,score:x.match.iou})).sort((a,b)=>b.score-a.score)
 const selections={mark:rankedMark[0],title:rankedTitle[0]}
 // Fresh controls and one selected candidate per family, fixed style across all phases.
 const liveControls=new Map()
 for(const mode of ['control','mark','title']){
  const records=[],boundary=[],glyph=[]
  for(const label of ['desktop','mobile']){
   const active=mode==='mark'||mode==='title'&&label==='mobile',isMark=mode==='mark'
   const {c,p}=await pageFor(label,active?(isMark?'mark-natural':'title-natural'):'control')
   if(active)await css(p,isMark?markCSS(selections.mark.preset):titleCSS(selections.title.preset))
   for(const f of baseline.pairs.filter(x=>x.name.startsWith(label))){
    await p.evaluate(q=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*q)),f.fraction);await p.waitForTimeout(180)
    const g=await rects(p),im=await snap(p,'evaluation-'+mode+'-'+f.name)
    if(mode==='control')liveControls.set(f.name,{g,im})
    const ctl=liveControls.get(f.name),allowed=active?(isMark?[ctl.g.mark,g.mark]:[ctl.g.title,g.ink]):[]
    const changed=diff(ctl.im,im,null,allowed),protectedKeys=['button','header','paragraph','hero','sections','canvas',...(isMark?['title']:['mark'])]
    boundary.push({frame:f.name,changed:changed.count,outside:changed.outside,geometryErrors:protectedKeys.filter(k=>!same(ctl.g[k],g[k])),frozenRGB:mode==='control'?diff(controls.get(f.name),im).count:null})
    if(isMark)glyph.push({frame:f.name,...match(stable[label],darkMask(im,markRects[label]))})
    for(const r of registry.regions.filter(x=>x.frame===f.name)){
     const before=byId.get(r.id),m=compareROI(crop(frames.get(f.name),r.rect),crop(im,r.rect));records.push({id:r.id,metrics:m,regressions:regression(before,m),parity:parity(m,r.kind,registry.thresholds),deltaSSIM:m.ssim-before.ssim,deltaMAE:m.mae-before.mae})
    }
   }await c.close()
  }
  if(records.length!==51||boundary.length!==12)throw Error('evaluation census')
  const summary={regressions:records.filter(x=>x.regressions.length).length,improved:records.filter(x=>!x.regressions.length&&(x.deltaSSIM>1e-9||x.deltaMAE< -1e-9)).length,boundaryFailures:boundary.filter(x=>x.outside||x.geometryErrors.length||x.frozenRGB).length,pixelProxyPass:records.filter(x=>x.parity.status==='PASS_PIXEL_PROXY_GEOMETRY_HOLD').length}
  reports.push({mode,summary,records,boundary,glyph,decision:summary.regressions||summary.boundaryFailures?'REJECT':mode==='control'?'PASS_CONTROL':'REVIEW_ONLY'})
 }
 const result={historic,foreground,oldMetrics,archivedCTA,titleRows,composition,spill,calibration,selections,reports,shots,summary:{screenshots:shots.length,regionalComparisons:reports.length*51,semanticComponentsAccepted:0}}
 const out=JSON.stringify(result,null,2)+'\n';await writeFile('recovery-output/v83/optical.json',out)
 console.log('V83_OPTICAL',JSON.stringify({sha256:sha(out),summary:result.summary,historic,foreground,oldMetrics,archivedCTA:archivedCTA.map(({label,count,bbox})=>({label,count,bbox})),titleRows,composition:composition.map(({label,id,right,buttonGeometrySame})=>({label,id,count:right.count,bbox:right.bbox,buttonGeometrySame})),spill:spill.map(({frame,count,outside,spill})=>({frame,count,outside,spill})),selections,reports:reports.map(r=>({mode:r.mode,summary:r.summary,decision:r.decision,regressions:r.records.filter(x=>x.regressions.length).map(x=>({id:x.id,metrics:x.regressions})),boundaryFailures:r.boundary.filter(x=>x.outside||x.geometryErrors.length||x.frozenRGB)}))}))
 if(reports[0].decision!=='PASS_CONTROL')process.exitCode=1
}finally{await browser.close()}
