import data from './reveal-data.json'
// Piecewise-linear interpolation of archived document coordinates. No original curve or model inferred.
export function revealAt(scroll:number,index:number){
 if(!Number.isFinite(scroll)||!Number.isInteger(index)||index<0||index>1)throw Error('invalid reveal input')
 const s=data.samples
 if(scroll<=s[0].scroll)return s[0].canvases[index]
 for(let i=1;i<s.length;i++)if(scroll<=s[i].scroll){
  const a=s[i-1],b=s[i],t=(scroll-a.scroll)/(b.scroll-a.scroll),p=a.canvases[index],q=b.canvases[index]
  return {x:p.x+(q.x-p.x)*t,documentY:p.documentY+(q.documentY-p.documentY)*t,w:p.w+(q.w-p.w)*t,h:p.h+(q.h-p.h)*t}
 }
 return s[s.length-1].canvases[index]
}
