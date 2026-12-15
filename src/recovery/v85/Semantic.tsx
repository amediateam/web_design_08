export type SemanticMode='control'|'join'|'join-white'|'mobile-colors'|'mobile-copy'
export function semanticMode(s:string):SemanticMode{
 const x=new URLSearchParams(s).get('semantic')
 return x==='join'||x==='join-white'||x==='mobile-colors'||x==='mobile-copy'?x:'control'
}
// Original sampled initial state hides the Join action; later sampled states show it.
// The transition threshold is an independent local hypothesis, not recovered timing.
export function SemanticJoin({scroll,mobile}:{scroll:number;mobile:boolean}){
 return <button type="button" disabled aria-label="Join (registration unavailable in recovery preview)" className="v85-join-action" style={{visibility:scroll>(mobile?844:900)?'visible':'hidden'}}>Join</button>
}
