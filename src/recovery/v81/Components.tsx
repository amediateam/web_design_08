// Isolated opt-in approximations, not accepted components. No original images, fonts or account data.
import {Link} from 'react-router-dom'
export type Mode='control'|'header'|'hero'|'devices'|'accounts'
export function experimentMode(search:string):Mode{
 const v=new URLSearchParams(search).get('experiment')
 return v==='header'||v==='hero'||v==='devices'||v==='accounts'?v:'control'
}
export function HeaderExperiment({scroll,mobile}:{scroll:number;mobile:boolean}){
 return <header className="v7-header v81-header"><Link to="/" aria-label="Independent Tara recovery preview">Tara</Link>{scroll>(mobile?844:900)&&<button type="button" disabled>Join</button>}</header>
}
export function HeroExperiment({mobile}:{mobile:boolean}){
 return <div className={'v81-hero-copy '+(mobile?'v81-copy-mobile':'')}><h1>Money on<br/>your side</h1><p>Hold everything. Spend anywhere.</p><div className="v81-waitlist" aria-label="Registration disabled in independent preview"><span>Enter your email</span><button type="button" disabled>Join waitlist</button></div></div>
}
export function DeviceExperiment({mobile}:{mobile:boolean}){
 return <div className={'v81-devices '+(mobile?'v81-devices-mobile':'')} aria-label="Synthetic device silhouettes, not original media"><div className="v81-phone"><span className="v81-notch"/><div className="v81-device-body"><b>Preview</b><div/><div/><div/><div/></div></div><div className="v81-card"><i/><b>Preview</b></div></div>
}
export function AccountExperiment({index,mobile}:{index:number;mobile:boolean}){
 return <div className={'v81-account-copy '+(mobile?'v81-account-mobile':'')}><span>{index?'Spend everywhere':'Hold everything'}</span><h2>{index?'Smart Account':'Vault'}</h2><p>Independent account preview · media unavailable</p></div>
}
