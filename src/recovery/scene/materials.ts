import {MeshPhysicalMaterial,MeshBasicMaterial,DirectionalLight} from 'three'
import {CARD,LIGHT,OVERLAY} from './constants'
export function createEvidenceMaterials(){
 const face=new MeshPhysicalMaterial({roughness:CARD.roughness,metalness:CARD.metalness,transparent:true})
 const edge=new MeshPhysicalMaterial({roughness:CARD.roughness,metalness:CARD.metalness,color:CARD.edgeColor})
 const overlay=new MeshBasicMaterial(OVERLAY)
 return {face,edge,overlay,dispose(){face.dispose();edge.dispose();overlay.dispose()}}
}
export function createEvidenceLights(){return [new DirectionalLight(LIGHT.color,LIGHT.key),new DirectionalLight(LIGHT.color,LIGHT.fill)] as const}
