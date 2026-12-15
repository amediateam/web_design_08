import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const path='src/recovery/v4/fixtures.json'
const hash=b=>createHash('sha256').update(b).digest('hex')
const src='recovery-output/v4-oracle.json'
const expected='ea3118e0177e26a9d6de5e50fe117a4cfd6dd59d42acc11a94bcc1bed214f044'
if(existsSync(src)){
 const raw=readFileSync(src);if(hash(raw)!==expected)throw Error('oracle artifact digest mismatch')
 const d=JSON.parse(raw)
 if(d.request.sha256!=='e8fac4f7814c5d3389610390b0d3a4691176776683aba78fdc5bccde672d100a'||d.module.sha256!=='dcb96b5b456c56518040caeef2d214276137eb1b71dfca40a27744ce3e5b05f6')throw Error('source baseline mismatch')
 const byName=n=>d.vector.targets.find(t=>t.name===n)
 const rad=d.analysis.functions.find(f=>f.name==='rad').oracle.samples.map(s=>({input:s.input[0],output:s.output.result}))
 const spring=byName('spring').samples.map(s=>({input:s.input.args,position:s.output.args[0],velocity:s.output.args[1]}))
 const phone=byName('phonePush').samples.map(s=>({distance:s.input.args[0],camera:s.input.camera??null,output:[s.output.result.x,s.output.result.y,s.output.result.z]}))
 const timeline=d.analysis.timeline.flatMap((r,i)=>typeof r.position==='number'&&['to','fromTo'].includes(r.method)?r.options.filter(o=>typeof o.duration==='number'&&typeof o.ease==='string'&&/^power[1-4]\.(in|out|inOut)$/.test(o.ease)).map(o=>({id:i,owner:r.owner,line:r.line,start:r.position,duration:o.duration,ease:o.ease})):[])
 const scroll=d.analysis.timeline.filter(r=>r.method==='create'&&r.receiver==='ScrollTrigger').flatMap(r=>r.options.filter(o=>o.start==='top bottom'&&['center center','bottom top'].includes(o.end)).map(o=>({line:r.line,start:o.start,end:o.end})))
 if(rad.length!==81||spring.length!==243||phone.length!==76||timeline.length!==10||scroll.length!==2)throw Error('fixture census mismatch')
 const data={sourceRun:49491183388,sourceArtifact:16854858688,sourceDigest:expected,rad,spring,phone,timeline,scroll}
 const out=JSON.stringify(data)+'\n'
 mkdirSync('src/recovery/v4',{recursive:true})
 if(existsSync(path)&&readFileSync(path,'utf8')!==out)throw Error('existing frozen fixture mismatch')
 writeFileSync(path,out)
}
if(!existsSync(path))throw Error('frozen fixture file missing')
const s=readFileSync(path,'utf8'),d=JSON.parse(s)
if(d.sourceDigest!==expected||d.rad.length!==81||d.spring.length!==243||d.phone.length!==76||d.timeline.length!==10||d.scroll.length!==2)throw Error('invalid fixture set')
if(hash(s)!=='422dc2e224779e755da3280d7d068b026bf4f7ffbf78401465859a6ccff2d22a')throw Error('frozen fixture digest mismatch')
for(let i=0;i<s.length;i+=2000)console.log('FIXTURE_CHUNK '+i+' '+JSON.stringify(s.slice(i,i+2000)))
console.log('FIXTURE_SHA '+hash(s)+' '+s.length)
