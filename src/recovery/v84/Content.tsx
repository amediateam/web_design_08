import {Link} from 'react-router-dom'
export type ContentMode='control'|'tech'|'tech-mark'|'mobile-story'
export function contentMode(s:string):ContentMode{
 const x=new URLSearchParams(s).get('content')
 return x==='tech'||x==='tech-mark'||x==='mobile-story'?x:'control'
}
export function OpticalMark(){return <Link to="/" className="v84-optical-mark" aria-label="Tara independent recovery preview">Tara</Link>}
// Visible fragments transcribed from archived desktop terminal screenshot. Incomplete copy and
// unseen card details are not claimed as recovered; no financial operation or data collection.
const cards=[
 ['Two-account model','Daily use. Non-custodial vault for total ownership.'],
 ['Network transfers','L2s, Solana and Tron. Fast, cheap, reliable.'],
 ['Balance concept','Balance. Your money grows all the time.'],
 ['Network fees','No separate gas balance to keep topped up.']
]
export function TechCards(){return <div className="v84-tech-row" aria-label="Archived technology card excerpts">{cards.map(([title,copy])=><article key={title}><h3>{title}</h3><p>{copy}</p></article>)}</div>}
export const storyProgress=(scroll:number)=>Math.max(0,Math.min(1,(scroll-844)/(1410-844)))
// Local phase interpolation, not original timeline. Two measured endpoint states.
export function MobileStory({scroll}:{scroll:number}){
 const t=storyProgress(scroll)
 return <div className="v84-story">
  <div className="v84-start" style={{opacity:1-t}} aria-hidden={t===1}>
   <h1>Money on<br/>your side</h1>
   <p>Hold everything. Spend anywhere.</p>
   <div className="v84-cta"><span>Enter your email</span><button disabled type="button">Join waitlist</button></div>
  </div>
  <div className="v84-intro" style={{opacity:t}} aria-hidden={t===0}>
   <div className="v84-icons" aria-label="Independent illustrations of a vault and payment card">
    <div className="v84-vault"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="3" width="42" height="42" rx="5"/><circle cx="24" cy="24" r="5"/>{[[14,14],[34,14],[14,34],[34,34]].map(([x,y],i)=><g key={i}><line x1="24" y1="24" x2={x} y2={y}/><circle cx={x} cy={y} r="1.5"/></g>)}</svg></div>
    <div className="v84-card-icon"><svg viewBox="0 0 52 42" aria-hidden="true"><rect x="3" y="5" width="46" height="33" rx="4"/><path d="M3 17H49"/></svg></div>
   </div>
   <p>Tara gives you two accounts<br/><span>in the app</span></p>
  </div>
 </div>
}
