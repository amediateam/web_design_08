import {chromium} from '@playwright/test'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {extractHTML,hash} from '../v3/graph.mjs'
import {inspectV6} from './static.mjs'
const output={status:'HOLD',samples:[],network:[],errors:[],static:null,policy:'One ordinary navigation; no retries; read-only GET; external analytics, forms, maps and challenge traffic blocked; stop on any observed HTTP 403/429.'}
const previous=JSON.parse(await readFile('src/recovery/v5/static-evidence.json','utf8'))
const browser=await chromium.launch({headless:true})
let stop=null,requests=0
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false})
 const page=await context.newPage()
 await context.route('**/*',async route=>{
  const r=route.request(),u=new URL(r.url())
  if(stop||requests>=160||r.method()!=='GET'||u.pathname.endsWith('.map')||/analytics|posthog|google-analytics|turnstile|challenge|cookie-consent/i.test(u.href)){await route.abort();return}
  if(u.origin!=='https://tara.com'&&!(u.hostname==='unpkg.com'&&/^\/three@0\.165\.0\//.test(u.pathname))&&!(u.hostname==='unpkg.com'&&/^\/gsap@/.test(u.pathname))){await route.abort();return}
  requests++;await route.continue()
 })
 page.on('response',r=>{
  const u=new URL(r.url());output.network.push({host:u.host,path:u.pathname,status:r.status(),type:r.request().resourceType()})
  if([403,429].includes(r.status()))stop='HTTP '+r.status()
 })
 page.on('pageerror',e=>{if(output.errors.length<30)output.errors.push(e.name+': '+e.message.slice(0,180))})
 let response
 try{response=await page.goto('https://tara.com/',{waitUntil:'domcontentloaded',timeout:30000})}catch(e){output.navigationError=e.message.slice(0,200)}
 if(response){output.homeStatus=response.status();if(response.status()===200&&!stop){
  const b=await response.body();output.html={bytes:b.length,sha256:hash(b)}
  if(output.html.sha256==='e8fac4f7814c5d3389610390b0d3a4691176776683aba78fdc5bccde672d100a'){
   const s=extractHTML(b.toString('utf8')).scripts[11]
   if(s&&hash(s.body)==='dcb96b5b456c56518040caeef2d214276137eb1b71dfca40a27744ce3e5b05f6')output.static=inspectV6(s.body,previous.positions)
  }
 }}
 if(!stop&&response?.status()===200){
  await page.waitForTimeout(1800)
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
   if(stop)break
   await page.setViewportSize(viewport)
   for(const fraction of [0,0.1,0.25,0.5,0.75,1]){
    if(stop)break
    await page.evaluate(f=>window.scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*f)),fraction)
    await page.waitForTimeout(350)
    if(stop)break
    const sample=await page.evaluate(()=>{
     const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}
     return {scrollY,innerWidth,innerHeight,scrollHeight:document.documentElement.scrollHeight,sections:[...document.querySelectorAll('#hero-story,#hold,#spend,#why,#how,#partners,#join')].map(el=>({id:el.id,...rect(el),position:getComputedStyle(el).position,opacity:getComputedStyle(el).opacity})),canvases:[...document.querySelectorAll('canvas')].map(el=>({id:el.id,...rect(el),width:el.width,height:el.height,visibility:getComputedStyle(el).visibility})),videos:[...document.querySelectorAll('video')].map(el=>({readyState:el.readyState,paused:el.paused,currentTime:el.currentTime,duration:Number.isFinite(el.duration)?el.duration:null})),animationCount:document.getAnimations().length}
    })
    output.samples.push({viewport,fraction,...sample})
   }
  }
  output.status=stop?'PARTIAL_BLOCKED':output.samples.length?'OBSERVED_RESTRICTED_BROWSER':'HOLD'
 }
 await context.close()
}catch(e){output.reason=e.message.slice(0,200)}
finally{await browser.close()}
output.stop=stop;output.requests=requests
await mkdir('recovery-output',{recursive:true})
const out=JSON.stringify(output,null,2)+'\n';await writeFile('recovery-output/v6.json',out)
console.log('V6_SUMMARY',JSON.stringify({status:output.status,stop,homeStatus:output.homeStatus,html:output.html,reason:output.reason,navigationError:output.navigationError,requests,network:output.network.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{}),samples:output.samples.length,errors:output.errors,positions:output.static?.positions,functions:output.static?.functions.map(f=>({name:f.name,line:f.line,calls:f.calls.length,guards:f.guards.length,writes:f.writes.length,loops:f.loops.length,nested:f.nested.length})),sha256:hash(out)}))
