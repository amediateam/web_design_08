import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const t=JSON.parse(readFileSync('docs/v82/targets.json')),r=JSON.parse(readFileSync('docs/v8/roi-registry.json'))
test('11 isolated targets retain original ROI IDs and distinct source experiments',()=>{assert.equal(t.targets.length,11);assert.equal(new Set(t.targets.map(x=>x.id)).size,11);assert.equal(t.targets.filter(x=>x.source==='header').length,10);assert.equal(t.targets.filter(x=>x.source==='hero').length,1);for(const x of t.targets)assert.ok(r.regions.some(y=>y.id===x.id))})
