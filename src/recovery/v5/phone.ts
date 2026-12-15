// Guard decisions observed at source lines 1822,1893,1954–1963,1995–2011.
// These functions describe decisions only, not a complete media lifecycle or state machine.
export type TapInput={screen:boolean;hasTap:boolean;clipRun:boolean;tapTimeline:boolean;hasClip:boolean;overlayReady:boolean}
export type TapDecision='ignore'|'dismiss-clip'|'close-overlay'|'play-clip'|'wait-overlay'|'open-overlay'
export function tapDecision(s:TapInput):TapDecision{
 if(!s.screen||!s.hasTap)return 'ignore'
 if(s.clipRun)return 'dismiss-clip'
 if(s.tapTimeline)return 'close-overlay'
 if(s.hasClip)return 'play-clip'
 if(!s.overlayReady)return 'wait-overlay'
 return 'open-overlay'
}
export type ShowInput={screen:boolean;previousIdx:number;nextIdx:number;stepExists:boolean}
export function showDecision(s:ShowInput):'ignore'|'settle-jump'|'settle-missing-step'|'animate-adjacent'{
 if(!s.screen||s.nextIdx===s.previousIdx)return 'ignore'
 if(Math.abs(s.nextIdx-s.previousIdx)>1)return 'settle-jump'
 if(!s.stepExists)return 'settle-missing-step'
 return 'animate-adjacent'
}
export function canPaintClip(videoExists:boolean,readyState:number,screenReady:boolean){return videoExists&&readyState>=2&&screenReady}
export function canPlayClip(videoExists:boolean){return videoExists}
