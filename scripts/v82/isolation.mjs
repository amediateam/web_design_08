import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
import {decodePNG} from '../v7/png.mjs'
import {crop,compareROI,parity,regression} from '../v8/roi.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex'),read=async p=>JSON.parse(await readFile(p,'utf8'))
const raw=await readFile('closing/v81/experiments.json'),targets=await read('docs/v82/targets.json'),registry=await read('docs/v8/roi-registry.json')
if(sha(raw)!==targets.sourceExperimentsSHA256)throw Error('closing report hash')
const closing=JSON.parse(raw),frozenRaw=await readFile('frozen-v8/v8/regions.json')
if(sha(frozenRaw)!=='193d1d93e3def4ec03fd8e3eb433b6ed1e369ea006b9ef8484968207522edde2')throw Error('frozen hash')
const frozen=JSON.parse(frozenRaw),byId=new Map(frozen.records.map(r=>[r.id,r.v8]))
const sourceTargets=closing.reports.filter(r=>['header','hero'].includes(r.summary.mode)).flatMap(r=>r.records.filter(a=>!a.regressions.length&&(a.deltaSSIM>1e-9||a.deltaMAE< -1e-9)).map(a=>({id:a.id,source:r.summary.mode})))
if(JSON.stringify(sourceTargets)!==JSON.stringify(targets.targets))throw Error('target registry mismatch')
const baselineRaw=await readFile('baseline/visual.json');if(sha(baselineRaw)!=='3390f6ddf493cf4364ec42ff5f37fdaf3314ce700880e775cd8e4a5ef59e54d8')throw Error('original manifest digest')
const baseline=JSON.parse(baselineRaw),frames=new Map(),prior=new Map(),expected=new Map(frozen.images.map(x=>[x.path,x.sha256]))
for(const p of baseline.pairs){
 const a=await readFile('baseline/'+p.name+'-original.png'),b=await readFile('frozen-v8/candidate/'+p.name+'-candidate.png')
 if(sha(a)!==p.originalSHA256||sha(b)!==expected.get('recovery-output/candidate/'+p.name+'-candidate.png'))throw Error('frozen image mismatch')
 frames.set(p.name,decodePNG(a));prior.set(p.name,decodePNG(b))
}
const modes=['control','mark-natural','mark-wide','title-natural','title-wide'],reports=[],controls=new Map(),browser=await chromium.launch()
await mkdir('recovery-output/v82',{recursive:true})
const rects=page=>page.evaluate(()=>{
 const r=s=>{const e=document.querySelector(s);if(!e)throw Error(s);const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}
 return {mark:r('.v7-header a'),button:r('.v7-header button'),header:r('.v7-header'),title:r('.v7-copy h1'),ink:document.querySelector('.v82-title-ink')?r('.v82-title-ink'):r('.v7-copy h1'),paragraph:r('.v7-copy p'),hero:r('#hero-story'),sections:['hold','spend','why','how','join'].map(id=>r('#'+id)),canvas:[...document.querySelectorAll('.v7-layout canvas')].map(e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,e.width,e.height]})}
})
const equal=(a,b)=>Array.isArray(a)?Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>equal(x,b[i])):typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=0.015625
function difference(a,b,boxes){
 if(a.width!==b.width||a.height!==b.height)throw Error('frame size')
 let changed=0,outside=0
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){const i=(y*a.width+x)*4;if(a.data[i]===b.data[i]&&a.data[i+1]===b.data[i+1]&&a.data[i+2]===b.data[i+2])continue;changed++;if(!boxes.some(([l,t,w,h])=>x>=Math.floor(l)-2&&x<Math.ceil(l+w)+2&&y>=Math.floor(t)-2&&y<Math.ceil(t+h)+2))outside++}
 return {changed,outside}
}
try{
 for(const mode of modes){
 const records=[],screens=[],isolation=[]
 for(const [label,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  const c=await browser.newContext({viewport,deviceScaleFactor:1});await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:4173/__recovery/visual?isolation='+mode);await p.locator('.v7-layout').waitFor()
  for(const f of baseline.pairs.filter(x=>x.name.startsWith(label))){
   await p.evaluate(x=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*x)),f.fraction);await p.waitForTimeout(180)
   const geometry=await rects(p),path='recovery-output/v82/'+mode+'-'+f.name+'.png',png=await p.screenshot({path}),im=decodePNG(png)
   screens.push({frame:f.name,path,sha256:sha(png)})
   if(mode==='control')controls.set(f.name,{im,geometry})
   const control=controls.get(f.name),isMark=mode.startsWith('mark-'),isTitle=mode.startsWith('title-')&&label==='mobile'
   const boxes=isMark?[control.geometry.mark,geometry.mark]:isTitle?[control.geometry.title,geometry.ink]:[]
   const dif=difference(control.im,im,boxes),protectedFields=['button','header','paragraph','hero','sections','canvas',...(isTitle?[]:['title']),...(isMark?[]:['mark'])]
   const geometryErrors=protectedFields.filter(k=>!equal(control.geometry[k],geometry[k]))
   const frozenDiff=mode==='control'?difference(prior.get(f.name),im,[]):null
   isolation.push({frame:f.name,...dif,geometryErrors,frozenDiff})
   for(const r of registry.regions.filter(x=>x.frame===f.name)){
    const old=byId.get(r.id),m=compareROI(crop(frames.get(f.name),r.rect),crop(im,r.rect))
    records.push({id:r.id,metrics:m,regressions:regression(old,m),parity:parity(m,r.kind,registry.thresholds),deltaSSIM:m.ssim-old.ssim,deltaMAE:m.mae-old.mae})
   }
  }await c.close();if(errors.length)throw Error(errors.join(';'))
 }
 if(records.length!==51||screens.length!==12)throw Error('incomplete experiment')
 const bad=records.filter(r=>r.regressions.length),good=records.filter(r=>!r.regressions.length&&(r.deltaSSIM>1e-9||r.deltaMAE< -1e-9)),targetGood=good.filter(r=>targets.targets.some(t=>t.id===r.id))
 const boundaryFailures=isolation.filter(r=>r.outside||r.geometryErrors.length||r.frozenDiff?.changed)
 reports.push({mode,records,screens,isolation,summary:{regressions:bad.length,improved:good.length,targetImproved:targetGood.length,boundaryFailures:boundaryFailures.length,pixelProxyPass:records.filter(r=>r.parity.status==='PASS_PIXEL_PROXY_GEOMETRY_HOLD').length},decision:bad.length||boundaryFailures.length?'REJECT':mode==='control'?'PASS_CONTROL':targetGood.length?'PASS_ISOLATED_NONREGRESSION_REVIEW':'HOLD_NO_GAIN',improvedTargets:targetGood.map(r=>r.id),regressed:bad.map(r=>({id:r.id,metrics:r.regressions})),boundaryFailures})
 }
}finally{await browser.close()}
const result={sourceTargets,summary:{screenshots:reports.length*12,comparisons:reports.length*51,semanticComponentsAccepted:0},reports},out=JSON.stringify(result,null,2)+'\n'
await writeFile('recovery-output/v82/isolation.json',out)
console.log('V82_ISOLATION',JSON.stringify({sha256:sha(out),summary:result.summary,sourceTargets,reports:reports.map(({mode,summary,decision,improvedTargets,regressed,boundaryFailures})=>({mode,summary,decision,improvedTargets,regressed,boundaryFailures}))}))
if(reports[0].decision!=='PASS_CONTROL')process.exitCode=1
