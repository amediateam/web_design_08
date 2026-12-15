import type {Vec3} from '../v4/math'
import {projectedBounds,type CameraFixture} from '../v5/geometry'
export type Quaternion=readonly [number,number,number,number]
export type Pose={position:Vec3;rotation:Vec3;scale:Vec3}
export type Bounds={minx:number;maxx:number;miny:number;maxy:number}
export const add=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export function multiply(a:Quaternion,b:Quaternion):Quaternion{
 const [x,y,z,w]=a,[X,Y,Z,W]=b
 return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z]
}
export function axisAngle(axis:Vec3,angle:number):Quaternion{
 if(Math.abs(Math.hypot(...axis)-1)>1e-10)throw Error('normalized axis required')
 const s=Math.sin(angle/2);return [axis[0]*s,axis[1]*s,axis[2]*s,Math.cos(angle/2)]
}
// Default Three.js XYZ Euler order, explicit fixture input.
export function eulerXYZ(r:Vec3):Quaternion{
 return multiply(multiply(axisAngle([1,0,0],r[0]),axisAngle([0,1,0],r[1])),axisAngle([0,0,1],r[2]))
}
// AST applyPoses lines 842–864: translation plus lift, Euler then local quaternion multiplication.
export function applyPose(p:Pose,lift:Vec3,flip?:{axis:Vec3;angle:number}){
 const q=eulerXYZ(p.rotation)
 return {position:add(p.position,lift),quaternion:flip&&flip.angle!==0?multiply(q,axisAngle(flip.axis,flip.angle)):q,scale:p.scale}
}
export function transformPoint(p:Vec3,pose:Pose):Vec3{
 const q=eulerXYZ(pose.rotation),v:Quaternion=[p[0]*pose.scale[0],p[1]*pose.scale[1],p[2]*pose.scale[2],0]
 const a=multiply(multiply(q,v),[-q[0],-q[1],-q[2],q[3]])
 return add([a[0],a[1],a[2]],pose.position)
}
// AST restBounds lines 169–183: root pose matrix * optional hitObj local matrix.
export function transformedBounds(min:Vec3,max:Vec3,root:Pose,hit:Pose|null,camera:CameraFixture):Bounds{
 const corners=Array.from({length:8},(_,i):Vec3=>[i&1?max[0]:min[0],i&2?max[1]:min[1],i&4?max[2]:min[2]])
 const p=corners.map(v=>transformPoint(hit?transformPoint(v,hit):v,root))
 const [minx,maxx,miny,maxy]=projectedBounds(p,camera)
 return {minx,maxx,miny,maxy}
}
// Static reframe expressions at 258 and 289. Original pad, layout and loop state remain inputs.
export function frameFactor(b:Bounds,pad:number,column?:{cx:number;colNDC:number}){
 if(!(pad>0))throw Error('positive pad required')
 if(column&&(!(pad>column.cx)||!(column.cx>column.colNDC)))throw Error('invalid column framing')
 return Math.max(column?(b.maxx-column.cx)/(pad-column.cx):b.maxx/pad,column?(column.cx-b.minx)/(column.cx-column.colNDC):-b.minx/pad,b.maxy/pad,-b.miny/pad)
}
export function frameStep(position:Vec3,k:number):Vec3{
 if(!Number.isFinite(k))throw Error('nonfinite factor')
 return k<=1.001?position:[position[0]*k,position[1]*k,position[2]*k]
}
