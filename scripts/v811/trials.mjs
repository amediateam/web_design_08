import {trials as prior} from '../v810/trials.mjs'
// Original card sampled silhouette: lower edge approx (85,62) -> (306,100).
// Its left/right edges are near vertical. Skew rather than rotating entire card.
// Background fit on unoccluded left/right margins: angle ~160 degrees,
// estimated endpoints rounded to whole RGB, not a screenshot texture.
const color=prior.color810
const skew=`.v89-context .v87-card-art div{transform:skewY(10deg);left:59px;top:116px}`
const gradient=`.v89-context .v87-card-art{background:linear-gradient(160deg,#f2f3f6,#fbd5d6)}`
export const experimentModes=['shape811','gradient811','glyph811']
export const trials={
 shape811:color+skew,
 gradient811:color+skew+gradient,
 glyph811:color+`
.v89-context .v87-benefits article:nth-child(1) h3{letter-spacing:-.85px}
.v89-context .v87-benefits article:nth-child(1) p{font-size:15.8px;letter-spacing:-.04px}
.v89-context .v87-benefits article:nth-child(2) h3{letter-spacing:-1.2px}
.v89-context .v87-benefits article:nth-child(2) p{font-size:15.8px;letter-spacing:-.04px;color:#353535}
.v89-context .v84-intro p span{letter-spacing:.15px;color:transparent;background-image:linear-gradient(90deg,#707070,#f8f8f8 94%)}
`
}
// Coarse optical cross-sections. Green-dominant region is a color proxy,
// not a semantic alpha mask or claim of original 3D geometry.
export function cardGeometry(im){
 const probes=[]
 for(const y of [0,10,50,60,65,80,100]){
  let first=null,last=null,count=0
  for(let x=24;x<366;x++){const i=(y*im.width+x)*4,[r,g,b]=im.data.subarray(i,i+3);if(g-r>=8&&g-b>=5){if(first===null)first=x;last=x;count++}}
  probes.push({y,first,last,count})
 }
 const samples=[]
 for(const y of [0,65,100,150])for(const x of [28,40,64,345,355]){const i=(y*im.width+x)*4;samples.push({x,y,rgb:Array.from(im.data.subarray(i,i+3))})}
 return {probes,samples}
}
// Diagnostic split only: preserve whole-ROI exact RGB gate, including notice.
export function splitRGB(a,b,originY){
 const out={inkOverlapChanged:0,extraInk:0,missingInk:0,backgroundChanged:0,noticeRowsChanged:0,total:0}
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
  const i=(y*a.width+x)*4,ra=a.data.subarray(i,i+3),rb=b.data.subarray(i,i+3)
  if(ra.every((v,k)=>v===rb[k]))continue
  out.total++
  if(y+originY>=827){out.noticeRowsChanged++;continue}
  const ia=Math.max(...ra)<248,ib=Math.max(...rb)<248
  out[ia&&ib?'inkOverlapChanged':ia?'missingInk':ib?'extraInk':'backgroundChanged']++
 }
 return out
}
