import {bounds} from '../v83/ink.mjs'
// Optical metrics within central button interior, excluding rounded background corners.
export function joinInk(im,[x,y,w,h]){
 if(x<0||y<0||x+w>im.width||y+h>im.height||w!==58||h!==26)throw Error('join crop')
 const bits=new Uint8Array(w*h);let dark=0,chromatic=0,maxSpread=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=((y+j)*im.width+x+i)*4,a=im.data[k],b=im.data[k+1],c=im.data[k+2],lo=Math.min(a,b,c),hi=Math.max(a,b,c)
 if(hi<35)dark++
 if(j>=3&&j<23&&i>=10&&i<48){if(lo>128)bits[j*w+i]=1;if(hi-lo>8)chromatic++;maxSpread=Math.max(maxSpread,hi-lo)}
 }
 return {...bounds({w,h,bits}),dark,chromatic,maxSpread}
}
const join=(id,rule)=>({id,css:'.v7-header .v85-join-action{'+rule+'}'})
export const joinPresets=[
 join('j1','font-size:13.5px;letter-spacing:.15px;line-height:25px'),
 join('j2','font-size:13px;letter-spacing:.3px;line-height:25px'),
 join('j3','font-size:14px;letter-spacing:.1px;line-height:24px'),
 join('j4','font-size:13px;letter-spacing:.4px;line-height:26px;font-weight:600'),
 join('j5','font-family:"DejaVu Sans",Arial,sans-serif;font-size:13px;letter-spacing:-.2px;line-height:25px'),
 join('j6','font-size:14px;letter-spacing:0;line-height:25px;color:#e8e8e8'),
 join('j7','font-size:13.5px;letter-spacing:.25px;line-height:26px;color:#f0f0f0'),
 join('j8','font-size:13.5px;letter-spacing:.25px;line-height:25px;background:#080808')
]
const copy=(id,rule,fade='')=>({id,css:'.v85-mobile-copy .v84-intro p{'+rule+'}'+(fade?'.v85-mobile-copy .v84-intro p span{background-image:'+fade+'}':'')})
export const copyPresets=[
 copy('c1','top:418px'),
 copy('c2','top:417.5px'),
 copy('c3','top:418px;letter-spacing:0px'),
 copy('c4','top:418px;letter-spacing:.1px'),
 copy('c5','top:418px;font-size:25.8px;letter-spacing:.14px'),
 copy('c6','top:418px;font-size:26px;letter-spacing:.05px','linear-gradient(90deg,#666 0%,#f8f8f8 88%)'),
 copy('c7','top:417px;letter-spacing:.05px','linear-gradient(90deg,#666 0%,#f8f8f8 88%)'),
 copy('c8','top:418px;letter-spacing:.05px','linear-gradient(90deg,#777 0%,#f8f8f8 85%)'),
 copy('c9','top:418px;letter-spacing:.05px','linear-gradient(90deg,#666 0%,#f8f8f8 95%)'),
 copy('c10','top:417.5px;font-size:26.1px;letter-spacing:0px','linear-gradient(90deg,#666,#f8f8f8 90%)'),
 copy('c11','top:418px;font-family:"Liberation Sans",Arial,sans-serif;letter-spacing:.05px'),
 copy('c12','top:417px;letter-spacing:.05px;color:#171717','linear-gradient(90deg,#777,#f8f8f8 90%)')
]
// Lexicographic preregistered selection: fewest strict failures, then mean MAE,
// then exact RGB change fraction. No holdout access; no pixel-derived CSS.
export function rankCandidates(presets,rows){
 return presets.map(p=>{const rs=rows.filter(r=>r.id===p.id);if(!rs.length)throw Error('missing calibration');return {...p,failures:rs.reduce((n,r)=>n+r.regressions.length+(r.preservation?.length??0),0),mae:rs.reduce((n,r)=>n+r.metrics.mae,0)/rs.length,changed:rs.reduce((n,r)=>n+r.metrics.changedPixelFraction,0)/rs.length}}).sort((a,b)=>a.failures-b.failures||a.mae-b.mae||a.changed-b.changed||a.id.localeCompare(b.id))
}
