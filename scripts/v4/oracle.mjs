import ts from 'typescript'
const K=ts.SyntaxKind, own=(o,k)=>Object.hasOwn(o,k)
const field=k=>typeof k==='string'&&/^[A-Za-z_$][\w$]{0,39}$/.test(k)&&!['constructor','prototype','__proto__'].includes(k)
const math=Object.freeze(Object.fromEntries(['abs','min','max','sqrt','sin','cos','tan','atan','atan2','asin','acos','exp','pow','floor','ceil','round','sign','hypot','log','log2','log10','trunc'].map(k=>[k,Math[k]])))
const bin=new Set(['+','-','*','/','%','**','<','<=','>','>=','===','!==','==','!=','&&','||'])
const assign=new Set(['=','+=','-=','*=','/='])
const ident=n=>n&&ts.isIdentifier(n)?n.text:null
const prop=n=>n&&(ts.isIdentifier(n)||ts.isStringLiteral(n))?n.text:null
const fail=x=>{throw Error(x)}
export function compile(fn,sf){
 const params=fn.parameters.map(p=>{if(!ts.isIdentifier(p.name)||p.dotDotDotToken||p.initializer)fail('parameter form');return p.name.text})
 const locals=new Set(params),fields=Object.fromEntries(params.map(x=>[x,new Set()])),used=new Set(),writes=new Set()
 function scan(n){if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name))locals.add(n.name.text);ts.forEachChild(n,scan)}
 scan(fn.body)
 function target(n){if(ts.isIdentifier(n)&&locals.has(n.text))return ['var',n.text]
  if(ts.isPropertyAccessExpression(n)&&ts.isIdentifier(n.expression)&&locals.has(n.expression.text)&&field(n.name.text)){if(own(fields,n.expression.text))fields[n.expression.text].add(n.name.text);return ['prop',n.expression.text,n.name.text]}
  fail('assignment target '+K[n.kind])
 }
 function expr(n){
  if(!n)fail('missing expression')
  if(ts.isParenthesizedExpression(n))return expr(n.expression)
  if(ts.isNumericLiteral(n)){const x=Number(n.text);if(!Number.isFinite(x))fail('nonfinite literal');return ['n',x]}
  if(n.kind===K.TrueKeyword||n.kind===K.FalseKeyword)return ['b',n.kind===K.TrueKeyword]
  if(ts.isIdentifier(n)){if(!locals.has(n.text))fail('free identifier '+n.text);used.add(n.text);return ['var',n.text]}
  if(ts.isPropertyAccessExpression(n)){
   if(ident(n.expression)==='Math'&&['PI','E','SQRT2','LN2'].includes(n.name.text))return ['n',Math[n.name.text]]
   if(ts.isIdentifier(n.expression)&&locals.has(n.expression.text)&&field(n.name.text)){if(own(fields,n.expression.text))fields[n.expression.text].add(n.name.text);return ['prop',n.expression.text,n.name.text]}
   fail('unsupported property '+n.name.text)
  }
  if(ts.isPrefixUnaryExpression(n)&&[K.PlusToken,K.MinusToken,K.ExclamationToken].includes(n.operator))return ['un',ts.tokenToString(n.operator),expr(n.operand)]
  if(ts.isConditionalExpression(n))return ['if',expr(n.condition),expr(n.whenTrue),expr(n.whenFalse)]
  if(ts.isBinaryExpression(n)){
   const op=n.operatorToken.getText(sf)
   if(assign.has(op)){const t=target(n.left);writes.add(t.slice(1).join('.'));return ['assign',op,t,expr(n.right)]}
   if(bin.has(op))return ['bin',op,expr(n.left),expr(n.right)]
   fail('operator '+op)
  }
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&ident(n.expression.expression)==='Math'&&own(math,n.expression.name.text))return ['math',n.expression.name.text,n.arguments.map(expr)]
  if(ts.isObjectLiteralExpression(n))return ['object',n.properties.map(p=>{if(ts.isShorthandPropertyAssignment(p)&&field(p.name.text))return [p.name.text,expr(p.name)];if(!ts.isPropertyAssignment(p)||!field(prop(p.name)))fail('object key');return [prop(p.name),expr(p.initializer)]})]
  if(ts.isArrayLiteralExpression(n))return ['array',n.elements.map(expr)]
  fail('expression '+K[n.kind])
 }
 function stmt(n){
  if(ts.isBlock(n))return ['block',n.statements.map(stmt)]
  if(ts.isVariableStatement(n))return ['block',n.declarationList.declarations.map(d=>{if(!ts.isIdentifier(d.name)||!d.initializer)fail('local declaration');return ['let',d.name.text,expr(d.initializer)]})]
  if(ts.isReturnStatement(n))return ['return',n.expression?expr(n.expression):null]
  if(ts.isExpressionStatement(n))return ['expr',expr(n.expression)]
  if(ts.isIfStatement(n))return ['branch',expr(n.expression),stmt(n.thenStatement),n.elseStatement?stmt(n.elseStatement):null]
  fail('statement '+K[n.kind])
 }
 const program=ts.isBlock(fn.body)?stmt(fn.body):['return',expr(fn.body)]
 return {params,fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,[...v]])),writes:[...writes],program}
}
function primitive(x){return typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)}
function safeInput(x){if(primitive(x))return x;if(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>field(k)&&primitive(x[k])))return Object.assign(Object.create(null),x);fail('non-numeric input')}
function arithmetic(op,a,b){switch(op){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return a/b;case '%':return a%b;case '**':return a**b;case '<':return a<b;case '<=':return a<=b;case '>':return a>b;case '>=':return a>=b;case '===':case '==':return a===b;case '!==':case '!=':return a!==b;default:fail('operator')}}
export function execute(c,args){
 if(args.length!==c.params.length)fail('arity')
 const env=Object.create(null);c.params.forEach((p,i)=>env[p]=safeInput(args[i]));let steps=0
 const tick=()=>{if(++steps>2000)fail('budget')}
 function read(t){if(t[0]==='var'){if(!own(env,t[1]))fail('uninitialized local');return env[t[1]]}const x=env[t[1]];if(!x||typeof x!=='object'||!own(x,t[2]))fail('missing numeric field '+t[2]);return x[t[2]]}
 function write(t,v){if(t[0]==='var')env[t[1]]=v;else{read(t);if(!primitive(v))fail('field value');env[t[1]][t[2]]=v}return v}
 function ev(n){tick();switch(n[0]){
  case 'n':case 'b':return n[1]
  case 'var':case 'prop':return read(n)
  case 'un':{const v=ev(n[2]);return n[1]==='!'?!v:n[1]==='-'?-v:+v}
  case 'if':return ev(n[1])?ev(n[2]):ev(n[3])
  case 'bin':{const a=ev(n[2]);if(n[1]==='&&')return a&&ev(n[3]);if(n[1]==='||')return a||ev(n[3]);return arithmetic(n[1],a,ev(n[3]))}
  case 'assign':{const v=ev(n[3]);return write(n[2],n[1]==='='?v:arithmetic(n[1][0],read(n[2]),v))}
  case 'math':return math[n[1]](...n[2].map(ev))
  case 'object':return Object.assign(Object.create(null),Object.fromEntries(n[1].map(([k,v])=>[k,ev(v)])))
  case 'array':return n[1].map(ev)
  default:fail('expression IR')
 }}
 function run(n){tick();switch(n[0]){
  case 'block':for(const s of n[1]){const r=run(s);if(r)return r}return
  case 'let':env[n[1]]=ev(n[2]);return
  case 'return':return {value:n[1]?ev(n[1]):null}
  case 'expr':ev(n[1]);return
  case 'branch':return ev(n[1])?run(n[2]):n[3]?run(n[3]):undefined
  default:fail('statement IR')
 }}
 const r=run(c.program);const output={result:r?.value??null,args:c.params.map(p=>env[p])}
 function finite(v){return v===null||primitive(v)||Array.isArray(v)&&v.every(finite)||v&&typeof v==='object'&&Object.values(v).every(finite)}
 if(!finite(output.result)||!output.args.every(finite))fail('nonfinite output')
 return output
}
export const selected='rad spring restBounds reframe applyPoses flipLift phonePush flipCard updatePoke buildScrollStory buildRevealBlock paintClipFrame playClip tapScreen showScreen wireScrub cardRoom slotShiftPct'.split(' ')
const functionName=n=>ident(n.name)||(ts.isVariableDeclaration(n.parent)?ident(n.parent.name):null)
export function inspect(source){
 const sf=ts.createSourceFile('main.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
 const result=[],timeline=[],states=[],camera=[]
 const line=n=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1
 const literal=n=>{if(!n)return null;if(ts.isNumericLiteral(n))return Number(n.text);if(n.kind===K.TrueKeyword)return true;if(n.kind===K.FalseKeyword)return false;if(ts.isPrefixUnaryExpression(n)&&n.operator===K.MinusToken&&ts.isNumericLiteral(n.operand))return -Number(n.operand.text);if(ts.isStringLiteral(n)&&/^(?:[<>](?:[+-]?\d+(?:\.\d+)?%?)?|[+-]=\d+(?:\.\d+)?%?|[\w-]{1,35}(?:[+-]=\d+(?:\.\d+)?)?|(?:top|center|bottom) (?:top|center|bottom)|power[0-4]\.(?:in|out|inOut)|expo\.(?:in|out|inOut))$/.test(n.text))return n.text;return null}
 const obj=n=>{const o={};if(ts.isObjectLiteralExpression(n))for(const p of n.properties){if(ts.isPropertyAssignment(p)&&['duration','delay','ease','start','end','scrub','pin','x','y','z','scale','opacity','rotation','rotationX','rotationY','rotationZ','repeat','yoyo','invalidateOnRefresh','anticipatePin'].includes(prop(p.name))){const v=literal(p.initializer);o[prop(p.name)]=v===null?{dynamic:K[p.initializer.kind]}:v}}return o}
 const targetFunctions=new Set(['rad','spring','flipLift','phonePush','cardRoom','slotShiftPct'])
 function walk(n,owner='root'){
  if(ts.isFunctionLike(n)&&n.body){
   const nm=functionName(n);if(nm&&selected.includes(nm)){
    owner=nm;const kinds={},refs=new Set(),mutations=[],paramNames=n.parameters.map(p=>ident(p.name)??'<pattern>')
    function census(x){if(x!==n&&ts.isFunctionLike(x))return;kinds[K[x.kind]]=(kinds[K[x.kind]]??0)+1;if(ts.isPropertyAccessExpression(x))refs.add(x.name.text);if(ts.isBinaryExpression(x)&&x.operatorToken.kind>=K.FirstAssignment&&x.operatorToken.kind<=K.LastAssignment)mutations.push({line:line(x),target:ts.isIdentifier(x.left)?x.left.text:ts.isPropertyAccessExpression(x.left)?x.left.name.text:'<complex>',operator:x.operatorToken.getText(sf),value:literal(x.right),valueKind:K[x.right.kind]});ts.forEachChild(x,census)}
    census(n);const item={name:nm,line:line(n),endLine:sf.getLineAndCharacterOfPosition(n.end).line+1,params:paramNames,kinds,properties:[...refs],mutations}
    if(targetFunctions.has(nm)){try{const c=compile(n,sf);item.oracle={status:'COMPILED',params:c.params,fields:c.fields,writes:c.writes,ir:c.program,samples:[]};for(let i=0;i<81;i++){const args=c.params.map((p,j)=>c.fields[p].length?Object.fromEntries(c.fields[p].map((f,k)=>[f,((i*7+j*11+k*3)%29-14)/7])):j===0?(i-40)/10:j===1?((i*11)%37-18)/5:j===2?0.1+(i%13)*0.17:0.05+(i%11)*0.06);try{item.oracle.samples.push({input:args,output:execute(c,args)})}catch(e){item.oracle.sampleErrors=(item.oracle.sampleErrors??0)+1}}
    }catch(e){item.oracle={status:'HOLD_UNSUPPORTED',reason:e.message}}}
    result.push(item)
   }else owner=nm??owner
  }
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){
   const method=n.expression.name.text,a=[...n.arguments]
   if(['timeline','to','from','fromTo','set','add','addLabel','call','create'].includes(method)){
    const receiver=ident(n.expression.expression)??'<chain>'
    const positionIndex={to:2,from:2,fromTo:3,set:2,add:1,addLabel:1,call:2}[method]
    timeline.push({owner,line:line(n),receiver,method,position:positionIndex!==undefined&&a[positionIndex]?literal(a[positionIndex]):null,positionKind:positionIndex!==undefined&&a[positionIndex]?K[a[positionIndex].kind]:null,options:a.map(obj).filter(x=>Object.keys(x).length)})
   }
   if(['tapScreen','showScreen','paintClipFrame','playClip','wireScrub'].includes(owner))states.push({owner,line:line(n),method,receiver:ident(n.expression.expression)??'<chain>',arity:a.length})
   if(['restBounds','reframe','applyPoses','flipLift','phonePush','flipCard','updatePoke'].includes(owner))camera.push({owner,line:line(n),method,receiver:ident(n.expression.expression)??'<chain>',numericArgs:a.map(literal)})
  }
  ts.forEachChild(n,c=>walk(c,owner))
 }
 walk(sf);return {diagnostics:sf.parseDiagnostics.length,functions:result,timeline,states,camera}
}
