// Mandatory gate independent of experiment ranking. Fail closed on missing evidence.
export function mandatoryGates(reports,ids){
 const failures=[]
 for(const mode of ['control','desktop','chain']){
  const rs=reports.filter(r=>r.mode===mode)
  if(rs.length!==1){failures.push(mode+':missing/duplicate');continue}
  const r=rs[0],want=mode==='control'?'PASS_CONTROL':'PASS_ISOLATED_NONREGRESSION'
  if(r.decision!==want||r.records.length!==51||new Set(r.records.map(x=>x.id)).size!==51||ids.some(id=>!r.records.some(x=>x.id===id))||r.records.some(x=>x.regressions.length))failures.push(mode+':ROI')
  const frameIds=['desktop','mobile'].flatMap(label=>Array.from({length:6},(_,i)=>label+'-'+i))
  if(r.boundaries.length!==12||new Set(r.boundaries.map(x=>x.frame)).size!==12||frameIds.some(id=>!r.boundaries.some(x=>x.frame===id))||r.boundaries.some(x=>x.outside!==0||x.geometryErrors.length))failures.push(mode+':boundary')
  for(const b of r.boundaries){
   if(mode==='control'&&b.frozenRGB!==0||mode==='desktop'&&(b.frame.startsWith('mobile')?b.frozenRGB!==0:b.acceptedDesktopRGB!==0)||mode==='chain'&&(b.acceptedChainRGB!==0||b.frame.startsWith('desktop')&&b.acceptedDesktopRGB!==0))failures.push(mode+':RGB:'+b.frame)
  }
  if(mode!=='control'&&(r.headerPreservation.length!==6||r.headerPreservation.some(x=>x.againstV85.length)))failures.push(mode+':header')
  if(mode==='chain'&&(!r.chainCheck||r.chainCheck.regressions.length||r.chainCheck.geometry.length!==4||r.chainCheck.geometry.some((v,i)=>!Number.isFinite(v)||Math.abs(v-[24,377,342,342][i])>0.015625)))failures.push('chain:geometry/metrics')
 }
 return {pass:failures.length===0,failures,protectedModes:['control','desktop','chain']}
}
function modal(im){
 const bins=new Map(),a=im.data
 for(let i=0;i<a.length;i+=4){const k=(a[i]>>3)*1024+(a[i+1]>>3)*32+(a[i+2]>>3),v=bins.get(k)??[0,0,0,0];v[0]++;for(let j=0;j<3;j++)v[j+1]+=a[i+j];bins.set(k,v)}
 let m=[0,0,0,0];for(const v of bins.values())if(v[0]>m[0])m=v
 return m.slice(1).map(x=>x/m[0])
}
export function diagnosticMask(a,b,box){
 if(a.width!==b.width||a.height!==b.height)throw Error('dimensions')
 const refBg=modal(a),candidateBg=modal(b),rows=[]
 const dist=(im,i,bg)=>Math.max(...bg.map((v,j)=>Math.abs(im.data[i+j]-v)))
 for(const threshold of [16,24,32])for(const shared of [false,true]){
  let reference=0,candidate=0,missing=0,inside=0,extra=0
  for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
   const i=(y*a.width+x)*4,ra=dist(a,i,refBg)>=threshold,rb=dist(b,i,shared?refBg:candidateBg)>=threshold
   reference+=ra;candidate+=rb;missing+=ra&&!rb;extra+=rb&&!ra
   if(ra&&!rb&&box&&x>=box[0]&&x<box[0]+box[2]&&y>=box[1]&&y<box[1]+box[3])inside++
  }rows.push({threshold,shared,reference,candidate,missing,inside,outside:missing-inside,extra})
 }
 return {refBg,candidateBg,rows}
}
// Diagnostic dark ink rows only; full ROI gate remains unchanged.
export function inkRows(im,originY){
 const result=[];let run=null
 for(let y=0;y<im.height&&originY+y<827;y++){
  let n=0,x0=im.width,x1=-1
  for(let x=0;x<im.width;x++){const i=(y*im.width+x)*4;if(Math.max(im.data[i],im.data[i+1],im.data[i+2])<100){n++;x0=Math.min(x,x0);x1=Math.max(x,x1)}}
  if(n){if(!run)run={top:y+originY,bottom:y+originY,left:x0,right:x1,count:0};run.bottom=y+originY;run.left=Math.min(run.left,x0);run.right=Math.max(run.right,x1);run.count+=n}else if(run){result.push(run);run=null}
 }
 if(run)result.push(run);return result
}
