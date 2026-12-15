// RGB exact-difference rate and blockwise luminance SSIM, non-overlapping 8x8 windows.
export function metrics(a,b,w,h){
 if(a.length!==w*h*4||b.length!==a.length||w<1||h<1)throw Error('dimensions')
 let diff=0,abs=0,ssim=0,windows=0
 for(let i=0;i<a.length;i+=4){let changed=false;for(let k=0;k<3;k++){const d=Math.abs(a[i+k]-b[i+k]);abs+=d;changed||=d!==0}if(changed)diff++}
 const lum=(x,i)=>0.2126*x[i]+0.7152*x[i+1]+0.0722*x[i+2]
 for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){
  let sa=0,sb=0,aa=0,bb=0,ab=0,n=0
  for(let j=y;j<Math.min(y+8,h);j++)for(let k=x;k<Math.min(x+8,w);k++){const i=(j*w+k)*4,p=lum(a,i),q=lum(b,i);sa+=p;sb+=q;aa+=p*p;bb+=q*q;ab+=p*q;n++}
  const ma=sa/n,mb=sb/n,va=Math.max(0,aa/n-ma*ma),vb=Math.max(0,bb/n-mb*mb),cov=ab/n-ma*mb
  ssim+=(2*ma*mb+6.5025)*(2*cov+58.5225)/((ma*ma+mb*mb+6.5025)*(va+vb+58.5225));windows++
 }
 return {width:w,height:h,changedPixelFraction:diff/(w*h),mae:abs/(w*h*3*255),ssim:ssim/windows,windows}
}
