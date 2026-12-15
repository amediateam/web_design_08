import {chromium} from '@playwright/test'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {hash} from '../v3/graph.mjs'
import {metrics} from './metrics.mjs'
import {decodePNG} from './png.mjs'
import {inspectV7} from './receivers.mjs'
const dir='recovery-output/v7'
await mkdir(dir,{recursive:true})
const old=JSON.parse(await readFile('docs/v6/full-evidence.json','utf8'));const prev=JSON.parse(await readFile('src/recovery/v5/static-evidence.json','utf8'));
const out={policy:'Two independent contexts, one navigation per viewport; no retry; global stop on observed HTTP 403/429. No forms, analytics, source maps or challenge bypass. Restricted resource allowlist. Screenshots are viewport comparisons at matched scroll fractions, not aligned component ROI.',sessions:[],pairs:[],stop:null}
const browser=await chromium.launch()
let stop=null
const cssProps=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','borderRadius','paddingTop','paddingBottom','position','opacity','display','overflow']
async function capture(page){
 return page.evaluate(props=>{
  const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}
  const style=el=>Object.fromEntries(props.map(p=>[p,getComputedStyle(el)[p]]))
  const els=[...document.querySelectorAll('#hero-story,#hold,#spend,#why,#how,#partners,#join,header,footer,h1,h2')].slice(0,35)
  return {scrollY,scrollHeight:document.documentElement.scrollHeight,viewport:[innerWidth,innerHeight],sections:els.map(el=>({id:el.id,tag:el.tagName,...rect(el),style:style(el)})),canvases:[...document.querySelectorAll('canvas')].map(el=>({id:el.id,...rect(el),width:el.width,height:el.height,visibility:getComputedStyle(el).visibility})),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})),videos:[...document.querySelectorAll('video')].map(v=>({readyState:v.readyState,paused:v.paused,duration:Number.isFinite(v.duration)?v.duration:null})),breakpoints:[340,700,860,861,1024].map(n=>({n,match:matchMedia('(max-width:'+n+'px)').matches})),animationCount:document.getAnimations().length}
 },cssProps)
}
function pixels(a,b){const x=decodePNG(a),y=decodePNG(b);if(x.width!==y.width||x.height!==y.height)throw Error('dimension mismatch');return metrics(x.data,y.data,x.width,x.height)}
async function save(){out.stop=stop;await writeFile(dir+'/visual.json',JSON.stringify(out,null,2)+'\n')}
try{
 for(const [label,viewport] of [['mobile',{width:390,height:844}]]){
  if(stop)break
  const s={label,viewport,network:[],errors:[],samples:[],blocked:0};out.sessions.push(s)
  const context=await browser.newContext({viewport,deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false})
  const page=await context.newPage();let requests=0
  await context.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url())
   if(stop||requests>=160||r.method()!=='GET'||u.pathname.endsWith('.map')||/analytics|posthog|google-analytics|turnstile|challenge|cookie-consent/i.test(u.href)){s.blocked++;await route.abort();return}
   if(u.origin!=='https://tara.com'&&!(u.hostname==='unpkg.com'&&/^\/three@0\.165\.0\//.test(u.pathname))&&!(u.hostname==='unpkg.com'&&/^\/gsap@/.test(u.pathname))){s.blocked++;await route.abort();return}
   requests++;await route.continue()
  })
  page.on('response',r=>{const u=new URL(r.url());s.network.push({host:u.host,path:u.pathname,status:r.status(),type:r.request().resourceType()});if([403,429].includes(r.status()))stop='HTTP '+r.status()})
  page.on('pageerror',e=>{if(s.errors.length<20)s.errors.push(e.message.slice(0,180))})
  try{
   const r=await page.goto('https://tara.com/',{waitUntil:'domcontentloaded',timeout:30000});s.status=r?.status()
   if(r?.status()!==200||stop)throw Error('navigation not accepted')
   const b=await r.body();s.htmlSHA256=hash(b);if(s.htmlSHA256==='e8fac4f7814c5d3389610390b0d3a4691176776683aba78fdc5bccde672d100a'){const {extractHTML}=await import('../v3/graph.mjs');const script=extractHTML(b.toString('utf8')).scripts[11];if(script&&hash(script.body)==='dcb96b5b456c56518040caeef2d214276137eb1b71dfca40a27744ce3e5b05f6')out.receivers=inspectV7(script.body,prev.positions,old.static.positions)}
   if(s.htmlSHA256!=='e8fac4f7814c5d3389610390b0d3a4691176776683aba78fdc5bccde672d100a'){s.reason='HTML variant/drift; observations not baseline-matched'}
   await page.waitForTimeout(2000)
   for(const [i,f] of [0,0.1,0.25,0.5,0.75,1].entries()){
    if(stop)break
    await page.evaluate(f=>window.scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*f)),f)
    await page.waitForTimeout(600)
    if(stop)break
    const sample=await capture(page)
    const name=label+'-'+i
    const png=await page.screenshot({path:dir+'/'+name+'-original.png',timeout:10000})
    s.samples.push({name,fraction:f,...sample,screenshotSHA256:hash(png)});await save()
   }
  }catch(e){s.reason=e.message.slice(0,240)}
  s.requests=requests;await context.close()
  // Local screenshot capture in a separate context, never contacts original.
  const local=await browser.newContext({viewport,deviceScaleFactor:1,serviceWorkers:'block'})
  await local.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort())
  const lp=await local.newPage();await lp.goto('http://127.0.0.1:4173/');await lp.locator('#hero-story').waitFor()
  
  for(const sample of s.samples){
   await lp.evaluate(f=>window.scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*f)),sample.fraction);await lp.waitForTimeout(600)
   const localSample=await capture(lp),png=await lp.screenshot({path:dir+'/'+sample.name+'-local.png'})
   const original=await readFile(dir+'/'+sample.name+'-original.png')
   out.pairs.push({name:sample.name,fraction:sample.fraction,originalSHA256:hash(original),localSHA256:hash(png),local:localSample,...pixels(original,png)})
  }
  await local.close();await save()
 }
 const viewport={width:1440,height:900},local=await browser.newContext({viewport,deviceScaleFactor:1});await local.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort());const lp=await local.newPage();await lp.goto('http://127.0.0.1:4173/');await lp.locator('#hero-story').waitFor();for(const [i,f] of [0,0.1,0.25,0.5,0.75,1].entries()){const name='desktop-'+i;const original=await readFile('first/recovery-output/v7/'+name+'-original.png');await lp.evaluate(f=>window.scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*f)),f);await lp.waitForTimeout(600);const localSample=await capture(lp),png=await lp.screenshot({path:dir+'/'+name+'-local.png'});await writeFile(dir+'/'+name+'-original.png',original);out.pairs.push({name,fraction:f,originalSHA256:hash(original),localSHA256:hash(png),local:localSample,...pixels(original,png)});await save()}await local.close()
}finally{await browser.close()}
out.stop=stop
const data=JSON.stringify(out,null,2)+'\n';await writeFile(dir+'/visual.json',data)
console.log('V7_SUMMARY',JSON.stringify({sha256:hash(data),stop,receivers:out.receivers,sessions:out.sessions.map(s=>({label:s.label,status:s.status,htmlSHA256:s.htmlSHA256,requests:s.requests,blocked:s.blocked,reason:s.reason,errors:s.errors,samples:s.samples.map(x=>({name:x.name,scrollY:x.scrollY,scrollHeight:x.scrollHeight,hero:x.sections.find(e=>e.id==='hero-story'),sections:x.fraction===0?x.sections:undefined,canvases:x.canvases,fonts:x.fraction===0?x.fonts:undefined,breakpoints:x.breakpoints})),network:s.network.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{})})),pairs:out.pairs.map(({local,...p})=>p)}))
