import {chromium} from '@playwright/test'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const v6=JSON.parse(await readFile('docs/v6/full-evidence.json','utf8')),v7=JSON.parse(await readFile('baseline/visual.json','utf8'))
const refs={desktop:v6.samples,mobile:v7.sessions.find(x=>x.label==='mobile').samples}
const fields=['x','y','w','h'],records=[],intermediate=[]
const browser=await chromium.launch()
async function open(width,height){
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1})
 await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
 const p=await c.newPage();await p.goto('http://127.0.0.1:4173/__recovery/visual');await p.locator('.v7-layout').waitFor();return {c,p}
}
const measure=p=>p.evaluate(()=>{
 const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}
 return {scrollY,scrollHeight:document.documentElement.scrollHeight,viewport:[innerWidth,innerHeight],scrollWidth:document.documentElement.scrollWidth,profile:document.querySelector('.v7-layout').dataset.profile,sections:[...document.querySelectorAll('.v7-layout section')].map(el=>({id:el.id,...rect(el)})),canvases:[...document.querySelectorAll('.v7-layout canvas')].map(el=>({...rect(el),width:el.width,height:el.height}))}
})
try{
 for(const [label,samples] of Object.entries(refs)){
  if(samples.length!==6)throw Error('missing original geometry')
  const [w,h]=label==='desktop'?[1440,900]:[390,844],{c,p}=await open(w,h)
  for(let i=0;i<samples.length;i++){
   const a=samples[i];await p.evaluate(y=>scrollTo(0,y),a.scrollY);await p.waitForTimeout(80);const b=await measure(p)
   const items=[]
   function row(id,x,y,keys,protectedRegion){
    const error=x&&y?Math.max(...keys.map(k=>Math.abs(x[k]-y[k]))):null
    items.push({id,reference:x??null,candidate:y??null,fields:keys,maxError:error,protected:protectedRegion,pass:error!==null&&error<=1})
   }
   // Only measured, static containers and canvas sizes are protected; changing motion remains HOLD.
   row('scroll',a,b,['scrollY','scrollHeight'],true)
   for(const id of ['hero-story','hold','spend','why','how','join'])row(id,a.sections.find(x=>x.id===id),b.sections.find(x=>x.id===id),fields,['hero-story','why','how','join'].includes(id))
   row('canvas-count',{count:a.canvases.length},{count:b.canvases.length},['count'],true)
   for(let j=0;j<a.canvases.length;j++){
    row('canvas-'+j+'-size',a.canvases[j],b.canvases[j],['w','h','width','height'],true)
    row('canvas-'+j+'-position',a.canvases[j],b.canvases[j],['x','y'],j===0||j===3||label==='mobile')
   }
   records.push({frame:label+'-'+i,items})
  }await c.close()
 }
 for(const [w,h] of [[320,640],[768,1024],[860,800],[861,800],[1024,768],[1280,720]]){
  const {c,p}=await open(w,h);const a=await measure(p)
  intermediate.push({viewport:[w,h],profile:a.profile,canvasCount:a.canvases.length,overflow:a.scrollWidth-w,pass:a.profile==='extrapolated'&&a.canvases.length===4&&a.scrollWidth<=w});await c.close()
 }
}finally{await browser.close()}
const flat=records.flatMap(x=>x.items),summary={frames:records.length,geometryChecks:flat.length,protectedChecks:flat.filter(x=>x.protected).length,protectedFailures:flat.filter(x=>x.protected&&!x.pass).length,unprotectedFailures:flat.filter(x=>!x.protected&&!x.pass).length,intermediateLocalChecks:intermediate.length,intermediateFailures:intermediate.filter(x=>!x.pass).length}
await mkdir('recovery-output/v8',{recursive:true});await writeFile('recovery-output/v8/geometry.json',JSON.stringify({summary,records,intermediate},null,2)+'\n')
console.log('V8_GEOMETRY',JSON.stringify({summary,failures:records.flatMap(r=>r.items.filter(x=>!x.pass).map(x=>({frame:r.frame,id:x.id,error:x.maxError,protected:x.protected}))),intermediate}))
if(summary.protectedFailures||summary.intermediateFailures)process.exitCode=1
