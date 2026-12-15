import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('routes are explicit and lazy',()=>{const s=read('src/app/App.tsx');assert.match(s,/path="\/legal"/);assert.match(s,/lazy\(\(\) => import/);assert.match(s,/path="\*"/)})
test('waitlist cannot submit real data',()=>{const s=read('src/components/WaitlistNotice.tsx');assert.match(s,/disabled/);assert.doesNotMatch(s,/<input|<form|fetch\(/)})
test('preview noindex',()=>assert.match(read('index.html'),/noindex,nofollow/))
