import {trials as prior,cardGeometry,splitRGB} from '../v811/trials.mjs'
export {cardGeometry,splitRGB}
const base=prior.gradient811
// Archive diagnostics: 74/99 extra fg in x78..87; left optical edge moves right
// 1.5px, right side preserved by reducing the inner card width.
// No per-frame patches, clipping, masking or raster texture.
const edge=`
.v89-context .v87-card-art div{left:60.5px;width:226.5px}
`
// Preserve Glyph811 Chain typography independently, then adjust width around
// the text's leading edge. Previous copy shift diagnostic: -3px optimum on
// archived body crop, but left boundary was already aligned; scale instead.
const chain=`
.v89-context .v87-benefits article:nth-child(2) h3{letter-spacing:-1.2px}
.v89-context .v87-benefits article:nth-child(2) p{font-size:15.8px;letter-spacing:-.04px;color:#353535;transform:scaleX(.982);transform-origin:left center}
`
const text=`
.v89-context .v87-benefits article:nth-child(1) h3{position:relative;left:-1px}
.v89-context .v87-benefits article:nth-child(1) p{left:2px}
.v89-context .v84-intro p span{letter-spacing:.15px;color:transparent;background-image:linear-gradient(90deg,#707070,#f8f8f8 94%);position:relative;left:1px}
`
export const experimentModes=['edge812','chain812','text812']
export const trials={edge812:base+edge,chain812:base+chain,text812:base+edge+chain+text}
// Horizontal error census with the same per-image modal foreground and
// nearest-neighbor edge definition as V8. Diagnostic, not acceptance.
function masks(im){
 const bins=new Map(),a=im.data,w=im.width,h=im.height
 for(let i=0;i<a.length;i+=4){const k=(a[i]>>3)*1024+(a[i+1]>>3)*32+(a[i+2]>>3),v=bins.get(k)??[0,0,0,0];v[0]++;for(let j=0;j<3;j++)v[j+1]+=a[i+j];bins.set(k,v)}
 let m=[0,0,0,0];for(const v of bins.values())if(v[0]>m[0])m=v
 const bg=m.slice(1).map(x=>x/m[0]),fg=[],ed=[]
 const dist=(i,j)=>Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-a[j+k])))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;fg.push(Math.max(...bg.map((v,k)=>Math.abs(a[i+k]-v)))>=24);ed.push((x+1<w&&dist(i,i+4)>=24)||(y+1<h&&dist(i,i+w*4)>=24))}
 return {fg,ed}
}
export function edgeBands(a,b){
 if(a.width!==b.width||a.height!==b.height)throw Error('dimensions')
 const x=masks(a),y=masks(b),bands=[]
 for(let l=0;l<a.width;l+=10){let row={left:l,right:Math.min(l+10,a.width),extraFG:0,missingFG:0,extraEdge:0,missingEdge:0}
 for(let j=0;j<a.height;j++)for(let i=l;i<row.right;i++){const k=j*a.width+i;row.extraFG+=y.fg[k]&&!x.fg[k];row.missingFG+=x.fg[k]&&!y.fg[k];row.extraEdge+=y.ed[k]&&!x.ed[k];row.missingEdge+=x.ed[k]&&!y.ed[k]}
 bands.push(row)}
 return bands
}
