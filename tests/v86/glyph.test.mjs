import test from 'node:test'
import assert from 'node:assert/strict'
import {joinInk,rankCandidates,joinPresets,copyPresets} from '../../scripts/v86/glyph.mjs'
test('light core excludes corner pixels and captures chromatic edge',()=>{const width=58,height=26,data=new Uint8Array(width*height*4).fill(0);data.fill(255,0,3);const i=(8*width+20)*4;data.fill(255,i,i+3);const j=(9*width+20)*4;data.set([20,110,210],j);const m=joinInk({width,height,data},[0,0,58,26]);assert.equal(m.count,1);assert.deepEqual(m.bbox,[20,8,21,9]);assert.equal(m.chromatic,1);assert.equal(m.maxSpread,190)})
test('strict failure count precedes MAE in selection',()=>{const p=[{id:'a'},{id:'b'}],r=[{id:'a',regressions:['recall'],metrics:{mae:0,changedPixelFraction:0}},{id:'b',regressions:[],metrics:{mae:.1,changedPixelFraction:.2}}];assert.equal(rankCandidates(p,r)[0].id,'b')})
test('calibration presets are fixed and unique',()=>{assert.equal(joinPresets.length,8);assert.equal(copyPresets.length,12);assert.equal(new Set([...joinPresets,...copyPresets].map(x=>x.id)).size,20)})
