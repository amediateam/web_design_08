export type MobileIsolation='control'|'chain'|'context89'|'copy89'|'protected813'
export function isolationV89(search:string):MobileIsolation{
 const x=new URLSearchParams(search).get('mobileIsolation')
 return x==='chain'||x==='context89'||x==='copy89'||x==='protected813'?x:'control'
}
export function profileV89(mode:MobileIsolation,exact:boolean,mobile:boolean){
 const active=exact&&mode!=='control'
 return {integration:active?(mode==='chain'?'desktop':'combined') as 'desktop'|'combined':null,chain:active&&mobile&&mode==='chain',context:active&&mobile&&(mode==='context89'||mode==='protected813'),copy:active&&mobile&&mode==='copy89'}
}
