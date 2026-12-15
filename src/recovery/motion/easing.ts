// Mathematical definition of GSAP power2.out (cubic ease-out), not an extracted original function.
export function cubicOut(t:number){const u=Math.max(0,Math.min(1,t));return 1-(1-u)**3}
export function sampleCubicOut(seconds:number,duration:number){if(!Number.isFinite(duration)||duration<=0)throw new RangeError('positive duration required');return cubicOut(seconds/duration)}
