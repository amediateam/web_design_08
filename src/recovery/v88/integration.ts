export type IntegrationMode='control'|'desktop'|'combined'|'context'
export function integrationMode(search:string):IntegrationMode{
 const mode=new URLSearchParams(search).get('integration')
 return mode==='desktop'||mode==='combined'||mode==='context'?mode:'control'
}
// Restrict accepted measurement claims to the two exact profiles.
// No interpolation of component geometry into unmeasured viewports.
export function integrationFlags(mode:IntegrationMode,exact:boolean,mobile:boolean){
 const join=exact&&mode!=='control'&&(!mobile||mode!=='desktop')
 return {join,story:join&&mobile,context:join&&mobile&&mode==='context'}
}
