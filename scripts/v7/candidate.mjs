import {chromium} from '@playwright/test'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {hash} from '../v3/graph.mjs'
import {decodePNG} from './png.mjs'
import {metrics} from './metrics.mjs'
const raw=await readFile('baseline/visual.json');if(hash(raw)!=='3390f6ddf493cf4364ec42ff5f37fdaf3314ce700880e775cd8e4a5ef59e54d8')throw Error('baseline digest mismatch')
const data=JSON.parse(raw),pairs=[];await mkdir('recovery-output/candidate',{recursive:true})
const browser=await chromium.launch()
try{
 for(const [label,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  const c=await browser.newContext({viewport,deviceScaleFactor:1});await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
  const p=await c.newPage();await p.goto('http://127.0.0.1:4173/__recovery/visual');await p.locator('.v7-layout').waitFor()
  for(const b of data.pairs.filter(x=>x.name.startsWith(label))){
   const original=await readFile('baseline/'+b.name+'-original.png');if(hash(original)!==b.originalSHA256)throw Error('original screenshot digest mismatch')
   await p.evaluate(f=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*f)),b.fraction);await p.waitForTimeout(600)
   const png=await p.screenshot({path:'recovery-output/candidate/'+b.name+'-candidate.png'})
   const x=decodePNG(original),y=decodePNG(png),m=metrics(x.data,y.data,x.width,x.height)
   pairs.push({name:b.name,originalSHA256:b.originalSHA256,candidateSHA256:hash(png),baseline:{ssim:b.ssim,mae:b.mae,changedPixelFraction:b.changedPixelFraction},candidate:m,deltaSSIM:m.ssim-b.ssim,deltaMAE:m.mae-b.mae,nonRegression:m.ssim>=b.ssim&&m.mae<=b.mae})
  }await c.close()
 }
}finally{await browser.close()}
const out={pairs,pass:pairs.length===12&&pairs.every(p=>p.nonRegression),note:'Exploratory geometry-only candidate; background similarity can inflate SSIM. No production promotion, no asset or motion parity claim.'}
await writeFile('recovery-output/candidate/metrics.json',JSON.stringify(out,null,2)+'\n');console.log('V7_CANDIDATE',JSON.stringify(out))

if(!out.pass)process.exitCode=1
