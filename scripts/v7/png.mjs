import {inflateSync} from 'node:zlib'
export function decodePNG(b){
 if(!Buffer.isBuffer(b)||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('PNG signature')
 let w,h,c,depth,interlace;const chunks=[]
 for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i),t=b.toString('ascii',i+4,i+8),p=b.subarray(i+8,i+8+n);if(i+12+n>b.length)throw Error('PNG truncation');if(t==='IHDR'){w=p.readUInt32BE(0);h=p.readUInt32BE(4);depth=p[8];c=p[9];interlace=p[12]}if(t==='IDAT')chunks.push(p);i+=n+12;if(t==='IEND')break}
 const stride=c===2?3:c===6?4:0;if(depth!==8||!stride||interlace!==0||!w||!h||w*h>10000000)throw Error('unsupported PNG')
 const z=inflateSync(Buffer.concat(chunks),{maxOutputLength:(w*stride+1)*h});const row=w*stride;if(z.length!==(row+1)*h)throw Error('PNG size')
 const data=new Uint8Array(w*h*4),buf=new Uint8Array(row*h)
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}
 for(let y=0;y<h;y++){const f=z[y*(row+1)];if(f>4)throw Error('PNG filter');for(let x=0;x<row;x++){const k=y*row+x,a=x>=stride?buf[k-stride]:0,b=y?buf[k-row]:0,c=y&&x>=stride?buf[k-row-stride]:0;buf[k]=(z[y*(row+1)+1+x]+(f===1?a:f===2?b:f===3?Math.floor((a+b)/2):f===4?paeth(a,b,c):0))&255}}
 for(let i=0,j=0;i<buf.length;i+=stride,j+=4){data[j]=buf[i];data[j+1]=buf[i+1];data[j+2]=buf[i+2];data[j+3]=stride===4?buf[i+3]:255}
 return {width:w,height:h,data}
}
