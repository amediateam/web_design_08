import ts from 'typescript'
const K=ts.SyntaxKind
export function inspectV7(source,previous,v6){
 const file='/module.js',opts={allowJs:true,noLib:true,noResolve:true,target:ts.ScriptTarget.Latest},sf=ts.createSourceFile(file,source,opts.target,true,ts.ScriptKind.JS),host=ts.createCompilerHost(opts)
 host.getSourceFile=f=>f===file?sf:undefined;host.fileExists=f=>f===file;host.readFile=f=>f===file?source:undefined
 const checker=ts.createProgram([file],opts,host).getTypeChecker(),decl=n=>checker.getSymbolAtLocation(n)?.valueDeclaration,line=n=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1
 const id=n=>n&&ts.isIdentifier(n)?n.text:null,assign=new Map(),calls=[]
 function scan(n,owner='root'){
  if(ts.isFunctionLike(n)&&n.body)owner=id(n.name)||(ts.isVariableDeclaration(n.parent)?id(n.parent.name):null)||owner
  if(ts.isBinaryExpression(n)&&n.operatorToken.kind===K.EqualsToken&&ts.isIdentifier(n.left)){const d=decl(n.left);if(d){const a=assign.get(d)??[];a.push(n.right);assign.set(d,a)}}
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression))calls.push({n,owner})
  ts.forEachChild(n,c=>scan(c,owner))
 }scan(sf)
 function kind(n,seen=new Set()){
  if(!n)return 'unknown'
  if(ts.isIdentifier(n)){if(n.text==='gsap')return 'gsap';const d=decl(n);if(!d||seen.has(d)||!ts.isVariableDeclaration(d))return 'unknown';const next=new Set(seen);next.add(d);const ks=[...new Set([d.initializer,...(assign.get(d)??[])].filter(x=>x&&x.kind!==K.NullKeyword).map(x=>kind(x,next)))];return ks.length===1?ks[0]:'unknown'}
  if(ts.isNewExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&id(n.expression.expression)==='THREE')return 'three'
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){const r=kind(n.expression.expression,seen),m=n.expression.name.text;if(r==='gsap'&&m==='timeline')return 'timeline';if(r==='timeline'&&['to','from','fromTo','set','add','addLabel','call'].includes(m))return 'timeline'}
  return 'unknown'
 }
 function expr(n){
  if(!n)return null
  if(ts.isParenthesizedExpression(n))return expr(n.expression)
  if(ts.isIdentifier(n))return {id:n.text}
  if(ts.isNumericLiteral(n))return {n:Number(n.text)}
  if(ts.isStringLiteral(n))return {s:n.text}
  if(ts.isPropertyAccessExpression(n))return {prop:n.name.text,of:expr(n.expression)}
  if(ts.isBinaryExpression(n))return {op:n.operatorToken.getText(sf),a:expr(n.left),b:expr(n.right)}
  if(ts.isCallExpression(n))return {call:expr(n.expression),args:n.arguments.map(expr)}
  if(ts.isConditionalExpression(n))return {if:expr(n.condition),yes:expr(n.whenTrue),no:expr(n.whenFalse)}
  return {kind:K[n.kind]}
 }
 const strip=x=>Array.isArray(x)?x.map(strip):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([k])=>k!=='binding').map(([k,v])=>[k,strip(v)])):x
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 const ix={to:2,from:2,fromTo:3,set:2,add:1,addLabel:1,call:2}
 return previous.filter(p=>p.status==='HOLD_RECEIVER').map((p,i)=>{
  const old=v6.find(x=>x.id===i);if(old?.receiver!=='unknown')return {id:i,line:p.line,status:'V6_ALREADY_CLASSIFIED',receiver:old?.receiver}
  const matches=calls.filter(({n,owner})=>line(n)===p.line&&owner===p.owner&&n.expression.name.text===p.method&&same(expr(n.arguments[ix[p.method]]),strip(p.expression)))
  const kinds=[...new Set(matches.map(({n})=>{const r=n.expression.expression;if(p.method==='set'&&ts.isPropertyAccessExpression(r)&&['position','rotation'].includes(r.name.text))return 'pose_setter';return kind(r)}))]
  return {id:i,line:p.line,method:p.method,owner:p.owner,matches:matches.length,receiver:kinds.length===1?kinds[0]:'unknown',status:matches.length===1&&kinds[0]!=='unknown'?'CLASSIFIED_STATIC':'HOLD'}
 })
}
