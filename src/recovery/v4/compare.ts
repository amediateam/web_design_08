import {gsap} from 'gsap'
import data from './fixtures.json'
import {degreesToRadians,springStep,phonePush,powerEase,trackProgress,type Vec3} from './math'
const vector=(a:number[])=>{if(a.length!==3)throw new Error('fixture vector length');return a as unknown as Vec3}
export function compareOracle(){
 let rad=0,spring=0,phone=0,timeline=0,maxRad=0,maxSpring=0,maxPhone=0,maxTimeline=0,maxTiming=0
 for(const f of data.rad){maxRad=Math.max(maxRad,Math.abs(degreesToRadians(f.input)-f.output));rad++}
 for(const f of data.spring){
  const [x,v,target,dt]=f.input as [number[],number[],number[],number]
  const out=springStep(vector(x),vector(v),vector(target),dt)
  for(let i=0;i<3;i++){maxSpring=Math.max(maxSpring,Math.abs(out.position[i]-f.position[i]),Math.abs(out.velocity[i]-f.velocity[i]));spring+=2}
 }
 for(const f of data.phone){
  const c=f.camera?{position:vector(f.camera.position),lookAt:vector(f.camera.lookAt)}:null
  const out=phonePush(f.distance,c)
  for(let i=0;i<3;i++){maxPhone=Math.max(maxPhone,Math.abs(out[i]-f.output[i]));phone++}
 }
 for(const f of data.timeline){
  // Normalized synthetic target; only the observed position, duration and easing are transferred.
  const obj={value:0},tl=gsap.timeline({paused:true})
  try{
   tl.fromTo(obj,{value:0},{value:1,duration:f.duration,ease:f.ease,immediateRender:false},f.start)
   const child=tl.getChildren(false,true,false)[0]
   maxTiming=Math.max(maxTiming,Math.abs(child.startTime()-f.start),Math.abs(child.duration()-f.duration))
   for(let i=0;i<=20;i++){
    const t=(f.start+f.duration)*i/20
    tl.time(t,false)
    const want=powerEase(trackProgress(t,f.start,f.duration),f.ease)
    maxTimeline=Math.max(maxTimeline,Math.abs(obj.value-want));timeline++
   }
  }finally{tl.kill()}
 }
 return {rad,spring,phone,timeline,maxRad,maxSpring,maxPhone,maxTimeline,maxTiming}
}
