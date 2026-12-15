// Local defensive lifecycle adapter. Original promise callbacks remain unverified.
// Observed source: playClip resets currentTime and calls play().then(...).catch(finish).
// Generation token and disposal semantics are local engineering decisions, not recovered source.
export type MediaPort={currentTime:number;play:()=>Promise<void>;pause:()=>void}
export type Phase='idle'|'starting'|'playing'|'disposed'
export class MediaSession{
 private epoch=0
 private active:MediaPort|null=null
 private phase:Phase='idle'
 get state(){return this.phase}
 async start(media:MediaPort){
  if(this.phase==='disposed')return false
  this.stop();const token=++this.epoch;this.active=media;this.phase='starting'
  try{
   media.currentTime=0;await media.play()
   if(token!==this.epoch){if(this.active!==media)media.pause();return false}
   this.phase='playing';return true
  }catch{
   if(token===this.epoch)this.stop()
   return false
  }
 }
 stop(){if(this.phase==='disposed')return;this.epoch++;const old=this.active;this.active=null;this.phase='idle';old?.pause()}
 dispose(){if(this.phase==='disposed')return;this.stop();this.phase='disposed'}
}
