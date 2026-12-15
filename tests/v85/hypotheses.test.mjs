import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const h=JSON.parse(readFileSync('docs/v85/hypotheses.json'))
test('four new hypotheses are evidence linked and independent',()=>{assert.equal(h.sourceArtifact,16875971732);assert.equal(h.variants.length,4);assert.equal(new Set(h.variants.map(v=>v.id)).size,4)})
