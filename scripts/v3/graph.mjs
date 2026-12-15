import ts from 'typescript'
import {parse} from 'parse5'
import {createHash} from 'node:crypto'
export const hash=b=>createHash('sha256').update(b).digest('hex')
const line=(sf,n)=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1
const name=n=>n&&ts.isIdentifier(n)?n.text:undefined
const string=n=>n&&(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))?n.text:undefined
const key=n=>n&&(ts.isIdentifier(n)||ts.isStringLiteral(n))?n.text:undefined
const allowedKeys=new Set('x y z width height depth fov near far aspect opacity duration delay ease stagger scrub start end pin anticipatePin invalidateOnRefresh damping stiffness mass friction tension precision alpha antialias transparent pixelRatio radius segments color intensity roughness metalness repeat yoyo immediateRender overwrite paused scale rotation rotationX rotationY rotationZ translateX translateY perspective origin transformOrigin'.split(' '))
const known=new Set('timeline to from fromTo set add addLabel call registerPlugin create refresh kill revert clear pause play reverse seek progress time duration update dispose removeEventListener addEventListener cancelAnimationFrame requestAnimationFrame disconnect observe unobserve clearTimeout setTimeout getBoundingClientRect querySelector querySelectorAll matchMedia render setSize setPixelRatio setClearColor setAnimationLoop lookAt setFromCamera intersectObjects intersectObject lerp slerp updateProjectionMatrix getContext drawImage'.split(' '))
const ctor=new Set('Scene PerspectiveCamera OrthographicCamera WebGLRenderer Group Mesh BoxGeometry PlaneGeometry CylinderGeometry SphereGeometry RoundedBoxGeometry MeshStandardMaterial MeshPhysicalMaterial MeshBasicMaterial Texture CanvasTexture TextureLoader Vector2 Vector3 Quaternion Euler Raycaster Box3 Clock Color AmbientLight DirectionalLight HemisphereLight PointLight ResizeObserver IntersectionObserver'.split(' '))
const pureNames=new Set(['rad','spring','cardSpan','slotInset','slotShiftPct','sideOf','leanFor','mix','flipLift','phonePush','inPlaneR'])
function literal(n){
 if(!n)return undefined
 if(ts.isNumericLiteral(n))return Number(n.text)
 if(ts.isPrefixUnaryExpression(n)&&[ts.SyntaxKind.MinusToken,ts.SyntaxKind.PlusToken].includes(n.operator)&&ts.isNumericLiteral(n.operand))return Number(n.operand.text)*(n.operator===ts.SyntaxKind.MinusToken?-1:1)
 if(n.kind===ts.SyntaxKind.TrueKeyword)return true
 if(n.kind===ts.SyntaxKind.FalseKeyword)return false
 if(ts.isStringLiteral(n)&&/^(?:none|linear|power[0-4](?:\.(?:in|out|inOut))?|sine(?:\.(?:in|out|inOut))?|expo(?:\.(?:in|out|inOut))?|circ(?:\.(?:in|out|inOut))?|back(?:\.(?:in|out|inOut))?|elastic(?:\.(?:in|out|inOut))?|top|bottom|center|top top|bottom bottom|top bottom|center center)$/.test(n.text))return n.text
}
function shape(n,depth=0){
 if(depth>4)return {kind:'nested'}
 const v=literal(n);if(v!==undefined)return {kind:'literal',value:v}
 if(ts.isObjectLiteralExpression(n)){const properties={};for(const p of n.properties){if(ts.isPropertyAssignment(p)&&allowedKeys.has(key(p.name)))properties[key(p.name)]=shape(p.initializer,depth+1)}return {kind:'object',properties,total:n.properties.length}}
 if(ts.isArrayLiteralExpression(n))return {kind:'array',length:n.elements.length}
 return {kind:ts.SyntaxKind[n.kind]}
}
export function resolveImport(spec,map={},base='https://tara.com/'){
 if(typeof spec!=='string')return {kind:'dynamic'}
 const mappings=map.imports??{}
 let target=spec,kind='url'
 if(!/^(?:[./]|https?:)/.test(spec)){
  kind='bare';if(Object.hasOwn(mappings,spec))target=mappings[spec];else{const prefix=Object.keys(mappings).filter(x=>x.endsWith('/')&&spec.startsWith(x)).sort((a,b)=>b.length-a.length)[0];if(!prefix)return {kind:'unresolved_bare',specifier:spec};target=mappings[prefix]+spec.slice(prefix.length)}
 }
 try{const u=new URL(target,base);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return {kind:'unsupported'};return {kind,specifier:spec.split(/[?#]/)[0],host:u.host,path:u.pathname,queryPresent:!!u.search,external:u.origin!=='https://tara.com'}}catch{return {kind:'invalid'}}
}
export function extractHTML(html){
 const root=parse(html), scripts=[],maps=[]
 function walk(n){if(n.tagName==='script'){const a=Object.fromEntries(n.attrs.map(x=>[x.name,x.value])),body=(n.childNodes??[]).map(x=>x.value??'').join('');const i=scripts.length;scripts.push({index:i,type:a.type??'classic',src:a.src,body});if(a.type==='importmap'){try{maps.push(JSON.parse(body))}catch{maps.push({error:'invalid JSON'})}}}for(const c of n.childNodes??[])walk(c)}
 walk(root);return {scripts,maps}
}
export function graph(source,id,map={},base='https://tara.com/'){
 const file='/virtual.js',opts={allowJs:true,noLib:true,noResolve:true,target:ts.ScriptTarget.Latest}
 const host=ts.createCompilerHost(opts);const sf=ts.createSourceFile(file,source,opts.target,true,ts.ScriptKind.JS)
 host.getSourceFile=f=>f===file?sf:undefined;host.fileExists=f=>f===file;host.readFile=f=>f===file?source:undefined
 const checker=ts.createProgram([file],opts,host).getTypeChecker()
 const nodes=[],funcs=new Map(),symbols=new Map(),edges=[],calls=[],imports=[],constructors=[],cleanup=[],candidates=[]
 function register(n,parent='root'){
  if(ts.isFunctionLike(n)){
   const nm=name(n.name)||(ts.isVariableDeclaration(n.parent)?name(n.parent.name):undefined)||(ts.isPropertyAssignment(n.parent)?key(n.parent.name):undefined)||'<anonymous>'
   const fn={id:id+':'+n.getStart(sf),name:nm,line:line(sf,n),endLine:sf.getLineAndCharacterOfPosition(n.end).line+1,parent,arity:n.parameters.length};nodes.push(fn);funcs.set(n,fn.id)
   const binding=n.name??(ts.isVariableDeclaration(n.parent)?n.parent.name:undefined)
   if(binding){const sym=checker.getSymbolAtLocation(binding);if(sym)symbols.set(sym,fn.id)}
   parent=fn.id
   if(pureNames.has(nm))candidates.push({...fn,bodyShape:n.body?ts.SyntaxKind[n.body.kind]:'none'})
  }
  ts.forEachChild(n,c=>register(c,parent))
 }
 register(sf)
 function scan(n,owner='root'){
  if(funcs.has(n))owner=funcs.get(n)
  if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n)){const spec=string(n.moduleSpecifier);if(spec)imports.push({line:line(sf,n),...resolveImport(spec,map,base)})}
  if(ts.isCallExpression(n)||ts.isNewExpression(n)){
   const e=n.expression,nm=ts.isPropertyAccessExpression(e)?e.name.text:name(e),args=n.arguments??[]
   if(ts.isCallExpression(n)&&ts.isIdentifier(e)){const sym=checker.getSymbolAtLocation(e),target=symbols.get(sym);if(target)edges.push({from:owner,to:target,line:line(sf,n),type:'lexical_call'})}
   if(e.kind===ts.SyntaxKind.ImportKeyword)imports.push({line:line(sf,n),...resolveImport(string(args[0]),map,base)})
   if(known.has(nm)){const item={owner,line:line(sf,n),name:nm,args:args.map(a=>shape(a)),receiver:ts.isPropertyAccessExpression(e)?name(e.expression):undefined};calls.push(item);if(['kill','revert','dispose','removeEventListener','cancelAnimationFrame','disconnect','unobserve','clearTimeout','setAnimationLoop'].includes(nm))cleanup.push(item)}
   if(ts.isNewExpression(n)&&ctor.has(nm))constructors.push({owner,line:line(sf,n),name:nm,args:args.map(a=>shape(a))})
  }
  ts.forEachChild(n,c=>scan(c,owner))
 }
 scan(sf);return {id,bytes:Buffer.byteLength(source),sha256:hash(source),diagnostics:sf.parseDiagnostics.length,nodes,edges,calls,imports,constructors,cleanup,candidates,notes:'Lexical edges only; member/indirect calls not resolved. Literal arguments are static observations, not runtime values.'}
}
