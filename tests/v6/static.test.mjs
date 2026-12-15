import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectV6} from '../../scripts/v6/static.mjs'
test('assigned timeline receiver and constant resolved',()=>{const r=inspectV6('function build(){let tl;tl=gsap.timeline();const a=0.4;tl.to(x,{},a+0.2)}',[{line:1,owner:'build',method:'to',status:'HOLD_RECEIVER'}]);assert.equal(r.positions[0].receiver,'timeline');assert.ok(Math.abs(r.positions[0].value-0.6)<1e-12)})
test('ambiguous assignment remains unknown',()=>{const r=inspectV6('function build(){let tl=gsap.timeline();tl=other;tl.to(x,{},a)}',[{line:1,owner:'build',method:'to',status:'HOLD_RECEIVER'}]);assert.equal(r.positions[0].receiver,'unknown')})
test('arrow function recovered and nested callbacks counted',()=>{const r=inspectV6('const cardRoom=()=>{let x=1;return x};function playClip(){foo(()=>bar())}',[]);assert.deepEqual(r.functions.map(f=>f.name),['cardRoom','playClip']);assert.equal(r.functions[1].nested.length,1)})
