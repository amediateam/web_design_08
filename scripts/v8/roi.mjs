import {metrics} from '../v7/metrics.mjs'
export function crop(im,rect){
 const [x,y,w,h]=rect
 if(!rect.every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>im.width||y+h>im.height)throw Error('invalid ROI')
 const data=new Uint8Array(w*h*4)
 for(let j=0;j<h;j++)data.set(im.data.subarray(((y+j)*im.width+x)*4,((y+j)*im.width+x+w)*4),j*w*4)
 return {width:w,height:h,data}
}
// Independent mode per image: RGB quantized to 8-level bins; mode color centroid.
// This is a foreground proxy, not segmentation or a semantic object detector.
function mask(im){
 const a=im.data,w=im.width,h=im.height,hist=new Map()
 for(let i=0;i<a.length;i+=4){const k=(a[i]>>3)*1024+(a[i+1]>>3)*32+(a[i+2]>>3),v=hist.get(k)??[0,0,0,0];v[0]++;v[1]+=a[i];v[2]+=a[i+1];v[3]+=a[i+2];hist.set(k,v)}
 let mode=[0,0,0,0];for(const v of hist.values())if(v[0]>mode[0])mode=v
 const bg=mode.slice(1).map(x=>x/mode[0]),fg=new Uint8Array(w*h),edge=new Uint8Array(w*h)
 let minx=w,miny=h,maxx=-1,maxy=-1,count=0,edges=0
 const dist=(i,j)=>Math.max(Math.abs(a[i]-a[j]),Math.abs(a[i+1]-a[j+1]),Math.abs(a[i+2]-a[j+2]))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=y*w+x,i=k*4
  if(Math.max(...bg.map((b,c)=>Math.abs(a[i+c]-b)))>=24){fg[k]=1;count++;minx=Math.min(minx,x);miny=Math.min(miny,y);maxx=Math.max(maxx,x);maxy=Math.max(maxy,y)}
  if((x+1<w&&dist(i,i+4)>=24)||(y+1<h&&dist(i,i+w*4)>=24)){edge[k]=1;edges++}
 }
 return {fg,edge,count,edges,bg,bbox:count?[minx,miny,maxx+1,maxy+1]:null}
}
function overlap(a,b){let na=0,nb=0,n=0;for(let i=0;i<a.length;i++){na+=a[i];nb+=b[i];n+=a[i]&&b[i]}return {reference:na,candidate:nb,intersection:n,recall:na?n/na:null,precision:nb?n/nb:0}}
export function compareROI(a,b){
 if(a.width!==b.width||a.height!==b.height)throw Error('ROI dimension mismatch')
 const x=mask(a),y=mask(b),m=metrics(a.data,b.data,a.width,a.height),fg=overlap(x.fg,y.fg),edge=overlap(x.edge,y.edge)
 let abs=0,changed=0,union=0
 for(let i=0;i<x.fg.length;i++)if(x.fg[i]||y.fg[i]){union++;let d=0;for(let k=0;k<3;k++)d+=Math.abs(a.data[i*4+k]-b.data[i*4+k]);abs+=d;changed+=d!==0}
 return {...m,fg,edge,foregroundMAE:union?abs/(union*3*255):null,foregroundChanged:union?changed/union:null,referenceBBox:x.bbox,candidateBBox:y.bbox,bboxError:x.bbox&&y.bbox?Math.max(...x.bbox.map((v,i)=>Math.abs(v-y.bbox[i]))):null,referenceBackground:x.bg,candidateBackground:y.bg}
}
export function parity(m,kind,t){
 if(kind!=='content'||m.fg.reference<32||m.edge.reference<16)return {status:'HOLD_NO_FOREGROUND',failed:[]}
 const checks={ssim:m.ssim>=t.ssim,mae:m.mae<=t.mae,changed:m.changedPixelFraction<=t.changed,foregroundRecall:m.fg.recall>=t.foregroundRecall,foregroundPrecision:m.fg.precision>=t.foregroundPrecision,edgeRecall:m.edge.recall>=t.edgeRecall,edgePrecision:m.edge.precision>=t.edgePrecision,bbox:m.bboxError!==null&&m.bboxError<=t.bboxError,foregroundMAE:m.foregroundMAE!==null&&m.foregroundMAE<=t.mae,foregroundChanged:m.foregroundChanged!==null&&m.foregroundChanged<=t.changed}
 const failed=Object.keys(checks).filter(k=>!checks[k])
 return {status:failed.length?'FAIL_VISUAL':'PASS_PIXEL_PROXY_GEOMETRY_HOLD',failed}
}
export function regression(before,after){
 const bad=[]
 const high=(k,a,b)=>{if(!Number.isFinite(a)||!Number.isFinite(b)||b<a-1e-9)bad.push(k)}
 const low=(k,a,b)=>{if(!Number.isFinite(a)||!Number.isFinite(b)||b>a+1e-9)bad.push(k)}
 for(const k of ['ssim'])high(k,before[k],after[k])
 for(const k of ['mae','changedPixelFraction'])low(k,before[k],after[k])
 for(const k of ['foregroundMAE','foregroundChanged','bboxError'])if(before[k]!==null)low(k,before[k],after[k])
 for(const k of ['fg','edge'])for(const q of ['recall','precision'])if(before[k][q]!==null)high(k+'.'+q,before[k][q],after[k][q])
 return bad
}
