import profiles from './layout.json'
export type Profile=typeof profiles.desktop
export const TOKENS=profiles.tokens
export function selectProfile(width:number,height:number){
 const p=width<=860?profiles.mobile:profiles.desktop
 const exact=width===p.width&&height===p.height
 return {p,exact,sx:width/p.width,sy:height/p.height}
}
// A sticky layout fitted to observed checkpoint geometry, not the original timeline.
// Exact transition timings and responsive interpolation outside the two measured viewports remain HOLD.
export function heroTop(scrollY:number,release:number){return Math.min(0,release-scrollY)}
export function stickyTop(scrollY:number,start:number,end:number,height:number,top:number){
 return Math.min(Math.max(start-scrollY,top),end-scrollY-height)
}
