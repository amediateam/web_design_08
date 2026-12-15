import test from 'node:test'
import assert from 'node:assert/strict'
import {mandatoryGates,diagnosticMask,inkRows} from '../../scripts/v810/gates.mjs'
const ids=Array.from({length:51},(_,i)=>'r'+i)
const fixture=()=>['control','desktop','chain'].map(mode=>({mode,decision:mode==='control'?'PASS_CONTROL':'PASS_ISOLATED_NONREGRESSION',records:ids.map(id=>({id,regressions:[]})),boundaries:['desktop','mobile'].flatMap(label=>Array.from({length:6},(_,i)=>({frame:label+'-'+i,outside:0,geometryErrors:[],frozenRGB:0,acceptedDesktopRGB:0,acceptedChainRGB:0}))),headerPreservation:Array.from({length:6},()=>({againstV85:[]})),chainCheck:{geometry:[24,377,342,342],regressions:[]}}))
test('mandatory desktop and chain accepted only with complete exact evidence',()=>assert.equal(mandatoryGates(fixture(),ids).pass,true))
test('chain RGB single pixel regression fails gate',()=>{const f=fixture();f[2].boundaries[9].acceptedChainRGB=1;assert.equal(mandatoryGates(f,ids).pass,false)})
test('desktop ROI regression fails gate',()=>{const f=fixture();f[1].records[0].regressions=['mae'];assert.equal(mandatoryGates(f,ids).pass,false)})
test('missing chain and missing frame or geometry evidence fails gate',()=>{const f=fixture();assert.equal(mandatoryGates(f.slice(0,2),ids).pass,false);f[2].boundaries.pop();assert.equal(mandatoryGates(f,ids).pass,false);const g=fixture();g[2].chainCheck.geometry[1]++;assert.equal(mandatoryGates(g,ids).pass,false)})
test('shared background is diagnostic only, identical inputs zero missing',()=>{const data=new Uint8Array(16).fill(248);data[0]=0;const a={width:2,height:2,data};assert.ok(diagnosticMask(a,a,null).rows.every(x=>x.missing===0));assert.equal(inkRows(a,0).length,0)})
