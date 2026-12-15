import test from 'node:test'
import assert from 'node:assert/strict'
import {crop,compareROI,parity,regression} from '../../scripts/v8/roi.mjs'
const t={ssim:.95,mae:.02,changed:.05,foregroundRecall:.95,foregroundPrecision:.95,edgeRecall:.95,edgePrecision:.95,bboxError:1}
function fixture(offset=0,empty=false){const width=128,height=128,data=new Uint8Array(width*height*4).fill(255);if(!empty)for(let y=40;y<56;y++)for(let x=40+offset;x<56+offset;x++){const i=(y*width+x)*4;data.fill(0,i,i+3)}return {width,height,data}}
test('identical foreground is pixel proxy only',()=>{const a=fixture(),m=compareROI(a,a);assert.equal(parity(m,'content',t).status,'PASS_PIXEL_PROXY_GEOMETRY_HOLD');assert.deepEqual(regression(m,m),[])})
test('blank foreground cannot pass even when global SSIM is high',()=>{const m=compareROI(fixture(),fixture(0,true));assert.ok(m.ssim>.95);assert.equal(m.fg.recall,0);assert.equal(parity(m,'content',t).status,'FAIL_VISUAL')})
test('shifted foreground fails geometry and exact pixels',()=>{const m=compareROI(fixture(),fixture(3));assert.equal(m.bboxError,3);assert.ok(parity(m,'content',t).failed.includes('bbox'))})
test('background-only is HOLD even if exact',()=>{const a=fixture(0,true);assert.equal(parity(compareROI(a,a),'background-only',t).status,'HOLD_NO_FOREGROUND')})
test('protected region regression rejected',()=>{const a=fixture();assert.ok(regression(compareROI(a,a),compareROI(a,fixture(0,true))).length>0)})
test('crop validates bounds and preserves exact pixels',()=>{const a=fixture();assert.throws(()=>crop(a,[0,0,129,1]));const b=crop(a,[40,40,16,16]);assert.equal(b.data[0],0);assert.equal(b.data.length,1024)})
