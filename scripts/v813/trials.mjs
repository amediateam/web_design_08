import {regression} from '../v8/roi.mjs'
export const protectedIds=["desktop-0-header","desktop-1-header","desktop-1-join","desktop-2-header","desktop-2-join","desktop-3-header","desktop-3-join","desktop-4-header","desktop-4-join","desktop-5-header","desktop-5-join","mobile-0-header","mobile-1-header","mobile-1-join","mobile-2-header","mobile-2-join","mobile-3-header","mobile-3-join","mobile-4-header","mobile-4-join","mobile-5-header","mobile-5-join","desktop-0-hero-typography","desktop-0-hero-cta","desktop-0-card","desktop-0-phone","desktop-1-intro-icons","desktop-1-intro-copy","desktop-2-vault-title","desktop-2-vault-phone","desktop-2-vault-copy","desktop-3-smart-title","desktop-3-smart-phone","desktop-4-benefits-media","desktop-4-benefits-copy","desktop-5-footer-cta","desktop-5-footer-artwork","mobile-0-hero-typography","mobile-0-hero-cta","mobile-0-card","mobile-0-phone","mobile-1-intro-icons","mobile-2-vault-field","mobile-3-smart-title","mobile-4-chain-media","mobile-4-chain-copy","mobile-5-technology-card","mobile-5-footer-cta","mobile-5-footer-artwork"]
export const experimentModes=['base813','benefits813','intro813','combined813']
const scope='.v813-protected.v89-context'
const benefits=(id,left,tracking,heading='-1px')=>({id,css:scope+' .v87-benefits article:first-child h3{left:'+heading+'}'+scope+' .v87-benefits article:first-child p{left:'+left+'px}'+tracking.map((t,i)=>scope+' .v87-benefits article:first-child p .v813-line:nth-of-type('+(i+1)+'){letter-spacing:'+t+'px}').join('')})
const intro=(id,left,top,tracking,fade)=>({id,css:scope+' .v84-intro p{left:'+left+'px;top:'+top+'px;letter-spacing:'+tracking+'px}'+scope+' .v84-intro p span{left:0px;background-image:linear-gradient(90deg,#707070,#f8f8f8 '+fade+'%)}'})
export const presets={
 benefits:[benefits('b1',0,[-.30,.04,.11]),benefits('b2',0,[-.26,.02,.10],'0px'),benefits('b3',0,[-.34,.06,.14]),benefits('b4',1,[-.28,.03,.12]),benefits('b5',0,[-.30,.04,.11],'-.5px'),benefits('b6',0,[-.30,.04,.11],'0px')],
 intro:[intro('i1',29,418,.05,94),intro('i2',29.5,418,.025,94),intro('i3',31,418,-.025,94),intro('i4',29,417.5,.05,90),intro('i5',30.5,418,.025,90),intro('i6',29.5,418.25,0,96)]
}
// Preserve all successful Text812 metrics; only two explicitly failing ROI may change.
export function checkPreserved(records,prior){
 const failures=[]
 for(const id of protectedIds){const a=prior.find(r=>r.id===id),b=records.find(r=>r.id===id);if(!a||!b){failures.push({id,regressions:['missing']});continue}const bad=regression(a.metrics,b.metrics);if(bad.length)failures.push({id,regressions:bad})}
 return {pass:failures.length===0,checked:protectedIds.length,failures}
}
export function selectPreset(ps,rows){
 const scored=ps.map(p=>{const r=rows.find(x=>x.id===p.id);if(!r)throw Error('missing preset '+p.id);return {...p,protectedFailures:r.preserved.reduce((n,x)=>n+x.regressions.length,0),failures:r.regressions.length,changed:r.metrics.changedPixelFraction,mae:r.metrics.mae}})
 return scored.sort((a,b)=>a.protectedFailures-b.protectedFailures||a.failures-b.failures||a.changed-b.changed||a.mae-b.mae||a.id.localeCompare(b.id))[0]
}
