import test from 'node:test'
import assert from 'node:assert/strict'
import ts from 'typescript'
import {compile,execute,inspect} from '../../scripts/v4/oracle.mjs'
const fn=s=>{const sf=ts.createSourceFile('f.js',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);return compile(sf.statements[0],sf)}
test('safe scalar arithmetic',()=>assert.equal(execute(fn('function f(x){return x*Math.PI/180}'),[90]).result,Math.PI/2))
test('numeric state mutation',()=>assert.deepEqual(JSON.parse(JSON.stringify(execute(fn('function f(s,t,k,d){s.v+=(t-s.x)*k;s.v*=d;s.x+=s.v;return s.x}'),[{x:0,v:0},2,0.5,0.8]))),{result:0.8,args:[{x:0.8,v:0.8},2,0.5,0.8]}))
test('reject ambient globals and arbitrary calls',()=>{assert.throws(()=>fn('function f(x){return window.x}'));assert.throws(()=>fn('function f(x){return fetch(x)}'));assert.throws(()=>fn('function f(x){return x.constructor}'));assert.throws(()=>fn('function f(x){while(x) x--}'))})
test('reject nonfinite and unsafe object inputs',()=>{const c=fn('function f(x){return 1/x}');assert.throws(()=>execute(c,[0]));assert.throws(()=>execute(c,[{x:"bad"}]))})
test('if and conditional numeric branch',()=>{const c=fn('function f(x){if(x<0)return -x;return x>2?2:x}');assert.equal(execute(c,[-3]).result,3);assert.equal(execute(c,[5]).result,2)})
test('extract timeline positions without execution',()=>{const r=inspect('function buildScrollStory(){tl.to(obj,{duration:1,ease:"power2.out"},"<");tl.fromTo(obj,{x:0},{x:1},0.5); }');assert.equal(r.timeline[0].position,'<');assert.equal(r.timeline[1].position,0.5)})
