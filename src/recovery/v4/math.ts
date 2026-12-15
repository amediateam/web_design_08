// Independent reimplementation from V4 AST observations. No original runtime or assets.
export type Vec3=readonly [number,number,number]
export const SPRING=Object.freeze({omega:3.2,zeta:0.85})
export const degreesToRadians=(degrees:number)=>degrees*Math.PI/180
export function springStep(x:Vec3,v:Vec3,target:Vec3,dt:number){
 if(!Number.isFinite(dt)||dt<0||![...x,...v,...target].every(Number.isFinite))throw new RangeError('finite input and nonnegative dt required')
 const k=SPRING.omega*SPRING.omega*dt
 const attenuation=Math.max(0,1-2*SPRING.zeta*SPRING.omega*dt)
 const velocity:[number,number,number]=[0,0,0],position:[number,number,number]=[0,0,0]
 for(let i=0;i<3;i++){velocity[i]=(v[i]+(target[i]-x[i])*k)*attenuation;position[i]=x[i]+velocity[i]*dt}
 return {position,velocity}
}
export function phonePush(distance:number,camera:{position:Vec3;lookAt:Vec3}|null):Vec3{
 if(!camera)return [0,0,0]
 const d=camera.lookAt.map((p,i)=>p-camera.position[i]) as [number,number,number]
 const len=Math.hypot(...d)
 if(!len||!Number.isFinite(distance))throw new RangeError('degenerate camera or distance')
 return [d[0]/len*distance,d[1]/len*distance,d[2]/len*distance]
}
export function powerEase(t:number,ease:string){
 const m=/^power([1-4])\.(in|out|inOut)$/.exec(ease)
 if(!m)throw new RangeError('unsupported easing')
 const p=Math.max(0,Math.min(1,t)),exponent=Number(m[1])+1
 if(m[2]==='in')return p**exponent
 if(m[2]==='out')return 1-(1-p)**exponent
 return p<0.5?(2*p)**exponent/2:1-(2*(1-p))**exponent/2
}
export function trackProgress(time:number,start:number,duration:number){
 if(duration<=0)throw new RangeError('duration must be positive')
 return Math.max(0,Math.min(1,(time-start)/duration))
}
export function scrollBounds(top:number,height:number,viewport:number,end:'center center'|'bottom top'){
 return {start:top-viewport,end:end==='center center'?top+height/2-viewport/2:top+height}
}
export function scrollProgress(scroll:number,start:number,end:number){return trackProgress(scroll,start,end-start)}
