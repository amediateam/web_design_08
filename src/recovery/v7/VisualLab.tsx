import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {selectProfile,TOKENS} from './layout'
import Wireframe from './Wireframe'
import './visual.css'
const size=()=>({width:window.innerWidth,height:window.innerHeight})
export default function VisualLab(){
 const [viewport,setViewport]=useState(size),[wire,setWire]=useState(false)
 useEffect(()=>{const cb=()=>setViewport(size());window.addEventListener('resize',cb);return()=>window.removeEventListener('resize',cb)},[])
 const {p,exact,sx,sy}=selectProfile(viewport.width,viewport.height),mobile=p.width===390
 const d=p.sections,y=(n:number)=>n*sy,rect=(r:{x:number;y:number;w:number;h:number})=>({left:r.x*sx,top:y(r.y),width:r.w*sx,height:y(r.h)})
 return <main className={'v7-layout '+(mobile?'v7-mobile':'v7-desktop')} style={{height:y(p.scrollHeight),background:TOKENS.background,color:TOKENS.ink}} data-profile={exact?'measured':'extrapolated'}>
 <header className="v7-header"><Link to="/">Recovery preview</Link><button type="button" onClick={()=>setWire(!wire)}>{wire?'Stop fixture':'Motion fixture'}</button></header>
 <div className="v7-hero-stage" style={{height:y(p.heroRelease+p.height)}}>
  <section id="hero-story" className="v7-hero" style={{height:viewport.height}}>
   <Wireframe width={viewport.width} height={viewport.height} enabled={wire}/>
   <div className="v7-copy" style={mobile?{left:24*sx,top:y(TOKENS.mobileH1.y),width:342*sx}:undefined}>
    <h1 style={mobile?{fontSize:54*sx,lineHeight:'1',letterSpacing:-2.16*sx,fontWeight:600}:undefined}>Hold and spend<br/>separately.</h1><p>Independent geometry preview</p>
   </div>
  </section>
 </div>
 {(['hold','spend'] as const).map((id,i)=>{
  const r=d[id],end=i===0?d.spend.y:d.why.y
  return <div key={id} className="v7-account-stage" style={{position:'absolute',top:y(r.y),left:0,width:'100%',height:y(end-r.y)}}>
   <section id={id} className="v7-account" style={{height:y(r.h),top:y(mobile&&id==='spend'?0:p.accountPinTop),background:i===0?TOKENS.vault:TOKENS.smart}}>
    <h2>{i===0?'Vault':'Smart Account'}</h2><p>Account presentation geometry · original media HOLD</p>
    {<canvas width={p.canvases[i+1].width} height={p.canvases[i+1].height} className="v7-reveal-canvas" style={mobile?{display:"none"}:{width:p.canvases[i+1].w*sx,height:y(p.canvases[i+1].h)}} aria-label="Unrecovered reveal canvas"/>}
   </section>
  </div>
 })}
 {(['why','how','join'] as const).map(id=><section id={id} key={id} className="v7-region" style={rect(d[id])}><h2>{id==='why'?'Benefits':id==='how'?'Technology':'Registration unavailable'}</h2><p>{id==='join'?'No data is collected.':'Content and media not recovered.'}</p>{id==='why'&&<canvas aria-label="Unrecovered benefits canvas" width={p.canvases[3].width} height={p.canvases[3].height} style={{position:'absolute',pointerEvents:'none',left:(p.canvases[3].x-d.why.x)*sx,top:y(p.canvases[3].y-d.why.y),width:p.canvases[3].w*sx,height:y(p.canvases[3].h)}}/>}</section>)}
 <section id="partners" hidden/>
 <footer className="v7-footer" style={{top:y(d.join.y+d.join.h)}}><p>Independent recovery laboratory · {exact?'measured viewport':'extrapolated viewport'}</p><Link to="/__recovery/runtime">Evidence laboratory</Link></footer>
 </main>
}
