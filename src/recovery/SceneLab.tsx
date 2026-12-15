import {useEffect,useRef,useState} from 'react'
import {BoxGeometry,Mesh,Scene,Vector3,WebGLRenderer} from 'three'
import {gsap} from 'gsap'
import {Link} from 'react-router-dom'
import {createEvidenceCamera,projectedNdc} from './scene/camera'
import {createEvidenceMaterials,createEvidenceLights} from './scene/materials'
import {DisposalScope} from './scene/lifecycle'
import {CAMERA,CARD,LIGHT,TIMING} from './scene/constants'
import {cubicOut} from './motion/easing'
type Report={projectionChecks:number;maxProjectionError:number;easingChecks:number;maxEasingError:number;camera:number[];lights:number[];material:number[];cleanupChecks:number}
export function compare():Report{
 let projectionChecks=0,maxProjectionError=0,easingChecks=0,maxEasingError=0
 for(const aspect of [0.5,1,1.5,2,3]){const camera=createEvidenceCamera(aspect);camera.updateMatrixWorld();for(const z of [-0.2,-1,-3,-10,-50])for(const x of [-1,-0.2,0,0.2,1])for(const y of [-0.6,0,0.6]){const p=new Vector3(x,y,z).project(camera),q=projectedNdc(x,y,z,aspect);maxProjectionError=Math.max(maxProjectionError,Math.abs(p.x-q.x),Math.abs(p.y-q.y));projectionChecks+=2}}
 const ease=gsap.parseEase('power2.out')
 for(const duration of [TIMING.introA,TIMING.introB,TIMING.tapA,TIMING.tapB,TIMING.exit]){const obj={value:0};const tween=gsap.to(obj,{value:1,duration,ease:'power2.out',paused:true});try{for(let i=0;i<=20;i++){const t=i/20;tween.time(t*duration);maxEasingError=Math.max(maxEasingError,Math.abs(obj.value-cubicOut(t)),Math.abs(ease(t)-cubicOut(t)));easingChecks+=2}}finally{tween.kill()}}
 const camera=createEvidenceCamera(),lights=createEvidenceLights(),m=createEvidenceMaterials(),scope=new DisposalScope();let cleanupChecks=0;scope.add(()=>cleanupChecks++);scope.add(()=>cleanupChecks++);scope.dispose();scope.dispose();scope.add(()=>cleanupChecks++)
 try{return {projectionChecks,maxProjectionError,easingChecks,maxEasingError,camera:[camera.fov,camera.aspect,camera.near,camera.far],lights:lights.map(x=>x.intensity),material:[m.edge.roughness,m.edge.metalness,m.edge.color.getHex(),m.overlay.opacity],cleanupChecks}}finally{m.dispose();lights.forEach(l=>l.dispose())}
}
export default function SceneLab(){
 const canvas=useRef<HTMLCanvasElement>(null);const [report]=useState(compare);const [status,setStatus]=useState('not started');const [active,setActive]=useState(false)
 useEffect(()=>{if(!active||!canvas.current)return;const scope=new DisposalScope();try{
 const renderer=new WebGLRenderer({canvas:canvas.current,alpha:true,antialias:true});scope.add(()=>renderer.dispose());renderer.setSize(320,240,false)
 const scene=new Scene(),camera=createEvidenceCamera(320/240);camera.position.set(0,0,5);const material=createEvidenceMaterials();scope.add(material.dispose);const geom=new BoxGeometry(2,1.2,0.06);scope.add(()=>geom.dispose())
 const mesh=new Mesh(geom,material.edge);scene.add(mesh);const lights=createEvidenceLights();lights[0].position.set(2,3,4);lights[1].position.set(-2,1,3);lights.forEach(l=>{scene.add(l);scope.add(()=>l.dispose())})
 // Geometry, camera position and light position are synthetic fixtures, NOT original measurements.
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 if(reduced)renderer.render(scene,camera);else{let frame=0;const render=()=>{mesh.rotation.y+=0.005;renderer.render(scene,camera);frame=requestAnimationFrame(render)};frame=requestAnimationFrame(render);scope.add(()=>cancelAnimationFrame(frame))}
 setStatus('synthetic renderer ready')
 }catch{scope.dispose();setStatus('WebGL unavailable; static comparison remains available')}
 return ()=>scope.dispose()
 },[active])
 return <main className="shell section"><Link to="/">Back</Link><h1>Scene evidence lab</h1><p>Local synthetic fixture. No original artwork, motion or runtime parity claimed.</p><button onClick={()=>{setActive(!active);if(active)setStatus('stopped')}}>{active?'Stop renderer':'Start synthetic renderer'}</button><p role="status">{status}</p><canvas ref={canvas} width={320} height={240} style={{maxWidth:'100%',background:'#dbe0db'}} aria-label="Synthetic card fixture"/><pre data-testid="scene-report" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(report,null,2)}</pre><p>Static camera FOV {CAMERA.fov}; material roughness {CARD.roughness}; light {LIGHT.key} / {LIGHT.fill}.</p></main>
}
