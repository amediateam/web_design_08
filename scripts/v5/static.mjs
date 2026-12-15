import ts from 'typescript'
const K=ts.SyntaxKind
const targets=new Set('restBounds reframe applyPoses flipLift flipCard updatePoke paintClipFrame playClip tapScreen showScreen cardRoom slotShiftPct buildScrollStory buildRevealBlock wireScrub'.split(' '))
const id=n=>n&&ts.isIdentifier(n)?n.text:null
const methods=new Set(['to','from','fromTo','set','add','addLabel','call','create'])
const indices={to:2,from:2,fromTo:3,set:2,add:1,addLabel:1,call:2}
const safeStr=s=>/^[\w .%<>=:+/-]{1,70}$/.test(s)
export function analyze(source){
 const sf=ts.createSourceFile('/module.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
 const opts={allowJs:true,noLib:true,noResolve:true,target:ts.ScriptTarget.Latest},host=ts.createCompilerHost(opts)
 host.getSourceFile=f=>f==='/module.js'?sf:undefined;host.fileExists=f=>f==='/module.js';host.readFile=f=>f==='/module.js'?source:undefined
 const checker=ts.createProgram(['/module.js'],opts,host).getTypeChecker()
 const line=n=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1
 const binding=n=>checker.getSymbolAtLocation(n)?.valueDeclaration
 const expr=(n,depth=0)=>{
  if(!n||depth>8)return {kind:'limit'}
  const e=x=>expr(x,depth+1)
  if(ts.isParenthesizedExpression(n))return e(n.expression)
  if(ts.isNumericLiteral(n))return {n:Number(n.text)}
  if(ts.isStringLiteral(n))return safeStr(n.text)?{s:n.text}:{kind:'redacted string'}
  if(n.kind===K.TrueKeyword||n.kind===K.FalseKeyword)return {b:n.kind===K.TrueKeyword}
  if(n.kind===K.NullKeyword)return {null:true}
  if(ts.isIdentifier(n)){const d=binding(n);return {id:n.text,binding:d?line(d):null}}
  if(ts.isPropertyAccessExpression(n))return {prop:n.name.text,of:e(n.expression)}
  if(ts.isElementAccessExpression(n))return {index:e(n.argumentExpression),of:e(n.expression)}
  if(ts.isBinaryExpression(n))return {op:n.operatorToken.getText(sf),a:e(n.left),b:e(n.right)}
  if(ts.isPrefixUnaryExpression(n))return {unary:ts.tokenToString(n.operator),arg:e(n.operand)}
  if(ts.isConditionalExpression(n))return {if:e(n.condition),yes:e(n.whenTrue),no:e(n.whenFalse)}
  if(ts.isCallExpression(n))return {call:e(n.expression),args:n.arguments.map(e)}
  if(ts.isObjectLiteralExpression(n))return {fields:n.properties.map(p=>({name:p.name?.getText(sf).slice(0,60),value:ts.isPropertyAssignment(p)?e(p.initializer):{kind:K[p.kind]}}))}
  return {kind:K[n.kind]}
 }
 function resolve(n,seen=new Set(),depth=0){
  if(!n||depth>18)return null
  const next=x=>resolve(x,seen,depth+1)
  if(ts.isParenthesizedExpression(n))return next(n.expression)
  if(ts.isNumericLiteral(n))return Number(n.text)
  if(ts.isPrefixUnaryExpression(n)&&[K.MinusToken,K.PlusToken].includes(n.operator)){const a=next(n.operand);return a===null?null:n.operator===K.MinusToken?-a:a}
  if(ts.isIdentifier(n)){
   const d=binding(n)
   if(!d||seen.has(d)||!ts.isVariableDeclaration(d)||!(d.parent.flags&ts.NodeFlags.Const)||!d.initializer)return null
   seen.add(d);const v=next(d.initializer);seen.delete(d);return v
  }
  if(ts.isBinaryExpression(n)){
   const a=next(n.left),b=next(n.right)
   if(a===null||b===null)return null
   const op=n.operatorToken.kind,v=op===K.PlusToken?a+b:op===K.MinusToken?a-b:op===K.AsteriskToken?a*b:op===K.SlashToken?a/b:op===K.AsteriskAsteriskToken?a**b:NaN
   return Number.isFinite(v)?v:null
  }
  return null
 }
 // Classify only lexically proven GSAP timeline bindings / chained operations.
 function receiver(n,seen=new Set()){
  if(!n)return 'unknown'
  if(ts.isIdentifier(n)){
   if(n.text==='gsap')return 'gsap'
   if(n.text==='ScrollTrigger')return 'ScrollTrigger'
   const d=binding(n);if(!d||seen.has(d)||!ts.isVariableDeclaration(d))return 'unknown'
   seen.add(d);return receiver(d.initializer,seen)
  }
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){
   const r=receiver(n.expression.expression,seen),m=n.expression.name.text
   if(r==='gsap'&&m==='timeline')return 'timeline'
   if(r==='timeline'&&methods.has(m))return 'timeline'
  }
  if(ts.isNewExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&id(n.expression.expression)==='THREE')return 'three'
  return 'unknown'
 }
 const positionRecords=[],functionRecords=[],poseBindings=[],phoneRecords=[]
 const stateNames=new Set(['paintClipFrame','playClip','tapScreen','showScreen'])
 function walk(n,owner='root'){
  if(ts.isVariableDeclaration(n)&&id(n.name)==='cardPose')poseBindings.push({line:line(n),initializer:expr(n.initializer)})
  if(ts.isFunctionLike(n)&&n.body){
   owner=id(n.name)||(ts.isVariableDeclaration(n.parent)?id(n.parent.name):null)||owner
   if(targets.has(owner)&&id(n.name)===owner){
    const deps=new Map(),guards=[],writes=[],calls=[]
    function census(x){
     if(x!==n&&ts.isFunctionLike(x))return
     if(ts.isIdentifier(x)){
      const d=binding(x)
      if(d&&(d.pos<n.pos||d.end>n.end)&&!deps.has(x.text))deps.set(x.text,{name:x.text,line:line(d),kind:K[d.kind],initializer:ts.isVariableDeclaration(d)?expr(d.initializer):undefined})
     }
     if(ts.isIfStatement(x))guards.push({line:line(x),condition:expr(x.expression),thenReturns:ts.isReturnStatement(x.thenStatement)||(ts.isBlock(x.thenStatement)&&x.thenStatement.statements.some(ts.isReturnStatement))})
     if(ts.isBinaryExpression(x)&&x.operatorToken.kind>=K.FirstAssignment&&x.operatorToken.kind<=K.LastAssignment)writes.push({line:line(x),target:expr(x.left),operator:x.operatorToken.getText(sf),value:expr(x.right)})
     if(ts.isCallExpression(x))calls.push({line:line(x),callee:expr(x.expression),arity:x.arguments.length})
     ts.forEachChild(x,census)
    }
    census(n)
    const rec={name:owner,line:line(n),endLine:sf.getLineAndCharacterOfPosition(n.end).line+1,dependencies:[...deps.values()].map(({initializer,...d})=>({...d,...(['cardPose','shownIdx','clipRun','tapOpen','tapTl','camera'].includes(d.name)?{initializer}:{})})),guards,writes,calls}
    functionRecords.push(rec)
    if(stateNames.has(owner))phoneRecords.push({name:owner,guards,writes,calls})
   }
  }
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){
   const m=n.expression.name.text,i=indices[m],a=n.arguments
   if(i!==undefined&&a[i]){
    const pos=a[i],kind=K[pos.kind]
    if(!ts.isNumericLiteral(pos)&&!ts.isStringLiteral(pos)){
     const r=receiver(n.expression.expression),v=r==='timeline'?resolve(pos):null
     positionRecords.push({line:line(n),owner,method:m,receiver:r,kind,expression:expr(pos),value:v,status:r==='timeline'?(v===null?'HOLD_DYNAMIC':'CONST_EXPRESSION'):r==='three'?'EXCLUDED_THREE':'HOLD_RECEIVER'})
    }
   }
  }
  ts.forEachChild(n,c=>walk(c,owner))
 }
 walk(sf)
 return {diagnostics:sf.parseDiagnostics.length,poseBindings,functionRecords,phoneRecords,positionRecords}
}
