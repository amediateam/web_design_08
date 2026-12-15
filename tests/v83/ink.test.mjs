import test from 'node:test'
import assert from 'node:assert/strict'
import {darkMask,intersect,bounds,match,diff,rows} from '../../scripts/v83/ink.mjs'
const make=(coords)=>{const width=8,height=8,data=new Uint8Array(width*height*4).fill(255);for(const [x,y] of coords)data.fill(0,(y*width+x)*4,(y*width+x)*4+3);return {width,height,data}}
test('intersection separates transient ink',()=>{const a=darkMask(make([[1,2],[2,2],[7,7]]),[0,0,8,8]),b=darkMask(make([[1,2],[2,2],[0,0]]),[0,0,8,8]);const c=intersect([a,b]);assert.deepEqual(bounds(c),{count:2,bbox:[1,2,3,3]});assert.equal(match(c,a).recall,1);assert.equal(match(c,a).precision,2/3);assert.equal(rows(c).length,1)})
test('exact RGB outside boundary is counted',()=>{const a=make([]),b=make([[0,0],[7,7]]);const d=diff(a,b,null,[[0,0,1,1]]);assert.equal(d.count,2);assert.equal(d.outside,1);assert.deepEqual(d.spill,[[7,7]])})
test('empty masks remain unscored',()=>assert.equal(match(darkMask(make([]),[0,0,8,8]),darkMask(make([]),[0,0,8,8])).iou,null))
