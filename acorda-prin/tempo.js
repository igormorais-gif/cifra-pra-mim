// Adaptação do esticamento temporal do Laboratório Integral
function tempo(native,bars,rate){
 const BAR=49056,nativeLength=bars.length*BAR,targetNative=Math.round(nativeLength*rate),mod=(x,n)=>(x%n+n)%n;
 const get=(x,t)=>x[mod(Math.round(t),x.length)],smooth=t=>t*t*(3-2*t)
 let prepared=native
 if(rate!==1){
 const at=[],dest=[];
 for(let b=0;b<bars.length;b++)for(let j=0;j<12;j++){
 let t=b*BAR+bars[b].samples[j];at.push(t-840);dest.push(Math.round(t*rate)-840)
 }
  prepared=[new Float32Array(targetNative),new Float32Array(targetNative)];
  function grain(a,z,A,Z){
   const n=z-a,m=Z-A;if(n<1||m<1)return;
   const prefix=Math.min(1560,Math.floor(Math.min(n,m)*.60));
   const tail=n-prefix,need=m-prefix;
   const W=Math.min(480,Math.max(72,Math.floor(Math.min(tail,need)*.45))),H=Math.max(36,Math.floor(W/2));
   const mono=t=>.5*(get(native[0],t)+get(native[1],t));
   const local=[new Float32Array(m),new Float32Array(m)],norm=new Float32Array(m);
   for(let k=0;k<prefix;k++)for(let c=0;c<2;c++)local[c][k]=get(native[c],a+k);
   let prev=a+prefix;
   for(let pos=prefix;pos<m;pos+=H){
    const expect=a+prefix+(pos-prefix)*Math.max(0,tail-W)/Math.max(1,need-W);
    let q=Math.round(Math.max(a+prefix,Math.min(z-W,expect)));
    if(pos>prefix){
     let best=-Infinity,match=q;
     for(let s=Math.max(a+prefix,q-120);s<=Math.min(z-W,q+120);s+=6){
      let dot=0,xx=1e-9,yy=1e-9;
      for(let k=0;k<H;k+=3){const x=mono(prev+H+k),y=mono(s+k);dot+=x*y;xx+=x*x;yy+=y*y}
      const score=dot/Math.sqrt(xx*yy)-.025*Math.abs(s-q)/120;
      if(score>best){best=score;match=s}
     }q=match;
    }
    for(let k=0;k<W&&pos+k<m;k++){
     const w=(pos===prefix&&k<H?1:k<H?Math.sin(k/H*Math.PI/2)**2:Math.cos((k-H)/H*Math.PI/2)**2);
     norm[pos+k]+=w;for(let c=0;c<2;c++)local[c][pos+k]+=get(native[c],q+k)*w;
    }prev=q;
   }
   for(let k=prefix;k<m;k++)for(let c=0;c<2;c++){if(norm[k]>.001)local[c][k]/=norm[k];else local[c][k]=get(native[c],z-(m-k));}
   // Match the incoming/outgoing native waveform on the quiet pre-attack
   // boundary, fading only the end of the preceding vowel or room tail.
   const endFade=Math.min(144,Math.floor(m/5));
   for(let k=0;k<m;k++){
    const t=k>=m-endFade?smooth((k-m+endFade)/endFade):0;
    for(let c=0;c<2;c++)prepared[c][mod(A+k,targetNative)]=local[c][k]*(1-t)+get(native[c],z-m+k)*t;
   }
  }
  for(let j=0;j<at.length;j++)grain(at[j],j+1<at.length?at[j+1]:at[0]+nativeLength,dest[j],j+1<dest.length?dest[j+1]:dest[0]+targetNative);
 }
return prepared}
