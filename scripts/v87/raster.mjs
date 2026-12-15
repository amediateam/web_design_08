import {chromium,firefox,webkit} from '@playwright/test'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {decodePNG} from '../v7/png.mjs'
import {joinInk} from '../v86/glyph.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
await mkdir('recovery-output/v87',{recursive:true})
const rows=[]
for(const [name,engine] of [['chromium',chromium],['firefox',firefox],['webkit',webkit]]){
 const b=await engine.launch()
 try{for(const label of ['desktop','mobile']){
 const c=await b.newContext({viewport:label==='desktop'?{width:1440,height:900}:{width:390,height:844},deviceScaleFactor:1})
 await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
 const p=await c.newPage();await p.goto('http://127.0.0.1:4173/__recovery/visual?semantic=join');await p.locator('.v85-join-action').waitFor({state:'attached'});await p.evaluate(()=>scrollTo(0,1800));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250)
 const r=await p.locator('.v85-join-action').boundingBox(),path='recovery-output/v87/raster-'+name+'-'+label+'.png',buf=await p.screenshot({path})
 const ink=joinInk(decodePNG(buf),[Math.round(r.x),Math.round(r.y),58,26])
 rows.push({engine:name,version:b.version(),label,rect:r,ink,sha256:sha(buf),path});await c.close()
 }}finally{await b.close()}
}
await writeFile('recovery-output/v87/raster.json',JSON.stringify(rows,null,2)+'\n');console.log('V87_RASTER',JSON.stringify(rows))
