import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const e=JSON.parse(readFileSync('docs/v84/component-evidence.json'))
test('semantic source register distinguishes sampled and inferred geometry',()=>{assert.equal(e.desktop.observedCardLefts.length,4);assert.equal(e.mobile.phase.classification,'LOCAL_INTERPOLATION_FROM_TWO_OBSERVED_STATES');assert.equal(e.mobile.inkSpill.xInclusive.reduce((n,[a,b])=>n+b-a+1,0),18)})
