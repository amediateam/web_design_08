import test from 'node:test'
import assert from 'node:assert/strict'
import {protectedIds,presets,selectPreset,checkPreserved} from '../../scripts/v813/trials.mjs'
test('49 protected ROI; only two failed copy ROI are targetable',()=>{assert.equal(protectedIds.length,49);assert.equal(new Set(protectedIds).size,49);assert.ok(!protectedIds.includes('mobile-1-intro-copy')&&!protectedIds.includes('mobile-4-benefits-copy'));assert.equal(checkPreserved([],[]).pass,false)})
test('selection prioritizes preserved ROI above target exact RGB',()=>{const ps=[{id:'a'},{id:'b'}],rows=[{id:'a',preserved:[{regressions:['edge']}],regressions:[],metrics:{changed:0,changedPixelFraction:0,mae:0}},{id:'b',preserved:[],regressions:['changed'],metrics:{changedPixelFraction:.2,mae:.1}}];assert.equal(selectPreset(ps,rows).id,'b')})
test('six fixed independent presets per copy; no content deletion',()=>{assert.equal(presets.benefits.length,6);assert.equal(presets.intro.length,6);assert.ok([...presets.benefits,...presets.intro].every(p=>!p.css.includes('display:none')&&!p.css.includes('visibility:hidden')))})
