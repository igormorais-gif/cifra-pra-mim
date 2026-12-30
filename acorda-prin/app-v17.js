const $=s=>document.getElementById(s), S=24000,B=49056,mod=(x,n)=>(x%n+n)%n,clamp=x=>Math.max(0,Math.min(1,x)),names=['Rum','Rumpi','Lé','Gan'],pictures={},tracks=[],channels=[],phrases=['BO RA PRIN A COR DAR','TÔ FA LAN DO COM TU','TU KA TU KA KU TU KA','TU TÔ FA LAN DO COM TU'].map(s=>s.split(' '))
let ctx,events,score,ids,rows,len,scale=1,clock=0,story=0,start=0,playing=false,started=false,group=[],liveBuffer=[],lastBar=-1,ready=false
const decode=new TextDecoder()
let comPatch=[]
async function openStory(pass){
 let bytes
 if(window.archive)bytes=Uint8Array.from(atob(window.archive),x=>x.charCodeAt(0))
 else{
 const chunks=await Promise.all(Array.from({length:9},async(_,i)=>{const r=await fetch('mao'+String(i).padStart(2,'0'));if(!r.ok)throw Error('Arquivo indisponível');return r.arrayBuffer()}))
 bytes=new Uint8Array(await new Blob(chunks).arrayBuffer())
 }
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes.slice(0,16),iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt'])
 let data
 try{data=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28)},key,bytes.slice(28)))}catch{throw Error('Confira a senha da família.')}
 let off=data.indexOf(10)+1,files={}
 for(let [n,size] of Object.entries(JSON.parse(decode.decode(data.slice(0,off-1))))){files[n]=data.slice(off,off+size);off+=size}
 score=JSON.parse(decode.decode(files['score.json']));events=JSON.parse(decode.decode(files['ev.json']))
 await Promise.all([2,7,8].map(async i=>{let im=new Image(),url=URL.createObjectURL(new Blob([files[i+'.webp']],{type:'image/webp'}));im.src=url;await im.decode();URL.revokeObjectURL(url);pictures[i]=im}))
 await Promise.all(window.dorso16.map(async (v,i)=>{
  const enc=Uint8Array.from(atob(v),x=>x.charCodeAt(0));
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:enc.slice(0,12)},key,enc.slice(12));
  const im=new Image(),url=URL.createObjectURL(new Blob([raw],{type:'image/webp'}));
  im.src=url;await im.decode();URL.revokeObjectURL(url);pictures[9+i]=im;
 }))
 const comBytes=Uint8Array.from(atob(window.com17),x=>x.charCodeAt(0));
 const comRaw=await crypto.subtle.decrypt({name:'AES-GCM',iv:comBytes.slice(0,12)},key,comBytes.slice(12));
 const comView=new DataView(comRaw),comFrames=comView.byteLength/4;
 comPatch=[0,1].map(j=>Float32Array.from({length:comFrames},(_,i)=>comView.getInt16(i*4+j*2,true)/32767));
 await Promise.all([...names,4,5].map(async(_,i)=>{let b=await new OfflineAudioContext(2,1,S).decodeAudioData(files[i+'.flac'].buffer);tracks[i]=[0,1].map(j=>b.getChannelData(j%b.numberOfChannels).slice().map(v=>v*([null,[1.09,.78],null,[.55,1.15],[1.13,.8],[.57,1.2]][i]?.[j]??1)))}))
}
document.querySelector('form').onsubmit=async e=>{
 e.preventDefault();$('enter').disabled=true;$('msg').value='Abrindo a história…'
 try{
 ctx??=new AudioContext({latencyHint:'interactive'});ctx.resume()
 await openStory($('pass').value.trim());$('pass').value=''
 const master=ctx.createGain();master.gain.value=.95;master.connect(ctx.destination)
 names.forEach((name,i)=>{
 let g=ctx.createGain();g.connect(master)
 let row=document.createElement('div');row.className='track';row.innerHTML='<b>'+name+'</b><input type="range" aria-label="Volume '+name+'" max="125" value="'+(i===2?78:100)+'"><button aria-pressed="false">Solo</button><button aria-pressed="false">Mute</button>'
 $('mix').append(row);let [,vol,solo,mute]=row.children;channels.push({g,vol,solo,mute})
 for(let x of [solo,mute])x.onclick=()=>{x.ariaPressed=String(x.ariaPressed!=='true');levels()}
 vol.oninput=levels
 })
 for(let [i,id] of [[0,'peleRum'],[2,'peleLe']]){
  const gain=ctx.createGain();gain.connect(channels[i].g);layersAudio.push(gain)
  const slider=$(id)
  slider.oninput=()=>{gain.gain.setTargetAtTime(+slider.value/100,ctx.currentTime,.008);slider.nextElementSibling.value=slider.value+'%'}
  slider.oninput()
 }
 build();initArt();$('door').hidden=true;$('book').hidden=false;ready=true;requestAnimationFrame(frame)
 }catch(e){$('msg').value=e.message;$('enter').disabled=false;console.error(e)}
}
function levels(){
 let any=channels.some(c=>c.solo.ariaPressed==='true')
 channels.forEach(c=>{c.on=(!any||c.solo.ariaPressed==='true')&&c.mute.ariaPressed!=='true'&&+c.vol.value>0;c.g.gain.setTargetAtTime(c.on?+c.vol.value/100:0,ctx.currentTime,.005)})
}
let rumIds,baseIds,cycle
const layersAudio=[]
// Genuine COM and TU from the same original vocal take, retimed without changing pitch.
 // Only the interval from 642 ms onward is replaced, leaving the approved syllables intact.
