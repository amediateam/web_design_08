import {useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {compareOracle} from './compare'
import {scrollBounds,scrollProgress} from './math'
import data from './fixtures.json'
gsap.registerPlugin(ScrollTrigger)
type Report=ReturnType<typeof compareOracle>&{scrollChecks:number;maxScrollError:number;maxScrollBoundsError:number}
export default function OracleLab(){
 const scroller=useRef<HTMLDivElement>(null),target=useRef<HTMLDivElement>(null)
 const [report,setReport]=useState<Report|null>(null),[failure,setFailure]=useState('')
 useEffect(()=>{
  const sc=scroller.current,el=target.current;if(!sc||!el)return
  let scrollChecks=0,maxScrollError=0,maxScrollBoundsError=0
  const compare=async()=>{
   const r=compareOracle()
   for(const f of data.scroll){
    if(f.end!=='center center'&&f.end!=='bottom top')throw Error('unsupported fixture')
    sc.scrollTop=0
    const st=ScrollTrigger.create({scroller:sc,trigger:el,start:f.start,end:f.end})
    try{
     st.refresh()
     const expected=scrollBounds(el.offsetTop,el.offsetHeight,sc.clientHeight,f.end)
     maxScrollBoundsError=Math.max(maxScrollBoundsError,Math.abs(st.start-expected.start),Math.abs(st.end-expected.end))
     for(let i=0;i<=20;i++){
      if(cancelled)return
      const v=Math.round(expected.start+(expected.end-expected.start)*i/20)
      sc.scrollTop=v
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      if(cancelled)return
      ScrollTrigger.update()
      maxScrollError=Math.max(maxScrollError,Math.abs(st.progress-scrollProgress(sc.scrollTop,expected.start,expected.end)));scrollChecks++
     }
    }finally{st.kill()}
   }
   if(!cancelled)setReport({...r,scrollChecks,maxScrollError,maxScrollBoundsError})
  }
  let cancelled=false
  compare().catch(e=>{if(!cancelled)setFailure(String(e))})
  return ()=>{cancelled=true}
 },[])
 return <main className="shell section"><Link to="/__recovery/scene">Scene laboratory</Link><h1>V4 oracle laboratory</h1><p>Local numeric and synthetic DOM fixtures. Not original runtime parity.</p><div ref={scroller} aria-label="Synthetic scroll fixture" style={{position:'relative',height:200,width:'min(300px,100%)',overflowY:'auto',background:'#e9ece9'}}><div style={{position:'relative',height:1600}}><div ref={target} style={{position:'absolute',top:700,height:200,width:'100%',background:'#a8bbb0'}}>Synthetic target</div></div></div>{failure?<p role="alert">{failure}</p>:report?<pre data-testid="oracle-report" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(report,null,2)}</pre>:<p role="status">Comparing fixtures</p>}</main>
}
