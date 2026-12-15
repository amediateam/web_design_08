import test from 'node:test'
import assert from 'node:assert/strict'
import {edgeBands,trials,experimentModes} from '../../scripts/v812/trials.mjs'
const im=a=>({width:a.length,height:1,data:new Uint8Array(a.flatMap(v=>[v,v,v,255]))})
test('edge census keeps missing and extra distinct',()=>{const a=im([248,248,0,248,248]),b=im([248,248,248,0,248]);assert.deepEqual(edgeBands(a,b),[{left:0,right:5,extraFG:1,missingFG:1,extraEdge:1,missingEdge:1}])})
test('only new scoped experiments inherit gradient geometry',()=>{assert.deepEqual(Object.keys(trials),experimentModes);assert.ok(Object.values(trials).every(s=>s.includes('skewY(10deg)')&&!s.includes('display:none')));assert.ok(!trials.edge812.includes('scaleX(.982)'))})
