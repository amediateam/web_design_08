import test from 'node:test'
import assert from 'node:assert/strict'
import {metrics} from '../../scripts/v7/metrics.mjs'
test('identical pixels',()=>{const a=new Uint8Array(4*9).fill(100);const r=metrics(a,a,3,3);assert.equal(r.ssim,1);assert.equal(r.mae,0);assert.equal(r.changedPixelFraction,0)})
test('black vs white',()=>{const r=metrics([0,0,0,255],[255,255,255,255],1,1);assert.equal(r.mae,1);assert.equal(r.changedPixelFraction,1);assert.ok(r.ssim<0.001)})
test('reject mismatched arrays',()=>assert.throws(()=>metrics([0],[0],1,1)))
