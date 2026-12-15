import {useEffect,useRef} from 'react'
import {springStep,type Vec3} from '../v4/math'
import {flipLift,projectPoint,type CameraFixture} from '../v5/geometry'
import {transformPoint,applyPose,type Pose} from '../v6/transform'
// Explicit synthetic fixture. Uses verified mathematical submodules; no original mesh/pose trajectory.
export default function Wireframe({width,height,enabled}:{width:number;height:number;enabled:boolean}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas?.getContext('2d');if(!canvas||!ctx)return
  ctx.clearRect(0,0,width,height);if(!enabled)return
  const camera:CameraFixture={position:[0,0,5],lookAt:[0,0,0],aspect:width/height}
  const pose:Pose={position:[0.5,0,0],rotation:[0.15,-0.3,0.1],scale:[1,1,1]}
  let x:Vec3=[0,0,0],v:Vec3=[0,0,0],raf=0,last=0
  const goal=flipLift(0.2,pose.position,camera),corners:Vec3[]=[[-0.6,-0.4,0],[0.6,-0.4,0],[0.6,0.4,0],[-0.6,0.4,0]]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const render=(now:number)=>{
   const dt=last?Math.min((now-last)/1000,1/30):1/60;last=now
   if(reduced)x=goal;else{const a=springStep(x,v,goal,dt);x=a.position;v=a.velocity}
   const applied=applyPose(pose,x)
   const pts=corners.map(p=>projectPoint(transformPoint(p,{...pose,position:applied.position}),camera))
   ctx.clearRect(0,0,width,height);ctx.strokeStyle='#52685c';ctx.lineWidth=2;ctx.beginPath();pts.forEach(([a,b],i)=>{const px=(a+1)*width/2,py=(1-b)*height/2;if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py)});ctx.closePath();ctx.stroke()
   if(!reduced)raf=requestAnimationFrame(render)
  }
  raf=requestAnimationFrame(render);return ()=>{cancelAnimationFrame(raf);ctx.clearRect(0,0,width,height)}
 },[width,height,enabled])
 return <canvas id="scene-canvas" ref={ref} width={width} height={height} aria-label="Synthetic motion fixture, not original scene" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}/>
}
