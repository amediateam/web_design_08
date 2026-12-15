import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
import {decodePNG} from '../v7/png.mjs'
import {crop,compareROI,parity,regression} from '../v8/roi.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
const raw=await readFile('frozen-v8/v8/regions.json')
if(hash(raw)!=='193d1d93e3def4ec03fd8e3eb433b6ed1e369ea006b9ef8484968207522edde2')throw Error('V8 evidence digest')
const frozen=JSON.parse(raw),registry=JSON.parse(await readFile('docs/v8/roi-registry.json')),baseline=JSON.parse(await readFile('baseline/visual.json'))
if(frozen.records.length!==51||registry.regions.length!==51||baseline.pairs.length!==12)throw Error('census')
const expected=new Map(frozen.images.map(x=>[x.path,x.sha256]))
const byId=new Map(frozen.records.map(x=>[x.id,x]))
const frames=new Map()
for(const p of baseline.pairs){
 const a=await readFile('baseline/'+p.name+'-original.png'),b=await readFile('frozen-v8/candidate/'+p.name+'-candidate.png')
 if(hash(a)!==p.originalSHA256||hash(b)!==expected.get('recovery-output/candidate/'+p.name+'-candidate.png'))throw Error('PNG evidence mismatch '+p.name)
 const x=decodePNG(a),y=decodePNG(b)
 // Recompute frozen measurements instead of trusting only historic summary.
 for(const r of registry.regions.filter(r=>r.frame===p.name)){
  const m=compareROI(crop(x,r.rect),crop(y,r.rect)),prior=byId.get(r.id)
  if(!prior||regression(prior.v8,m).length||regression(m,prior.v8).length)throw Error('frozen metric mismatch '+r.id)
 }
 frames.set(p.name,x)
}
const modes=['control','header','hero','devices','accounts'],reports=[],browser=await chromium.launch()
await mkdir('recovery-output/v81',{recursive:true})
try{
 for(const mode of modes){
  const records=[],screens=[]
  for(const [label,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
   const c=await browser.newContext({viewport,deviceScaleFactor:1});await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
   const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
   await page.goto('http://127.0.0.1:4173/__recovery/visual?experiment='+mode);await page.locator('.v7-layout').waitFor()
   for(const p of baseline.pairs.filter(x=>x.name.startsWith(label))){
    await page.evaluate(f=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*f)),p.fraction);await page.waitForTimeout(180)
    const path='recovery-output/v81/'+mode+'-'+p.name+'.png',png=await page.screenshot({path}),im=decodePNG(png)
    screens.push({frame:p.name,path,sha256:hash(png)})
    for(const r of registry.regions.filter(r=>r.frame===p.name)){
     const before=byId.get(r.id).v8,m=compareROI(crop(frames.get(p.name),r.rect),crop(im,r.rect))
     records.push({id:r.id,frame:r.frame,component:r.component,metrics:m,regressions:regression(before,m),parity:parity(m,r.kind,registry.thresholds),deltaSSIM:m.ssim-before.ssim,deltaMAE:m.mae-before.mae})
    }
   }await c.close();if(errors.length)throw Error(errors.join(';'))
  }
  if(records.length!==51||screens.length!==12)throw Error('incomplete experiment '+mode)
  const summary={mode,regions:records.length,regressions:records.filter(r=>r.regressions.length).length,ssimImproved:records.filter(r=>r.deltaSSIM>1e-9).length,maeImproved:records.filter(r=>r.deltaMAE< -1e-9).length,pixelProxyPass:records.filter(r=>r.parity.status==='PASS_PIXEL_PROXY_GEOMETRY_HOLD').length,failedParity:records.filter(r=>r.parity.status==='FAIL_VISUAL').length,hold:records.filter(r=>r.parity.status==='HOLD_NO_FOREGROUND').length}
  reports.push({summary,records,screens,decision:mode==='control'?(summary.regressions?'REJECT_CONTROL':'PASS_REGRESSION'):summary.regressions?'REJECT_REGRESSION':'HOLD_NO_SEMANTIC_GEOMETRY'})
 }
}finally{await browser.close()}
const result={frozenV8Hash:hash(raw),reports,summary:{historicalVerified:24,regionalComparisons:reports.length*51,newScreens:reports.length*12,semanticComponentsAccepted:0}}
const json=JSON.stringify(result,null,2)+'\n';await writeFile('recovery-output/v81/experiments.json',json)
console.log('V81_EXPERIMENTS',JSON.stringify({summary:result.summary,sha256:hash(json),modes:reports.map(r=>({summary:r.summary,decision:r.decision,regressed:r.records.filter(x=>x.regressions.length).map(x=>x.id)}))}))
if(reports[0].summary.regressions)process.exitCode=1
