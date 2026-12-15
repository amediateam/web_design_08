import ts from 'typescript'
import {Vector3,PerspectiveCamera} from 'three'
const K=ts.SyntaxKind
const isId=n=>n&&ts.isIdentifier(n)
const id=n=>isId(n)?n.text:null
const fail=s=>{throw Error(s)}
const scalar=v=>typeof v==='number'&&Number.isFinite(v)
const vfields=new Set(['x','y','z'])
const configKeys=new Set(['omega','zeta'])
const mops=new Set(['max','min','abs','sqrt','sin','cos','tan','pow','exp'])
const methods=new Set(['copy','sub','add','addScaledVector','multiplyScalar','set','project','unproject','getWorldDirection'])
function numeric(n){if(ts.isNumericLiteral(n))return Number(n.text);if(ts.isPrefixUnaryExpression(n)&&[K.MinusToken,K.PlusToken].includes(n.operator)&&ts.isNumericLiteral(n.operand))return Number(n.operand.text)*(n.operator===K.MinusToken?-1:1);return undefined}
function operation(op,a,b){switch(op){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return a/b;case '<':return a<b;case '>':return a>b;case '<=':return a<=b;case '>=':return a>=b;case '===':return a===b;case '!==':return a!==b;default:fail('operator '+op)}}
function safe(v){if(v instanceof Vector3)return [v.x,v.y,v.z];if(v===null||v===undefined)return null;if(scalar(v)||typeof v==='boolean')return v;if(v&&typeof v==='object'&&Object.getPrototypeOf(v)===null)return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,safe(x)]));fail('unsupported result')}
const targets=['spring','phonePush','flipLift']
export function prepare(source){
 const sf=ts.createSourceFile('/module.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
 const opts={allowJs:true,noLib:true,noResolve:true,target:ts.ScriptTarget.Latest}
 const host=ts.createCompilerHost(opts);host.getSourceFile=f=>f==='/module.js'?sf:undefined;host.fileExists=f=>f==='/module.js';host.readFile=f=>f==='/module.js'?source:undefined
 const checker=ts.createProgram(['/module.js'],opts,host).getTypeChecker(),fns=new Map()
 const staticConfigs=new Map(),scratchNames=new Set()
 function register(n){
  if(ts.isFunctionDeclaration(n)&&n.name&&targets.includes(n.name.text)){if(fns.has(n.name.text))fail('duplicate target '+n.name.text);fns.set(n.name.text,n)}
  if(ts.isVariableDeclaration(n)&&isId(n.name)&&n.initializer){
   const k=n.name.text,v=n.initializer
   if(ts.isNewExpression(v)&&ts.isPropertyAccessExpression(v.expression)&&id(v.expression.expression)==='THREE'&&v.expression.name.text==='Vector3'&&(v.arguments?.length??0)===0)scratchNames.add(k)
   if(ts.isObjectLiteralExpression(v)){const values=Object.create(null);for(const p of v.properties)if(ts.isPropertyAssignment(p)&&isId(p.name)&&configKeys.has(p.name.text)){const a=numeric(p.initializer);if(scalar(a))values[p.name.text]=a}if(Object.keys(values).length)staticConfigs.set(k,values)}
  }
  ts.forEachChild(n,register)
 }
 register(sf)
 const bound=n=>checker.getSymbolAtLocation(n)?.valueDeclaration
 function config(n){if(!n||!ts.isObjectLiteralExpression(n))return null;const values=Object.create(null);for(const p of n.properties)if(ts.isPropertyAssignment(p)&&isId(p.name)&&configKeys.has(p.name.text)){const a=numeric(p.initializer);if(scalar(a))values[p.name.text]=a}return Object.keys(values).length?values:null}
 function scratch(n){return n&&ts.isNewExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&id(n.expression.expression)==='THREE'&&n.expression.name.text==='Vector3'&&(n.arguments?.length??0)===0}

 function execute(name,fixture){
  const fn=fns.get(name);if(!fn?.body)fail('missing target '+name)
  const env=new Map(),captures=new Set(),trace=[]
  const camera=fixture.camera===null?null:new PerspectiveCamera(35,fixture.camera?.aspect??1,0.1,100)
  if(camera){camera.position.fromArray(fixture.camera?.position??[0,0,5]);camera.lookAt(new Vector3(...(fixture.camera?.lookAt??[0,0,0])));camera.updateMatrixWorld(true)}
  const args=fixture.args.map(a=>Array.isArray(a)?new Vector3(...a):a)
  fn.parameters.forEach((p,i)=>{if(!isId(p.name))fail('parameter pattern');env.set(p.name.text,args[i])})
  if(fn.parameters.length!==args.length)fail('arity')
  let budget=0
  const tick=()=>{if(++budget>3000)fail('operation budget')}
  function read(node){
   const k=node.text
   if(env.has(k))return env.get(k)
   if(k==='camera'){captures.add(k);return camera}
   if(k==='cardPose'&&name==='flipLift'&&Array.isArray(fixture.cardPose)&&fixture.cardPose.length===3&&fixture.cardPose.every(scalar)){const d=bound(node);if(!d||!ts.isVariableDeclaration(d))fail('unresolved cardPose binding');captures.add(k);return new Vector3(...fixture.cardPose)}
   const d=bound(node),n=d&&ts.isVariableDeclaration(d)?d.initializer:undefined
   if(scratch(n)){const v=new Vector3();env.set(k,v);captures.add(k);return v}
   const cfg=config(n);if(cfg){captures.add(k);return cfg}
   if(n){const v=numeric(n);if(scalar(v)){captures.add(k);return v}}
   fail('unsupported external binding '+k)
  }
  function ev(n){tick()
   if(!n)fail('missing expression')
   if(ts.isParenthesizedExpression(n))return ev(n.expression)
   if(ts.isNumericLiteral(n))return Number(n.text)
   if(n.kind===K.TrueKeyword||n.kind===K.FalseKeyword)return n.kind===K.TrueKeyword
   if(isId(n))return read(n)
   if(ts.isPrefixUnaryExpression(n)){const a=ev(n.operand);if(n.operator===K.ExclamationToken)return !a;if(n.operator===K.MinusToken)return -a;if(n.operator===K.PlusToken)return +a;fail('unary')}
   if(ts.isConditionalExpression(n))return ev(n.condition)?ev(n.whenTrue):ev(n.whenFalse)
   if(ts.isBinaryExpression(n)){
    const op=n.operatorToken.getText(sf),a=ev(n.left)
    if(op==='&&')return a&&ev(n.right)
    if(op==='||')return a||ev(n.right)
    return operation(op,a,ev(n.right))
   }
   if(ts.isPropertyAccessExpression(n)){
    const a=ev(n.expression),k=n.name.text
    if(a instanceof Vector3&&vfields.has(k))return a[k]
    if(a&&Object.getPrototypeOf(a)===null&&configKeys.has(k)&&Object.hasOwn(a,k))return a[k]
    fail('unsupported field '+k)
   }
   if(ts.isObjectLiteralExpression(n)){const o=Object.create(null);for(const p of n.properties){if(!ts.isPropertyAssignment(p)||!isId(p.name)||!vfields.has(p.name.text))fail('object shape');o[p.name.text]=ev(p.initializer)}return o}
   if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){
    const e=n.expression,k=e.name.text
    if(id(e.expression)==='Math'&&mops.has(k)){const a=n.arguments.map(ev);if(!a.every(scalar))fail('non scalar math');return Math[k](...a)}
    if(!methods.has(k))fail('unsupported method '+k)
    const r=ev(e.expression),a=n.arguments.map(ev);trace.push({method:k,line:sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1})
    if(r===camera&&camera&&k==='getWorldDirection'&&a.length===1&&a[0] instanceof Vector3)return camera.getWorldDirection(a[0])
    if(!(r instanceof Vector3))fail('not a vector receiver')
    if(k==='copy'&&a.length===1&&a[0] instanceof Vector3)return r.copy(a[0])
    if(k==='sub'&&a.length===1&&a[0] instanceof Vector3)return r.sub(a[0])
    if(k==='add'&&a.length===1&&a[0] instanceof Vector3)return r.add(a[0])
    if(k==='addScaledVector'&&a.length===2&&a[0] instanceof Vector3&&scalar(a[1]))return r.addScaledVector(a[0],a[1])
    if(k==='multiplyScalar'&&a.length===1&&scalar(a[0]))return r.multiplyScalar(a[0])
    if(k==='set'&&a.length===3&&a.every(scalar))return r.set(...a)
    if(k==='project'&&a.length===1&&camera&&a[0]===camera)return r.project(camera)
    if(k==='unproject'&&a.length===1&&camera&&a[0]===camera)return r.unproject(camera)
    fail('invalid method arguments '+k)
   }
   fail('expression '+K[n.kind])
  }
  function run(n){tick()
   if(ts.isBlock(n)){for(const s of n.statements){const r=run(s);if(r)return r}return}
   if(ts.isVariableStatement(n)){for(const d of n.declarationList.declarations){if(!isId(d.name)||!d.initializer)fail('local declaration');env.set(d.name.text,ev(d.initializer))}return}
   if(ts.isExpressionStatement(n)){ev(n.expression);return}
   if(ts.isReturnStatement(n))return {result:n.expression?ev(n.expression):null}
   if(ts.isIfStatement(n))return ev(n.expression)?run(n.thenStatement):n.elseStatement?run(n.elseStatement):undefined
   fail('statement '+K[n.kind])
  }
  const result=run(fn.body)
  return {result:safe(result?.result),args:args.map(safe),captures:[...captures],trace}
 }
 return {execute,configs:Object.fromEntries(staticConfigs),scratchNames:[...scratchNames],targetNames:[...fns.keys()]}
}
function shape(n,sf,depth=0){
 if(depth>14)return {kind:'depth limit'}
 if(ts.isIdentifier(n))return {id:n.text}
 if(ts.isNumericLiteral(n))return {number:Number(n.text)}
 if(ts.isPropertyAccessExpression(n))return {property:n.name.text,receiver:shape(n.expression,sf,depth+1)}
 if(ts.isCallExpression(n))return {call:shape(n.expression,sf,depth+1),args:n.arguments.map(x=>shape(x,sf,depth+1))}
 if(ts.isBinaryExpression(n))return {op:n.operatorToken.getText(sf),left:shape(n.left,sf,depth+1),right:shape(n.right,sf,depth+1)}
 if(ts.isPrefixUnaryExpression(n))return {unary:ts.tokenToString(n.operator),arg:shape(n.operand,sf,depth+1)}
 if(ts.isParenthesizedExpression(n))return shape(n.expression,sf,depth+1)
 return {kind:K[n.kind],children:n.getChildren(sf).filter(x=>x.kind!==K.SyntaxList&&x.kind!==K.SemicolonToken).map(x=>shape(x,sf,depth+1))}
}
export function vectorSamples(source){
 const p=prepare(source),sf=ts.createSourceFile('module.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
 const result={configs:p.configs,scratchNames:p.scratchNames,targets:[]}
 for(const name of ['flipLift']){
  let fn;function find(n){if(ts.isFunctionDeclaration(n)&&n.name?.text===name)fn=n;ts.forEachChild(n,find)}find(sf)
  const item={name,status:'HOLD',samples:[],errors:[],expressionSites:[]}
  if(fn?.body)for(const stmt of fn.body.statements)if(ts.isExpressionStatement(stmt))item.expressionSites.push(shape(stmt.expression,sf))
  const fixtures=[]
  if(name==='spring')for(let i=0;i<243;i++)fixtures.push({args:[[i%9-4,(i*3)%13/7-1,(i*5)%17/9-1],[(i*7)%19/10-1,(i*11)%23/11-1,(i*13)%29/14-1],[(i*17)%31/15-1,(i*19)%37/18-1,(i*23)%41/20-1],[0,1/240,1/120,1/60,1/30,0.08,0.15,0.5,1][i%9]]})
  else{
   fixtures.push({camera:null,args:[1]})
   for(const aspect of [0.5,1,1.5,2,3])for(const position of [[0,0,5],[2,3,5],[-4,2,3]])for(const distance of [-0.5,0,0.5,1,2])for(const cardPose of [[0,0,0],[0.5,0.3,-0.2],[-0.8,0.2,0.4]])fixtures.push({camera:{aspect,position,lookAt:[0,0,0]},cardPose,args:[distance]})
  }
  for(const f of fixtures)try{const out=p.execute(name,f);item.samples.push({input:f,output:out})}catch(e){if(item.errors.length<5&&!item.errors.includes(e.message))item.errors.push(e.message)}
  item.attempted=fixtures.length;item.status=item.samples.length===fixtures.length?'PASS_AST_FIXTURES':item.samples.length?'PARTIAL_AST_FIXTURES':'HOLD_UNSUPPORTED';result.targets.push(item)
 }
 return result
}
