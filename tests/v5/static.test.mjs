import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze} from '../../scripts/v5/static.mjs'
import {prepare} from '../../scripts/v5/vector-oracle.mjs'
test('timeline constants separated from vector setters',()=>{const r=analyze('const v=new THREE.Vector3(); const t=gsap.timeline();const a=0.4;const b=2*a; t.to(x,{duration:1},b+0.1);v.set(0,0,b);');assert.equal(r.positionRecords.length,2);assert.equal(r.positionRecords.find(x=>x.receiver==='timeline').value,0.9);assert.equal(r.positionRecords.find(x=>x.receiver==='three').status,'EXCLUDED_THREE')})
test('mutable positions stay HOLD',()=>{const r=analyze('const t=gsap.timeline();let a=2;t.to(x,{},a)');assert.equal(r.positionRecords[0].status,'HOLD_DYNAMIC')})
test('phone guards and writes inventoried',()=>{const r=analyze('let shownIdx=0;function showScreen(i){if(i===shownIdx)return;shownIdx=i;}');assert.equal(r.phoneRecords[0].guards.length,1);assert.equal(r.phoneRecords[0].writes.length,1)})
test('explicit cardPose fixture is supported, missing input rejected',()=>{const p=prepare('const cardPose={x:0,y:0,z:0}; function flipLift(d){if(!camera)return {x:0,y:0,z:0}; return {x:cardPose.x*d,y:cardPose.y*d,z:cardPose.z*d}}');assert.deepEqual(p.execute('flipLift',{camera:{position:[0,0,5]},cardPose:[1,2,3],args:[2]}).result,{x:2,y:4,z:6});assert.throws(()=>p.execute('flipLift',{camera:{position:[0,0,5]},args:[2]}))})
