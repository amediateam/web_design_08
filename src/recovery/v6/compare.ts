import {Euler,Quaternion,Vector3,Matrix4,PerspectiveCamera} from 'three'
import {applyPose,transformedBounds,frameFactor,frameStep,type Pose} from './transform'
import {MediaSession,type MediaPort} from './media'
import type {Vec3} from '../v4/math'
import type {CameraFixture} from '../v5/geometry'
const v=(a:Vec3)=>new Vector3(...a)
const q=(a:Vec3)=>new Quaternion().setFromEuler(new Euler(...a,'XYZ'))
const matrix=(p:Pose)=>new Matrix4().compose(v(p.position),q(p.rotation),v(p.scale))
export function compareV6(){
 let poseChecks=0,poseMax=0,meshChecks=0,meshMax=0,frameChecks=0,frameMax=0
 const compare=(a:readonly number[],b:readonly number[],kind:'pose'|'mesh'|'frame')=>{a.forEach((x,i)=>{const e=Math.abs(x-b[i]);if(kind==='pose'){poseChecks++;poseMax=Math.max(poseMax,e)}else if(kind==='mesh'){meshChecks++;meshMax=Math.max(meshMax,e)}else{frameChecks++;frameMax=Math.max(frameMax,e)}})}
 for(let i=0;i<81;i++){
  const p:Pose={position:[i%7/10,-i%5/10,i%3/10],rotation:[i/30,-i/40,i/50],scale:[1+i%3/4,1+i%4/5,1+i%5/6]}
  const lift:Vec3=[(i%3-1)/5,(i%5-2)/7,(i%7-3)/9],axis:Vec3=i%2?[0,1,0]:[1,0,0],angle=(i-40)/17
  const got=applyPose(p,lift,{axis,angle}),want=q(p.rotation).multiply(new Quaternion().setFromAxisAngle(v(axis),angle))
  compare(got.position,v(p.position).add(v(lift)).toArray(),'pose');compare(got.quaternion,want.toArray(),'pose')
  const hit:Pose={position:[0.1,-0.2,0.05],rotation:[0.1,i/100,-0.1],scale:[1,0.8,1.2]}
  const c:CameraFixture={position:[2,3,7],lookAt:[0,0,0],aspect:[0.5,1,2][i%3]},cam=new PerspectiveCamera(35,c.aspect,0.1,100)
  cam.position.copy(v(c.position));cam.lookAt(v(c.lookAt));cam.updateMatrixWorld(true)
  const min:Vec3=[-0.4,-0.5,-0.1],max:Vec3=[0.4,0.5,0.1]
  for(const child of [null,hit]){
   const mat=matrix(p);if(child)mat.multiply(matrix(child))
   const pts=Array.from({length:8},(_,j)=>new Vector3(j&1?max[0]:min[0],j&2?max[1]:min[1],j&4?max[2]:min[2]).applyMatrix4(mat).project(cam))
   const b=transformedBounds(min,max,p,child,c)
   compare([b.minx,b.maxx,b.miny,b.maxy],[Math.min(...pts.map(x=>x.x)),Math.max(...pts.map(x=>x.x)),Math.min(...pts.map(x=>x.y)),Math.max(...pts.map(x=>x.y))],'mesh')
   const pad=0.9, cx=0.3,colNDC=-0.2
   const symmetric=Math.max(b.maxx,-b.minx,b.maxy,-b.miny)/pad
   const asymmetric=Math.max((b.maxx-cx)/(pad-cx),(cx-b.minx)/(cx-colNDC),b.maxy/pad,-b.miny/pad)
   compare([frameFactor(b,pad),frameFactor(b,pad,{cx,colNDC})],[symmetric,asymmetric],'frame')
   for(const k of [symmetric,asymmetric])compare(frameStep(c.position,k),v(c.position).multiplyScalar(k>1.001?k:1).toArray(),'frame')
  }
 }
 return {poseChecks,poseMax,meshChecks,meshMax,frameChecks,frameMax}
}
export async function compareMedia(){
 let checks=0
 const verify=(ok:boolean)=>{if(!ok)throw Error('media lifecycle assertion '+checks);checks++}
 function deferred(){let resolve!:()=>void,reject!:()=>void;const promise=new Promise<void>((a,b)=>{resolve=a;reject=b});let pauses=0;const port:MediaPort={currentTime:7,play:()=>promise,pause:()=>{pauses++}};return {port,resolve,reject,get pauses(){return pauses}}}
 const s=new MediaSession(),a=deferred(),b=deferred()
 const pa=s.start(a.port);verify(s.state==='starting');verify(a.port.currentTime===0)
 const pb=s.start(b.port);verify(a.pauses===1);a.resolve();verify(await pa===false);verify(s.state==='starting')
 b.resolve();verify(await pb===true);verify(s.state==='playing');s.stop();verify(b.pauses===1);verify(s.state==='idle')
 const c=deferred(),pc=s.start(c.port);c.reject();verify(await pc===false);verify(s.state==='idle')
 const d=deferred(),pd=s.start(d.port);s.dispose();d.resolve();verify(await pd===false);verify(s.state==='disposed');verify(await s.start(d.port)===false)
 return {mediaChecks:checks}
}
