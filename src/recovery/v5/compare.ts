import {PerspectiveCamera,Vector3} from 'three'
import {gsap} from 'gsap'
import fixtures from './fixtures.json'
import evidence from './static-evidence.json'
import {flipLift,projectedBounds,type CameraFixture} from './geometry'
import type {Vec3} from '../v4/math'
import {tapDecision,showDecision,canPaintClip,canPlayClip,type TapInput} from './phone'
import {timelinePosition,type OffsetInputs} from './timeline'
type Expr={n?:number;s?:string;b?:boolean|Expr;id?:string;prop?:string;of?:Expr;index?:Expr;op?:string;a?:Expr;unary?:string;arg?:Expr;if?:Expr;yes?:Expr;no?:Expr;call?:Expr;args?:Expr[]}
type Guard={line:number;condition:Expr;thenReturns:boolean}
const vec=(v:number[]):Vec3=>{if(v.length!==3)throw Error('bad vector');return v as unknown as Vec3}
function evalExpr(x:Expr,env:Record<string,unknown>):unknown{
 if('n'in x)return x.n;if('s'in x)return x.s;if(typeof x.b==='boolean')return x.b
 if(x.id){if(!Object.hasOwn(env,x.id))throw Error('unknown input '+x.id);return env[x.id]}
 if(x.prop!==undefined){const a=evalExpr(x.of!,env);if(!a||typeof a!=='object'||!Object.hasOwn(a,x.prop))throw Error('unknown field');return (a as Record<string,unknown>)[x.prop]}
 if(x.index){const a=evalExpr(x.of!,env),i=evalExpr(x.index,env);if(!Array.isArray(a)||typeof i!=='number')throw Error('invalid index');return a[i]}
 if(x.unary==='!')return !evalExpr(x.arg!,env)
 if(x.if)return evalExpr(x.if,env)?evalExpr(x.yes!,env):evalExpr(x.no!,env)
 if(x.call){
  if(x.call.id==='ready')return Boolean(evalExpr(x.args![0],env))
  if(x.call.prop==='abs'&&x.call.of?.id==='Math')return Math.abs(Number(evalExpr(x.args![0],env)))
  throw Error('unsupported call')
 }
 if(x.op){const a=evalExpr(x.a!,env);if(x.op==='||')return a||evalExpr(x.b as unknown as Expr,env)
 if(x.op==='&&')return a&&evalExpr(x.b as unknown as Expr,env)
 const b=evalExpr(x.b as unknown as Expr,env)
 switch(x.op){case '===':return a===b;case '<':return Number(a)<Number(b);case '>':return Number(a)>Number(b);case '+':return Number(a)+Number(b);case '-':return Number(a)-Number(b)}
 }
 throw Error('unsupported expression')
}
const guards=(name:string)=>{const f=evidence.phone.find(f=>f.name===name);if(!f)throw Error('missing phone evidence');return f.guards as unknown as Guard[]}
function guardLine(name:string,env:Record<string,unknown>){for(const g of guards(name)){if(!g.thenReturns)throw Error('unhandled branch');if(evalExpr(g.condition,env))return g.line}return 0}
export function compareV5(){
 let flipChecks=0,flipMax=0,phoneChecks=0,phoneMismatch=0,timelineChecks=0,timelineMismatch=0,timingMax=0,boundsChecks=0,boundsMax=0
 for(const f of fixtures.samples){
  const input=f.input,c=input.camera?{position:vec(input.camera.position),lookAt:vec(input.camera.lookAt),aspect:input.camera.aspect}:null
  const r=flipLift(input.args[0],vec(input.cardPose??[0,0,0]),c)
  const want=[f.output.x,f.output.y,f.output.z]
  for(let k=0;k<3;k++){flipMax=Math.max(flipMax,Math.abs(r[k]-want[k]));flipChecks++}
 }
 const bools=[false,true]
 const equal=(a:unknown,b:unknown)=>{phoneChecks++;if(a!==b)phoneMismatch++}
 const tapByLine:Record<number,string>={1954:'ignore',1955:'dismiss-clip',1956:'close-overlay',1959:'play-clip',1963:'wait-overlay',0:'open-overlay'}
 for(let i=0;i<64;i++){
  const v=Array.from({length:6},(_,j)=>!!(i&(1<<j)))
  const s:TapInput={screen:v[0],hasTap:v[1],clipRun:v[2],tapTimeline:v[3],hasClip:v[4],overlayReady:v[5]}
  const env={screen:s.screen,TAPS:[s.hasTap?{}:null],shownIdx:0,clipRun:s.clipRun,tapTl:s.tapTimeline,step:{clip:s.hasClip,over:s.overlayReady}}
  equal(tapDecision(s),tapByLine[guardLine('tapScreen',env)])
 }
 const showByLine:Record<number,string>={1995:'ignore',2005:'settle-jump',2011:'settle-missing-step',0:'animate-adjacent'}
 for(const screen of bools)for(const previousIdx of [0,1,2])for(const nextIdx of [0,1,2,3])for(const stepExists of bools){
  equal(showDecision({screen,previousIdx,nextIdx,stepExists}),showByLine[guardLine('showScreen',{screen,shownIdx:previousIdx,i:nextIdx,previousIdx,step:stepExists})])
 }
 for(const videoExists of bools)for(const readyState of [0,1,2,3,4])for(const screenReady of bools)equal(canPaintClip(videoExists,readyState,screenReady),guardLine('paintClipFrame',{v:videoExists?{readyState}:null,SCREENS:[screenReady],at:0})===0)
 for(const v of bools)equal(canPlayClip(v),guardLine('playClip',{v})===0)
 for(const r of evidence.positions.filter(x=>x.status==='HOLD_DYNAMIC')){
  for(let i=0;i<9;i++){
   const p:OffsetInputs={back:i/10,INTRO_SHIFT:i/8,at:i/5,IN:0.4,HOLD:0.7,i:i-4}
   const expected=evalExpr(r.expression as unknown as Expr,p),actual=timelinePosition(r.line,r.method,p)
   timelineChecks++;if(actual!==expected)timelineMismatch++
   const tl=gsap.timeline({paused:true}),a={x:0},b={x:0}
   try{tl.to(a,{x:1,duration:0.4},0.25);tl.to(b,{x:1,duration:0.2},actual);const last=tl.getChildren(false,true,false).find(t=>t instanceof gsap.core.Tween && t.targets().includes(b));if(!last)throw Error('missing fixture tween');const want=actual==='>'?0.65:actual;timingMax=Math.max(timingMax,Math.abs(last.startTime()-want));timelineChecks++}finally{tl.kill()}
  }
 }
 for(const aspect of [0.5,1,2])for(const position of [[0,0,5],[2,3,6],[-4,2,5]]){
  const c:CameraFixture={position:vec(position),lookAt:[0,0,0],aspect},camera=new PerspectiveCamera(35,aspect,0.1,100)
  camera.position.fromArray(position);camera.lookAt(0,0,0);camera.updateMatrixWorld(true)
  for(const center of [[0,0,0],[0.5,0.2,-0.3],[-0.4,0.6,0.5]]){
   const corners:Vec3[]=Array.from({length:8},(_,i)=>[center[0]+(i&1?0.7:-0.7),center[1]+(i&2?0.4:-0.4),center[2]+(i&4?0.1:-0.1)])
   const p=corners.map(v=>new Vector3(...v).project(camera)),want=[Math.min(...p.map(v=>v.x)),Math.max(...p.map(v=>v.x)),Math.min(...p.map(v=>v.y)),Math.max(...p.map(v=>v.y))]
   const r=projectedBounds(corners,c);for(let k=0;k<4;k++){boundsChecks++;boundsMax=Math.max(boundsMax,Math.abs(want[k]-r[k]))}
  }
 }
 return {flipChecks,flipMax,phoneChecks,phoneMismatch,timelineChecks,timelineMismatch,timingMax,boundsChecks,boundsMax}
}
