import {Link} from 'react-router-dom'
export type IsolationMode='control'|'mark-natural'|'mark-wide'|'title-natural'|'title-wide'
export function isolationMode(search:string):IsolationMode{
 const x=new URLSearchParams(search).get('isolation')
 return x==='mark-natural'||x==='mark-wide'||x==='title-natural'||x==='title-wide'?x:'control'
}
// The experiment changes a single semantic element, never the CTA or container.
export function IsolationWordmark({mode}:{mode:IsolationMode}){
 const active=mode.startsWith('mark-')
 return <Link to="/" className={active?'v82-mark '+mode:undefined} aria-label={active?'Tara independent recovery preview':undefined}>{active?'Tara':'Recovery preview'}</Link>
}
export function IsolationTitle({mode,mobile}:{mode:IsolationMode;mobile:boolean}){
 return mobile&&mode.startsWith('title-')?<span className={'v82-title-ink '+mode}>Money on<br/>your side</span>:<>Hold and spend<br/>separately.</>
}
