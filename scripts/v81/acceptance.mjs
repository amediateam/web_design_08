import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {regression} from '../v8/roi.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=async p=>JSON.parse(await readFile(p,'utf8'))
const decisions=await read('docs/v81/experiment-decisions.json'),registry=await read('docs/v8/roi-registry.json')
const exp=await read('recovery-output/v81/experiments.json'),geo=await read('recovery-output/v8/geometry.json')
const frozenBytes=await readFile('frozen-v8/v8/regions.json')
if(sha(frozenBytes)!=='193d1d93e3def4ec03fd8e3eb433b6ed1e369ea006b9ef8484968207522edde2')throw Error('frozen V8 digest')
const frozen=JSON.parse(frozenBytes),byId=new Map(frozen.records.map(x=>[x.id,x.v8]))
if(decisions.acceptedMode!=='control'||decisions.semanticComponentsAccepted!==0||decisions.fullVisualAcceptance!=='NOT_ACCEPTED')throw Error('unexpected promotion')
if(exp.reports.length!==5||new Set(exp.reports.map(x=>x.summary.mode)).size!==5)throw Error('mode census')
const allowed=new Set(['control',...decisions.rejectedModes]),seen=new Set();let screenshots=0,comparisons=0
for(const r of exp.reports){
 const mode=r.summary.mode;if(!allowed.has(mode))throw Error('unregistered mode')
 if(r.records.length!==registry.regions.length||r.screens.length!==12||new Set(r.records.map(x=>x.id)).size!==51||new Set(r.screens.map(x=>x.frame)).size!==12)throw Error('incomplete evidence')
 for(const s of r.screens){if(seen.has(s.path)||!s.path.startsWith('recovery-output/v81/'+mode+'-'))throw Error('screen path');seen.add(s.path);if(sha(await readFile(s.path))!==s.sha256)throw Error('screenshot hash');screenshots++}
 let regressions=0
 for(const row of r.records){const old=byId.get(row.id);if(!old)throw Error('unregistered ROI');const bad=regression(old,row.metrics);if(JSON.stringify(bad)!==JSON.stringify(row.regressions))throw Error('regression report mismatch');if(bad.length)regressions++;comparisons++}
 if(regressions!==r.summary.regressions)throw Error('summary mismatch')
 if(mode==='control'&&(regressions||r.decision!=='PASS_REGRESSION'))throw Error('control regressed')
 if(mode!=='control'&&(!regressions||r.decision!=='REJECT_REGRESSION'))throw Error('experiment decision changed: review required, no automatic promotion')
}
const items=geo.records.flatMap(r=>r.items)
const reveal=geo.records.filter(r=>r.frame.startsWith('desktop')).flatMap(r=>r.items.filter(x=>['canvas-1-position','canvas-2-position'].includes(x.id)))
if(items.length!==192||items.some(x=>!x.pass||!Number.isFinite(x.maxError)||x.maxError>1)||items.filter(x=>x.protected).length!==168||reveal.length!==12||reveal.some(x=>!x.protected)||geo.intermediate.length!==6||geo.intermediate.some(x=>!x.pass))throw Error('geometry gate')
console.log('V81_FINAL_GATE',JSON.stringify({screenshots,comparisons,reveal:reveal.length,revealMax:Math.max(...reveal.map(x=>x.maxError)),geometry:items.length,geometryMax:Math.max(...items.map(x=>x.maxError)),protected:168,intermediate:6,acceptedMode:'control',rejectedModes:decisions.rejectedModes,semanticComponentsAccepted:0}))