function restoreCom(source,channel){
 const out=source.slice(),at=642*24;
 out.set(comPatch[channel].subarray(0,out.length-at),at);
 return out;
}
// Sustain the end of LAN from its own voiced cycles, not a new syllable.
 // The original DO transient begins after 560 ms: leave it exactly in place.
 function clarifyLan(source){
  const out=source.slice(),start=522*24,end=558*24,lag=436;
  for(let j=start;j<end;j++){
   const ms=j/24;
   const blend=Math.sin(clamp((ms-522)/9)*Math.PI/2)**2*
    Math.cos(clamp((ms-546)/12)*Math.PI/2)**2;
   out[j]+=(source[j-lag]*.94-out[j])*blend;
  }
  // Gentle vowel presence, with identical processing L/R and a tapered window.
  let slow=0,fast=0;
  const a=1-Math.exp(-2*Math.PI*1050/S),b=1-Math.exp(-2*Math.PI*3100/S);
  for(let j=300*24;j<558*24;j++){
   slow+=a*(out[j]-slow);fast+=b*(out[j]-fast);
   const ms=j/24,w=Math.sin(clamp((ms-352)/18)*Math.PI/2)**2*
     Math.cos(clamp((ms-542)/16)*Math.PI/2)**2;
   out[j]=out[j]+.23*w*(fast-slow);
  }
  return out;
 }
