import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const code=ts.transpileModule(readFileSync('src/recovery/v88/integration.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const {integrationMode,integrationFlags}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
test('desktop mode isolates mobile and extrapolated profiles',()=>{assert.deepEqual(integrationFlags('desktop',true,false),{join:true,story:false,context:false});assert.deepEqual(integrationFlags('desktop',true,true),{join:false,story:false,context:false});for(const m of ['desktop','combined','context'])assert.deepEqual(integrationFlags(m,false,true),{join:false,story:false,context:false})})
test('combined mode preserves story independently of context',()=>{assert.deepEqual(integrationFlags('combined',true,true),{join:true,story:true,context:false});assert.deepEqual(integrationFlags('context',true,true),{join:true,story:true,context:true});assert.equal(integrationMode('?integration=unknown'),'control')})
