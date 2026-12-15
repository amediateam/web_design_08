// Independent mathematical implementation. Actual scene poses and runtime camera state remain HOLD.
import type {Vec3} from '../v4/math'
export type CameraFixture={position:Vec3;lookAt:Vec3;aspect:number}
export const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const sub=(a:Vec3,b:Vec3):Vec3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const add=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const scale=(a:Vec3,k:number):Vec3=>[a[0]*k,a[1]*k,a[2]*k]
export const cross=(a:Vec3,b:Vec3):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export function normalize(a:Vec3):Vec3{const l=Math.hypot(...a);if(!Number.isFinite(l)||l<1e-12)throw Error('degenerate camera basis');return scale(a,1/l)}
export function basis(c:CameraFixture){const forward=normalize(sub(c.lookAt,c.position)),right=normalize(cross(forward,[0,1,0])),up=cross(right,forward);return {forward,right,up}}
// For standard perspective cameras, centering NDC x while retaining y/depth
// removes the view-right component. Algebraically equivalent without project/unproject.
export function flipLift(distance:number,pose:Vec3,camera:CameraFixture|null):Vec3{
 if(!camera)return [0,0,0]
 if(![distance,...pose,...camera.position,...camera.lookAt,camera.aspect].every(Number.isFinite)||camera.aspect<=0)throw Error('invalid input')
 const {forward,right}=basis(camera),lifted=sub(pose,scale(forward,distance))
 const centered=sub(lifted,scale(right,dot(sub(lifted,camera.position),right)))
 return sub(centered,pose)
}
export function projectPoint(p:Vec3,c:CameraFixture){
 const b=basis(c),r=sub(p,c.position),z=dot(r,b.forward),t=Math.tan(35*Math.PI/360)
 if(z<=0||c.aspect<=0)throw Error('outside supported front-facing fixture domain')
 return [dot(r,b.right)/(z*t*c.aspect),dot(r,b.up)/(z*t)] as const
}
// Only the eight-corner projection subproblem of restBounds, not its actual mesh transforms.
export function projectedBounds(points:readonly Vec3[],c:CameraFixture){
 if(!points.length)throw Error('empty points')
 const xy=points.map(p=>projectPoint(p,c))
 return [Math.min(...xy.map(p=>p[0])),Math.max(...xy.map(p=>p[0])),Math.min(...xy.map(p=>p[1])),Math.max(...xy.map(p=>p[1]))] as const
}