function build(){
 // Third A in the eight-bar form. Copy the entire approved response, including
 // the final TU that crosses the barline, before applying tempo changes.
 const ref=events[0][6*12+6][0],size=Math.round(.954*S)
 const sec=$('section').selectedIndex
 // A takes 0,1,6,7 and B takes 2,8 in the integral recording.
 rumIds=[[0,1,6,2,7,0,1,8],[0,1,6,7],[2,8]][sec]
 baseIds=Array.from({length:10},(_,i)=>i)
 cycle=B*rumIds.length
 len=B*[40,20,10][sec]
 // Exact same integer number of output frames per bar on every track.
 scale=Math.round(B*100/+$('speed').value)/B
 liveBuffer=tracks.map((tr,i)=>{
 const order=i===0||i===4?rumIds:baseIds
 const src=i===4?tr.map(x=>{
  const y=new Float32Array(cycle)
  order.forEach((b,k)=>y.set(x.subarray(b*B,(b+1)*B),k*B))
  // Splice 68 ms before beat 1 as in the original integral renderer.
  order.forEach((b,k)=>{
   for(let j=-1632;j<0;j++){
    const dst=mod(k*B+j,cycle),u=clamp((j+1633)/336)
    y[dst]+=u*(x[mod(b*B+j,x.length)]-y[dst])
   }
  })
  return y
 }):i?tr:tr.map((x,j)=>{
  const response=restoreCom(clarifyLan(x.subarray(ref,ref+size)),j)
  const y=new Float32Array(cycle)
  // The previous phrase sings TU over beat one. Switch at the next BO.
  order.forEach((b,k)=>{
   const first=events[0][12*b][0]-B*b
   const prev=order[mod(k-1,order.length)]
   for(let j=0;j<first;j++){
    const fade=clamp((first-j)/140)
    y[k*B+j]=x[((prev+1)%10)*B+j]*fade+x[b*B+j]*(1-fade)
   }
   y.set(x.subarray(b*B+first,(b+1)*B),k*B+first)
  })
  order.forEach((b,k)=>{
   const at=k*B+events[0][12*b+6][0]-b*B
   const next=order[(k+1)%order.length]
   const end=(k+1)*B+events[0][12*next][0]-next*B-140
   for(let j=0;j<size;j++)y[(at+j)%cycle]=response[j]
   for(let j=at+size;j<end;j++)y[j%cycle]=0
  })
  return y
 })
 let out=tempo(src,order.map(b=>score[i===4?0:i===5?2:i][b]),scale),buf=ctx.createBuffer(2,out[0].length,S)
 out.forEach((x,j)=>buf.copyToChannel(x,j));return buf
 })
 const extra=[1,3].map(track=>score[track].flatMap((z,bar)=>[...z.marks].flatMap((mark,j)=>mark==='.'?[]:[[bar*B+z.samples[j],j,0,z.values[j],bar,j]])))
 rows=[...events,...extra].map((r,i)=>{let order=i?baseIds:rumIds
 return Array.from({length:len/B},(_,k)=>{
  let b=order[k%order.length]
  return r.filter(a=>a[4]===b).map(([t,j,g,v,,slot])=>({t:mod((!i&&slot>=7?events[0][12*b+6][0]+events[0][72+slot-1][0]-ref:t)+(k-b)*B,len),j,g,v,slot}))
 }).flat().sort((a,b)=>a.t-b.t)})
 levels();lastBar=-1
}
function elapsed(){return playing?Math.max(0,ctx.currentTime-start)*S/scale:0}
function halt(reset=false){
 const d=elapsed();story+=d;clock=mod(clock+d,len)
 playing=false
 for(const [s,g] of group){g.gain.setTargetAtTime(0,ctx.currentTime,.002);s.stop(ctx.currentTime+.014)}group=[]
 if(reset){clock=story=0;started=false}
 controls()
}
function controls(){
 $('play').textContent=playing?'Ⅱ  Pausa':started?'▷  Continuar':'▷  Acordar a Prin!'
 $('sleep').hidden=$('again').hidden=!started
}
function run(){
 ctx.resume();if(!clock&&!story)clock=len-1000;start=ctx.currentTime+.045;playing=started=true
 group=liveBuffer.map((buf,i)=>{let s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;s.loop=true;s.connect(g);g.connect(i<4?channels[i].g:layersAudio[i-4]);g.gain.value=0;g.gain.setTargetAtTime(1,start,.003);s.start(start,mod(clock,i===0||i===4?cycle:10*B)*scale/S);return [s,g]})
 controls()
}
$('play').onclick=()=>playing?halt():run()
$('sleep').onclick=()=>halt(true)
$('again').onclick=()=>{halt(true);run()}
$('music').onclick=()=>$('panel').showModal()
$('close').onclick=()=>$('panel').close()
$('speed').oninput=()=>$('rate').value=$('speed').value+'%'
$('section').onchange=$('speed').onchange=e=>{const go=playing;halt();if(e.target===$('section'))clock=0;build();if(go)run()}
$('reset').onclick=()=>{for(const id of ['peleRum','peleLe']){$(id).value=100;$(id).oninput()}channels.forEach((c,i)=>{c.vol.value=i===2?78:100;c.solo.ariaPressed=c.mute.ariaPressed='false'});levels()}
$('show').onchange=()=>$('lyrics').style.visibility=$('show').checked?'visible':'hidden'
function eventAt(r,t){
 let k=r.findIndex(a=>a.t>t);if(k<0)k=0
 let a=r[mod(k-1,r.length)],next=r[k],dt=mod(t-a.t,len)/S,wait=mod(next.t-t,len)/S
 return {...a,dt,wait,next}
}
const tone=m=>({'|':'pulso','●':'grave','X':'medio','▲':'gan'}[m]||'pausa')
function grade(bar,t,a,b){
 let root=$('lyrics'),ix=rumIds[bar%rumIds.length],turn=score[0][ix].words[6]==='TU'
 let col=Math.floor(t*12/B)%12
 if(root.dataset.id!==ix+"-"+bar%10){
  root.dataset.id=ix+"-"+bar%10
  let rum=['TU',...phrases[0],...phrases[1].slice(0,5)]
  if(turn)rum=['TU','BO','RA','PRIN','A','COR',...phrases[3].slice(0,6)]
  let le=score[2][bar%10].marks.split('').map((m,i)=>m==='.'?'·':i===11?'KU':i%6===0?'TU':'KA')
  let hit=0
  const gan=[...score[3][bar%10].marks].map(m=>m==='.'?'·':hit++%2?'KU':'TU')
  const words=[null,rum,score[1][bar%10].words.map(w=>w.toUpperCase()),le,gan]
  root.innerHTML=['12/8',...names].map((label,i)=>'<div class="line"><b>'+label+'</b>'+[0,1,2,3].map(j=>'<div class="beat">'+(i===0?j+1:words[i].slice(j*3,j*3+3).map(v=>'<span>'+[v].flat().map(z=>'<i>'+z+'</i>').join('')+'</span>').join(''))+'</div>').join('')+'</div>').join('')
  for(const [row,track,src] of [[1,0,ix],[2,1,bar%10],[3,2,bar%10],[4,3,bar%10]]){
   root.children[row].querySelectorAll('span').forEach((cell,j)=>{
    cell.dataset.tone=tone(score[track][src].marks[j])
    cell.title=cell.dataset.tone.replace('medio','médio')
   })
  }
  const key=document.createElement('div');key.className='tonekey'
  key.innerHTML='<b data-tone="pulso">Pulso</b><b data-tone="grave">Grave</b><b data-tone="medio">Médio</b><b data-tone="gan">Gan</b>'
  root.append(key)
 }
 let [top,rum,rumpi,le,gan]=root.children
 for(let i=1;i<=4;i++)top.children[i].classList.toggle('now',started&&i===1+Math.floor(col/3))
 for(let [line,e,k] of [[rum,a,0],[rumpi,eventAt(rows[2],t),1],[le,b,2],[gan,eventAt(rows[3],t),3]]){
  let enabled=channels[k].on
  line.style.opacity=enabled?1:.35
  let slot=e.slot%12

  let active=started&&enabled&&e.dt<(k===2?.31:k===3?.16:.19)
  for(let [i,cell] of line.querySelectorAll('span').entries()){
   cell.classList.toggle('here',started&&col===i)
   for(let [j,item] of [...cell.children].entries())item.classList.toggle('lit',active&&slot===i&&(cell.children.length===1||j===e.j-4))
  }
 }
}
function frame(now){
 let d=elapsed()
 if(playing&&!$('repeat').checked&&clock+d>=(Math.floor((clock+1000)/cycle)+1)*cycle){halt();clock=0;d=0}
 let t=mod(clock+d,len),a=eventAt(rows[0],t),b=eventAt(rows[1],t),bar=Math.floor(t/B)
 if(lastBar!==bar){
 lastBar=bar;let ix=rumIds[bar%rumIds.length];$('bar').textContent='Rum · '+(bar%rumIds.length+1)+'/'+rumIds.length+' · '+rumIds.map((b,k)=>{const f=b===2||b===8?'B':'A';return (k===4?' | ':'')+(k===bar%rumIds.length?'['+f+']':f)}).join(' ')
 $('score').innerHTML=names.map((n,i)=>n.padEnd(7)+score[i][i?bar%10:ix].marks.match(/.../g).map(group=>[...group].map(m=>'<b data-tone="'+tone(m)+'">'+m+'</b>').join('')).join('  ')).join('\n')
 }
 grade(bar,t,a,b)
 let time=(story+d)/S,u=0

 draw(started?time:now/1000,u,a,b,started&&channels[0].on,started&&channels[2].on,eventAt(rows[2],t),started&&channels[1].on,eventAt(rows[3],t),started&&channels[3].on)
 requestAnimationFrame(frame)
}



