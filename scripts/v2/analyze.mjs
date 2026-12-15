import {parse} from 'parse5'
import postcss from 'postcss'
import ts from 'typescript'
import {createHash} from 'node:crypto'
export const hash = s => createHash('sha256').update(s).digest('hex')
const count=(o,k)=>{o[k]=(o[k]??0)+1}
const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
const safeName=s=>typeof s==='string' && /^[\w$.-]{1,80}$/.test(s)
const knownCalls=new Set('addEventListener removeEventListener querySelector querySelectorAll getElementById getElementsByClassName createElement appendChild setAttribute removeAttribute getBoundingClientRect requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval matchMedia IntersectionObserver ResizeObserver MutationObserver fetch XMLHttpRequest postMessage preventDefault stopPropagation setItem getItem removeItem createRoot hydrateRoot render registerPlugin timeline to from fromTo set refresh ScrollTrigger Lenis Swiper animate play pause getContext drawImage pushState replaceState import require'.split(' '))
const markers=['React','ReactDOM','__vitePreload','__vite__mapDeps','webpackChunk','TURBOPACK','__NEXT_DATA__','__NUXT__','gsap','ScrollTrigger','Lenis','Swiper','Alpine','htmx','THREE','lottie','turnstile','Webflow','framer','posthog','gtag']
export function reference(raw,base='https://tara.com/'){
 if(!raw || raw.startsWith('#') || /^(data|blob|javascript|mailto|tel):/i.test(raw))return null
 try{const u=new URL(raw,base);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null
 return {host:u.hostname,path:u.origin==='https://tara.com'?u.pathname:undefined,external:u.origin!=='https://tara.com',queryPresent:!!u.search}
 }catch{return null}
}
export function analyzeJS(body,id){
 const sf=ts.createSourceFile(id+'.js',body,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
 const calls={},events={},kinds={},functions=[],imports=[],selectors=[],globals={},memberRoots={}
 const refs=new Set(), assigned=new Set()
 let functionsTotal=0
 const str=n=>n&&(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))?n.text:null
 const name=n=>n&&ts.isIdentifier(n)?n.text:undefined
 function visit(n){
  count(kinds,ts.SyntaxKind[n.kind])
  if(ts.isFunctionLike(n)){functionsTotal++;const nm=name(n.name)||(ts.isVariableDeclaration(n.parent)?name(n.parent.name):undefined);if(safeName(nm))functions.push({name:nm,line:sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1})}
  if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n)){const v=str(n.moduleSpecifier);if(v)imports.push(reference(v))}
  if(ts.isIdentifier(n)&&markers.includes(n.text))count(globals,n.text)
  if(ts.isPropertyAccessExpression(n)){const root=name(n.expression);if(['window','document','navigator','localStorage','sessionStorage','history','gsap','ScrollTrigger','React','ReactDOM'].includes(root))count(memberRoots,root)}
  if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isPropertyAccessExpression(n.left)&&name(n.left.expression)==='window'&&safeName(n.left.name.text))assigned.add(n.left.name.text)
  if(ts.isCallExpression(n)||ts.isNewExpression(n)){
   const e=n.expression, nm=ts.isPropertyAccessExpression(e)?e.name.text:name(e)
   if(knownCalls.has(nm))count(calls,nm)
   const arg=str(n.arguments?.[0])
   if(nm==='addEventListener'&&safeName(arg))count(events,arg)
   if(['querySelector','querySelectorAll','getElementById','getElementsByClassName'].includes(nm)&&arg&&/^[\w\s.#,:>+~\[\]="*^$()-]{1,120}$/.test(arg))selectors.push(arg)
   if(e.kind===ts.SyntaxKind.ImportKeyword||nm==='require'){const ref=reference(arg);if(ref)imports.push(ref)}
  }
  ts.forEachChild(n,visit)
 }
 visit(sf)
 return {id,bytes:Buffer.byteLength(body),sha256:hash(body),parseErrors:sf.parseDiagnostics?.length??0,functionsTotal,functions,imports:imports.filter(Boolean),calls:top(calls),events:top(events),selectors:[...new Set(selectors)],globalMarkers:top(globals),memberRoots:top(memberRoots),windowAssignments:[...assigned],astKinds:top(kinds),declaredMap:/sourceMappingURL\s*=/.test(body)}
}
export function analyzeCSS(body,id){
 const report={id,bytes:Buffer.byteLength(body),sha256:hash(body),rules:0,declarations:0,atRules:{},media:[],keyframes:[],properties:{},customProperties:[],selectors:[],resourceRefs:[],parseError:false}
 try{const root=postcss.parse(body,{from:undefined})
 root.walkRules(r=>{report.rules++;if(r.selector.length<=180&&!/[{};@]/.test(r.selector))report.selectors.push(r.selector)})
 root.walkAtRules(r=>{count(report.atRules,r.name);if(r.name==='media')report.media.push(r.params);if(/keyframes$/.test(r.name)&&safeName(r.params))report.keyframes.push(r.params)})
 root.walkDecls(d=>{report.declarations++;count(report.properties,d.prop);if(d.prop.startsWith('--'))report.customProperties.push(d.prop)
 for(const m of d.value.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)){const ref=reference(m[1].trim());if(ref)report.resourceRefs.push(ref)}})
 }catch{report.parseError=true}
 report.selectors=[...new Set(report.selectors)];report.media=[...new Set(report.media)];report.customProperties=[...new Set(report.customProperties)]
 return report
}
export function analyzeHTML(body,id){
 const tree=parse(body,{sourceCodeLocationInfo:true})
 const tags={},classes={},ids=[],refs=[],forms=[],scripts=[],styles=[],svgTags={},sections=[],headingCounts={},inlineHandlers={},frameworkAttrs={},links=[]
 function walk(n,depth=0,inSvg=false){
  const tag=n.tagName,a=Object.fromEntries((n.attrs??[]).map(x=>[x.name,x.value])),loc=n.sourceCodeLocation
  if(tag){count(tags,tag);if(inSvg||tag==='svg')count(svgTags,tag)
   for(const c of (a.class??'').split(/\s+/))if(safeName(c))count(classes,c)
   if(safeName(a.id))ids.push(a.id)
   for(const key of Object.keys(a)){if(/^on[a-z]+$/.test(key))count(inlineHandlers,key);if(/^(data-(react|wf|framer|vue|svelte|astro|next|nuxt)|ng-|x-data|hx-)/.test(key))count(frameworkAttrs,key)}
   if(['section','header','footer','main','nav','article','aside'].includes(tag)||/^h[1-6]$/.test(tag)){if(/^h[1-6]$/.test(tag))count(headingCounts,tag);sections.push({tag,id:safeName(a.id)?a.id:undefined,classes:(a.class??'').split(/\s+/).filter(safeName),depth,line:loc?.startLine})}
   for(const k of ['src','href','poster']){const ref=reference(a[k]);if(ref){refs.push({tag,attribute:k,...ref});if(tag==='a'&&k==='href')links.push(ref)}}
   if(tag==='form')forms.push({method:a.method??'get',hasAction:!!a.action,inputs:(function inputs(x){return [...(x.tagName==='input'?[{type:x.attrs.find(a=>a.name==='type')?.value??'text',required:x.attrs.some(a=>a.name==='required')}]:[]),...(x.childNodes??[]).flatMap(inputs)]})(n)})
   if(tag==='script'){const b=(n.childNodes??[]).map(x=>x.value??'').join('');scripts.push({type:a.type??'classic',src:reference(a.src),line:loc?.startLine,analysis:!a.src&&(!a.type||['module','text/javascript','application/javascript'].includes(a.type))?analyzeJS(b,id+'#script'+scripts.length):undefined,inlineBytes:Buffer.byteLength(b)})}
   if(tag==='style'){const b=(n.childNodes??[]).map(x=>x.value??'').join('');styles.push(analyzeCSS(b,id+'#style'+styles.length))}
  }
  for(const child of n.childNodes??[])walk(child,depth+(tag?1:0),inSvg||tag==='svg')
  if(n.content)walk(n.content,depth+1,inSvg)
 }
 walk(tree)
 return {id,tags,classes:top(classes),ids:[...new Set(ids)],refs,forms,scripts,styles,svgTags,sections,headingCounts,inlineHandlers,frameworkAttrs,links}
}
export function analyzeSitemap(body){
 const paths=[]
 for(const m of body.matchAll(/<loc(?:\s[^>]*)?>([^<]+)<\/loc>/g)){const ref=reference(m[1].trim().replace(/&amp;/g,'&'));if(ref)paths.push(ref)}
 return {locations:paths}
}
