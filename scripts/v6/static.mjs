import ts from 'typescript'
const K=ts.SyntaxKind
const names=new Set('restBounds reframe applyPoses flipCard updatePoke cardRoom slotShiftPct wireScrub paintClipFrame playClip tapScreen showScreen'.split(' '))
const prop=n=>n&&(ts.isIdentifier(n)||ts.isStringLiteral(n))?n.text:null
export function inspectV6(source,previous){
 const file='/module.js',opts={allowJs:true,noLib:true,noResolve:true,target:ts.ScriptTarget.Latest}
 const sf=ts.createSourceFile(file,source,opts.target,true,ts.ScriptKind.JS),host=ts.createCompilerHost(opts)
 host.getSourceFile=f=>f===file?sf:undefined;host.fileExists=f=>f===file;host.readFile=f=>f===file?source:undefined
 const checker=ts.createProgram([file],opts,host).getTypeChecker(),line=n=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1
 const decl=n=>checker.getSymbolAtLocation(n)?.valueDeclaration
 const assigned=new Map(),fns=[],allCalls=[]
 const fnName=n=>prop(n.name)||(ts.isVariableDeclaration(n.parent)?prop(n.parent.name):null)
 function scan(n,owner='root'){
  if(ts.isFunctionLike(n)&&n.body){owner=fnName(n)??'<callback>';if(names.has(owner))fns.push({node:n,name:owner})}
  if(ts.isBinaryExpression(n)&&n.operatorToken.kind===K.EqualsToken&&ts.isIdentifier(n.left)){const d=decl(n.left);if(d){const a=assigned.get(d)??[];a.push(n.right);assigned.set(d,a)}}
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression))allCalls.push({node:n,owner})
  ts.forEachChild(n,c=>scan(c,owner))
 }
 scan(sf)
 function kind(n,seen=new Set()){
  if(!n)return 'unknown'
  if(ts.isIdentifier(n)){
   if(n.text==='gsap')return 'gsap'
   const d=decl(n);if(!d||seen.has(d)||!ts.isVariableDeclaration(d))return 'unknown'
   const next=new Set(seen);next.add(d)
   const candidates=[d.initializer,...(assigned.get(d)??[])].filter(x=>x&&x.kind!==K.NullKeyword&&!(ts.isIdentifier(x)&&x.text==='undefined'))
   const kinds=[...new Set(candidates.map(x=>kind(x,next)))]
   return kinds.length===1?kinds[0]:'unknown'
  }
  if(ts.isNewExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&prop(n.expression.expression)==='THREE')return 'three'
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){
   const r=kind(n.expression.expression,seen),m=n.expression.name.text
   if(r==='gsap'&&m==='timeline')return 'timeline'
   if(r==='timeline'&&['to','from','fromTo','set','add','addLabel','call'].includes(m))return 'timeline'
  }
  if(ts.isPropertyAccessExpression(n)&&['position','rotation','scale','quaternion'].includes(n.name.text)){
   const r=kind(n.expression,seen);if(r==='three')return 'three'
  }
  return 'unknown'
 }
 function scalar(n,seen=new Set(),depth=0){
  if(!n||depth>20)return null
  const next=x=>scalar(x,seen,depth+1)
  if(ts.isNumericLiteral(n))return Number(n.text)
  if(ts.isParenthesizedExpression(n))return next(n.expression)
  if(ts.isPrefixUnaryExpression(n)){const v=next(n.operand);return v===null?null:n.operator===K.MinusToken?-v:n.operator===K.PlusToken?v:null}
  if(ts.isIdentifier(n)){
   const d=decl(n);if(!d||seen.has(d)||!ts.isVariableDeclaration(d)||!(d.parent.flags&ts.NodeFlags.Const)||assigned.has(d))return null
   seen.add(d);const v=next(d.initializer);seen.delete(d);return v
  }
  if(ts.isBinaryExpression(n)){const a=next(n.left),b=next(n.right);if(a===null||b===null)return null;const op=n.operatorToken.kind,v=op===K.PlusToken?a+b:op===K.MinusToken?a-b:op===K.AsteriskToken?a*b:op===K.SlashToken?a/b:NaN;return Number.isFinite(v)?v:null}
  return null
 }
 const index={to:2,from:2,fromTo:3,set:2,add:1,addLabel:1,call:2}
 const positions=previous.filter(p=>p.status==='HOLD_RECEIVER').map((p,i)=>{
  const candidates=allCalls.filter(c=>line(c.node)===p.line&&c.owner===p.owner&&c.node.expression.name.text===p.method&&c.node.arguments[index[p.method]]&&!ts.isNumericLiteral(c.node.arguments[index[p.method]])&&!ts.isStringLiteral(c.node.arguments[index[p.method]]))
  // Multiple calls on one minified line: preserve candidate ambiguity unless all agree.
  const kinds=[...new Set(candidates.map(c=>kind(c.node.expression.expression)))],values=[...new Set(candidates.map(c=>scalar(c.node.arguments[index[p.method]])))]
  const receiver=kinds.length===1?kinds[0]:'unknown'
  return {id:i,line:p.line,owner:p.owner,method:p.method,receiver,candidateCount:candidates.length,value:receiver==='timeline'&&values.length===1?values[0]:null}
 })
 function shape(n,depth=0){
  if(!n||depth>6)return {kind:'limit'}
  const e=x=>shape(x,depth+1)
  if(ts.isNumericLiteral(n))return {n:Number(n.text)}
  if(ts.isIdentifier(n))return {id:n.text,line:decl(n)?line(decl(n)):null}
  if(ts.isPropertyAccessExpression(n))return {prop:n.name.text,of:e(n.expression)}
  if(ts.isBinaryExpression(n))return {op:n.operatorToken.getText(sf),a:e(n.left),b:e(n.right)}
  if(ts.isPrefixUnaryExpression(n))return {unary:ts.tokenToString(n.operator),arg:e(n.operand)}
  if(ts.isParenthesizedExpression(n))return e(n.expression)
  if(ts.isCallExpression(n))return {call:e(n.expression),args:n.arguments.map(e)}
  if(ts.isStringLiteral(n))return {kind:'string',value:/^[\w -]{1,40}$/.test(n.text)?n.text:undefined}
  return {kind:K[n.kind]}
 }
 const functions=fns.map(({node,name})=>{
  const calls=[],guards=[],writes=[],loops=[],nested=[]
  function walk(n){
   if(n!==node&&ts.isFunctionLike(n)){nested.push({line:line(n),name:fnName(n)});return}
   if(ts.isCallExpression(n))calls.push({line:line(n),callee:shape(n.expression),args:n.arguments.map(a=>shape(a))})
   if(ts.isIfStatement(n))guards.push({line:line(n),condition:shape(n.expression)})
   if(ts.isBinaryExpression(n)&&n.operatorToken.kind>=K.FirstAssignment&&n.operatorToken.kind<=K.LastAssignment)writes.push({line:line(n),target:shape(n.left),value:shape(n.right),op:n.operatorToken.getText(sf)})
   if(ts.isForStatement(n)||ts.isForOfStatement(n)||ts.isForInStatement(n))loops.push({line:line(n),kind:K[n.kind]})
   ts.forEachChild(n,walk)
  }walk(node)
  return {name,line:line(node),calls,guards,writes,loops,nested}
 })
 return {diagnostics:sf.parseDiagnostics.length,positions,functions}
}
