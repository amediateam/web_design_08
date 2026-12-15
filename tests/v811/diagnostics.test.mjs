import test from 'node:test'
import assert from 'node:assert/strict'
import {splitRGB,experimentModes,trials} from '../../scripts/v811/trials.mjs'
const image=(rgb)=>({width:1,height:1,data:new Uint8Array([...rgb,255])})
test('RGB decomposition preserves notice and mismatch totals',()=>{const a=image([248,248,248]),b=image([0,0,0]);assert.equal(splitRGB(a,b,0).extraInk,1);assert.equal(splitRGB(a,b,827).noticeRowsChanged,1);assert.equal(splitRGB(a,b,827).total,1)})
test('three scoped experiments are independent of accepted modes',()=>{assert.equal(experimentModes.length,3);assert.deepEqual(Object.keys(trials),experimentModes);assert.ok(Object.values(trials).every(s=>s.includes('.v89-context')));assert.ok(!trials.shape811.includes('display:none'))})
