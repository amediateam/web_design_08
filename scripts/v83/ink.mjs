export function darkMask(im,rect,threshold=80){
 const [x,y,w,h]=rect;if(!rect.every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>im.width||y+h>im.height)throw Error('bad ink ROI')
 const bits=new Uint8Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=((y+j)*im.width+x+i)*4;bits[j*w+i]=Math.max(im.data[k],im.data[k+1],im.data[k+2])<threshold?1:0}
 return {w,h,bits}
}
export function intersect(ms){
 if(!ms.length||ms.some(m=>m.w!==ms[0].w||m.h!==ms[0].h))throw Error('mask dimensions')
 const {w,h}=ms[0];return {w,h,bits:Uint8Array.from(ms[0].bits,(_,i)=>ms.every(m=>m.bits[i])?1:0)}
}
export function bounds(m){
 let x0=m.w,y0=m.h,x1=0,y1=0,count=0;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.bits[y*m.w+x]){count++;x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x+1,x1);y1=Math.max(y+1,y1)}
 return {count,bbox:count?[x0,y0,x1,y1]:null}
}
export function match(a,b){
 if(a.w!==b.w||a.h!==b.h)throw Error('mask dimensions')
 let n=0,p=0,hit=0;for(let i=0;i<a.bits.length;i++){n+=a.bits[i];p+=b.bits[i];hit+=a.bits[i]*b.bits[i]}
 return {reference:n,candidate:p,intersection:hit,recall:n?hit/n:null,precision:p?hit/p:null,iou:n+p-hit?hit/(n+p-hit):null,referenceBBox:bounds(a).bbox,candidateBBox:bounds(b).bbox}
}
export function diff(a,b,rect,allowed=[]){
 if(a.width!==b.width||a.height!==b.height)throw Error('frame dimensions')
 const [l,t,w,h]=rect??[0,0,a.width,a.height];let count=0,outside=0,x0=a.width,y0=a.height,x1=0,y1=0,spill=[]
 for(let y=t;y<t+h;y++)for(let x=l;x<l+w;x++){const i=(y*a.width+x)*4;if(a.data[i]===b.data[i]&&a.data[i+1]===b.data[i+1]&&a.data[i+2]===b.data[i+2])continue
 count++;x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x+1,x1);y1=Math.max(y+1,y1)
 if(!allowed.some(([u,v,p,q])=>x>=Math.floor(u)-2&&x<Math.ceil(u+p)+2&&y>=Math.floor(v)-2&&y<Math.ceil(v+q)+2)){outside++;if(spill.length<128)spill.push([x,y])}
 }
 return {count,bbox:count?[x0,y0,x1,y1]:null,outside,spill}
}
export function rows(m){
 const groups=[];let start=-1
 for(let y=0;y<=m.h;y++){const has=y<m.h&&m.bits.subarray(y*m.w,(y+1)*m.w).some(Boolean);if(has&&start<0)start=y;if(!has&&start>=0){const b=bounds({w:m.w,h:y-start,bits:m.bits.subarray(start*m.w,y*m.w)});groups.push({start,end:y,count:b.count,bbox:[b.bbox[0],start,b.bbox[2],y]});start=-1}}
 return groups
}
