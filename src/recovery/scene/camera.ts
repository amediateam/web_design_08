import {PerspectiveCamera} from 'three'
import {CAMERA} from './constants'
export function createEvidenceCamera(aspect=CAMERA.aspect as number){
 if(!Number.isFinite(aspect)||aspect<=0)throw new RangeError('positive aspect required')
 return new PerspectiveCamera(CAMERA.fov,aspect,CAMERA.near,CAMERA.far)
}
// Independent projection calculation for comparison with the Three.js camera.
export function projectedNdc(x:number,y:number,z:number,aspect:number){
 if(!Number.isFinite(aspect)||aspect<=0||!Number.isFinite(z)||z>=0)throw new RangeError('invalid projection input')
 const t=Math.tan(CAMERA.fov*Math.PI/360)
 return {x:x/(-z*t*aspect),y:y/(-z*t)}
}
