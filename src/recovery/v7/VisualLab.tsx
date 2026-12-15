import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {selectProfile,TOKENS} from './layout'
import Wireframe from './Wireframe'
import './visual.css'
import {revealAt} from '../v81/reveal'
import {HeaderExperiment,HeroExperiment,DeviceExperiment,AccountExperiment,experimentMode} from '../v81/Components'
import '../v81/experiments.css'
import {IsolationWordmark,IsolationTitle,isolationMode} from '../v82/Isolation'
import '../v82/isolation.css'
import {contentMode,TechCards,MobileStory,OpticalMark} from '../v84/Content'
import '../v84/content.css'
import {semanticMode,SemanticJoin} from '../v85/Semantic'
import '../v85/semantic.css'
import {ContextBenefits} from '../v87/ContextBenefits'
import '../v87/context.css'
import {integrationMode,integrationFlags} from '../v88/integration'
import '../v88/integration.css'
import {isolationV89,profileV89} from '../v89/profile'
import {ChainMedia,MeasuredBenefits} from '../v89/Components'
import '../v89/mobile.css'
import '../v813/protected.css'
// A bounded interpolation between observed endpoints, not reconstructed source animation.
export const benefitsShift=(scroll:number,mobile:boolean)=>{const [a,b]=mobile?[7051,10576]:[12878,17170];return -24*Math.max(0,Math.min(1,(scroll-a)/(b-a)))}
const size=()=>({width:window.innerWidth,height:window.innerHeight})
export default function VisualLab(){
 const [viewport,setViewport]=useState(size),[wire,setWire]=useState(false),[scroll,setScroll]=useState(()=>window.scrollY)
 useEffect(()=>{const cb=()=>setViewport(size());window.addEventListener('resize',cb);return()=>window.removeEventListener('resize',cb)},[])
 useEffect(()=>{const cb=()=>setScroll(window.scrollY);window.addEventListener('scroll',cb,{passive:true});cb();return()=>window.removeEventListener('scroll',cb)},[])
 const {p,exact,sx,sy}=selectProfile(viewport.width,viewport.height),mobile=p.width===390
 const mode=experimentMode(window.location.search), isolation=mode==='control'?isolationMode(window.location.search):'control'
 const content=mode==='control'&&isolation==='control'?contentMode(window.location.search):'control'
 const semantic=content==='control'&&mode==='control'&&isolation==='control'?semanticMode(window.location.search):'control'
 const integration=semantic==='control'&&content==='control'&&mode==='control'&&isolation==='control'?integrationMode(window.location.search):'control'
 const trial=integration==='control'&&semantic==='control'&&content==='control'&&mode==='control'&&isolation==='control'?isolationV89(window.location.search):'control'
 const isolated=profileV89(trial,exact,mobile)
 const flags=integrationFlags(isolated.integration??integration,exact,mobile)
 const semanticTech=semantic==='join'||semantic==='join-white'||flags.join
 const semanticMobile=semantic==='mobile-colors'||semantic==='mobile-copy'||flags.story
 const d=p.sections,y=(n:number)=>n*sy,rect=(r:{x:number;y:number;w:number;h:number})=>({left:r.x*sx,top:y(r.y),width:r.w*sx,height:y(r.h)})
 return <main className={'v7-layout '+(mobile?'v7-mobile':'v7-desktop')+(semantic==='control'?'':' v85-'+semantic)+(flags.join?' v88-join':'')+(flags.story?' v85-mobile-copy':'')+(flags.context||isolated.context?' v88-context':'')+(isolated.chain?' v89-chain':'')+(isolated.context?' v89-context':'')+(isolated.copy?' v89-copy':'')+(trial==='protected813'&&exact&&mobile?' v813-protected':'')} style={{height:y(p.scrollHeight),background:TOKENS.background,color:TOKENS.ink}} data-profile={exact?'measured':'extrapolated'}>
 {mode==='header'?<HeaderExperiment scroll={scroll} mobile={mobile}/>:<header className="v7-header">{content==='tech-mark'||semanticTech?<OpticalMark/>:<IsolationWordmark mode={isolation}/>}{semanticTech?<SemanticJoin scroll={scroll/sy} mobile={mobile}/>:<button type="button" onClick={()=>setWire(!wire)}>{wire?'Stop fixture':'Motion fixture'}</button>}</header>}
 <div className="v7-hero-stage" style={{height:y(p.heroRelease+p.height)}}>
  <section id="hero-story" className="v7-hero" style={{height:viewport.height}}>
   <Wireframe width={viewport.width} height={viewport.height} enabled={wire}/>
   {mobile&&(content==='mobile-story'||semanticMobile)?<MobileStory scroll={scroll/sy}/>:mode==='hero'?<HeroExperiment mobile={mobile}/>:<div className="v7-copy" style={mobile?{left:24*sx,top:y(TOKENS.mobileH1.y),width:342*sx}:undefined}>
    <h1 className={mobile&&isolation.startsWith("title-")?"v82-title":undefined} style={mobile?{fontSize:54*sx,lineHeight:'1',letterSpacing:-2.16*sx,fontWeight:600}:undefined}><IsolationTitle mode={isolation} mobile={mobile}/></h1><p>Independent geometry preview</p>
   </div>}
   {mode==='devices'&&<DeviceExperiment mobile={mobile}/>}
  </section>
 </div>
 {(['hold','spend'] as const).map((id,i)=>{
  const r=d[id],end=i===0?d.spend.y:d.why.y,pose=revealAt(scroll/sy,i)
  return <div key={id} className="v7-account-stage" style={{position:'absolute',top:y(r.y),left:0,width:'100%',height:y(end-r.y)}}>
   <section id={id} className="v7-account" style={{height:y(r.h),top:y(mobile&&id==='spend'?0:p.accountPinTop),background:i===0?TOKENS.vault:TOKENS.smart}}>
    {mode==='accounts'?<AccountExperiment index={i} mobile={mobile}/>:<><h2>{i===0?'Vault':'Smart Account'}</h2><p>Account presentation geometry · original media HOLD</p></>}
   </section>
   <canvas width={p.canvases[i+1].width} height={p.canvases[i+1].height} className="v7-reveal-canvas" style={mobile?{display:"none"}:{position:'absolute',left:pose.x*sx,top:y(pose.documentY-r.y),width:p.canvases[i+1].w*sx,height:y(p.canvases[i+1].h)}} aria-label="Unrecovered reveal canvas"/>
  </div>
 })}
 <section id="why" className="v7-region" style={rect(d.why)}><h2>Benefits</h2><p>Content and media not recovered.</p>{(flags.context||mobile&&semantic==='join'&&new URLSearchParams(window.location.search).get('context')==='benefits')&&<ContextBenefits/>}{isolated.chain&&<div className="v89-chain-position"><ChainMedia/></div>}{isolated.context&&<MeasuredBenefits/>}</section>
 {/* Absolute document-space canvas: avoids the padded, clipped section containing-block discrepancy. No media pixels. */}
 <canvas aria-label="Unrecovered benefits canvas" width={p.canvases[3].width} height={p.canvases[3].height} style={{position:'absolute',pointerEvents:'none',left:p.canvases[3].x*sx,top:y(p.canvases[3].y)+y(benefitsShift(scroll/sy,mobile)),width:p.canvases[3].w*sx,height:y(p.canvases[3].h)}}/>
 {/* Desktop terminal checkpoint requires a 1179px containment extension. This is a fitted model, not original motion. */}
 {!mobile?<div style={{position:'absolute',left:d.how.x*sx,top:y(d.how.y),width:d.how.w*sx,height:y(d.how.h+1179)}}><section id="how" className="v7-region" style={{position:'sticky',top:0,width:'100%',height:y(d.how.h)}}><h2>Technology</h2><p>Content and media not recovered.</p>{(content==='tech'||content==='tech-mark'||semanticTech)&&<TechCards/>}</section></div>:<section id="how" className="v7-region" style={rect(d.how)}><h2>Technology</h2><p>Content and media not recovered.</p></section>}
 <section id="join" className="v7-region" style={rect(d.join)}><h2>Registration unavailable</h2><p>No data is collected.</p></section>
 <section id="partners" hidden/>
 <footer className="v7-footer" style={{top:y(d.join.y+d.join.h)}}><p>Independent recovery laboratory · {exact?'measured viewport':'extrapolated viewport'}</p><Link to="/__recovery/runtime">Evidence laboratory</Link></footer>
 </main>
}
