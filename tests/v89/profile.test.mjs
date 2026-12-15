import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const code=ts.transpileModule(readFileSync('src/recovery/v89/profile.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const {isolationV89,profileV89}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
test('chain isolation leaves header and story frozen on mobile and preserves accepted desktop',()=>{assert.deepEqual(profileV89('chain',true,true),{integration:'desktop',chain:true,context:false,copy:false});assert.deepEqual(profileV89('chain',true,false),{integration:'desktop',chain:false,context:false,copy:false})})
test('all experiments opt in at exact measured viewports only',()=>{for(const mode of ['chain','context89','copy89'])assert.deepEqual(profileV89(mode,false,true),{integration:null,chain:false,context:false,copy:false});assert.equal(isolationV89('?mobileIsolation=unknown'),'control')})
