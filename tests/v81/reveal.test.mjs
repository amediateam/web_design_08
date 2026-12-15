import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const raw=readFileSync('docs/v6/full-evidence.json'),ref=JSON.parse(raw),data=JSON.parse(readFileSync('src/recovery/v81/reveal-data.json'))
test('exact source digest and complete sampled coordinates',()=>{assert.equal(createHash('sha256').update(raw).digest('hex'),'3b63b7a864affe5bba5df49f671b1d247d8b3f6ebd889711ca2fe7ba85ee039b');assert.equal(data.samples.length,6);for(let i=0;i<6;i++){const s=ref.samples[i];assert.equal(data.samples[i].scroll,s.scrollY);for(let j=0;j<2;j++){const c=s.canvases[j+1];assert.deepEqual(data.samples[i].canvases[j],{x:c.x,documentY:c.y+s.scrollY,w:c.w,h:c.h})}}})
