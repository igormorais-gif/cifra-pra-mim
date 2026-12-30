const $=s=>document.getElementById(s), S=24000,B=49056,mod=(x,n)=>(x%n+n)%n,clamp=x=>Math.max(0,Math.min(1,x)),names=['Rum','Rumpi','Lé','Gan'],pictures={},tracks=[],channels=[],phrases=['BO RA PRIN A COR DAR','TÔ FA LAN DO COM TU','TU KA TU KA KU TU KA','TÔ TÔ FA LAN DO COM TU'].map(s=>s.split(' '))
let ctx,events,score,ids,rows,len,scale=1,clock=0,story=0,start=0,playing=false,started=false,group=[],liveBuffer=[],lastBar=-1,ready=false
const decode=new TextDecoder()
async function openStory(pass){
 let bytes
 if(window.archive)bytes=Uint8Array.from(atob(window.archive),x=>x.charCodeAt(0))
 else{
 const chunks=await Promise.all(Array.from({length:16},async(_,i)=>{const r=await fetch('parte'+String(i).padStart(2,'0'));if(!r.ok)throw Error('Arquivo indisponível');return r.arrayBuffer()}))
 bytes=new Uint8Array(await new Blob(chunks).arrayBuffer())
 }
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes.slice(0,16),iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt'])
 let data
 try{data=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28)},key,bytes.slice(28)))}catch{throw Error('Confira a senha da família.')}
 let off=data.indexOf(10)+1,files={}
 for(let [n,size] of Object.entries(JSON.parse(decode.decode(data.slice(0,off-1))))){files[n]=data.slice(off,off+size);off+=size}
 score=JSON.parse(decode.decode(files['score.json']));events=JSON.parse(decode.decode(files['ev.json']))
 await Promise.all([2,5,7,8].map(async i=>{let im=new Image(),url=URL.createObjectURL(new Blob([files[i+'.webp']],{type:'image/webp'}));im.src=url;await im.decode();URL.revokeObjectURL(url);pictures[i]=im}))
 await Promise.all(names.map(async(_,i)=>{let b=await new OfflineAudioContext(2,1,S).decodeAudioData(files[i+'.flac'].buffer);tracks[i]=[0,1].map(j=>b.getChannelData(j).slice())}))
}
document.querySelector('form').onsubmit=async e=>{
 e.preventDefault();$('enter').disabled=true;$('msg').value='Abrindo a história…'
 try{
 ctx??=new AudioContext({latencyHint:'interactive'});ctx.resume()
 await openStory($('pass').value.trim());$('pass').value=''
 const master=ctx.createGain();master.gain.value=1.12;master.connect(ctx.destination)
 names.forEach((name,i)=>{
 let g=ctx.createGain();g.connect(master)
 let row=document.createElement('div');row.className='track';row.innerHTML='<b>'+name+'</b><input type="range" aria-label="Volume '+name+'" max="125" value="100"><button aria-pressed="false">Solo</button><button aria-pressed="false">Mute</button>'
 $('mix').append(row);let [,vol,solo,mute]=row.children;channels.push({g,vol,solo,mute})
 for(let x of [solo,mute])x.onclick=()=>{x.ariaPressed=String(x.ariaPressed!=='true');levels()}
 vol.oninput=levels
 })
 build();initArt();$('door').hidden=true;$('book').hidden=false;ready=true;requestAnimationFrame(frame)
 }catch(e){$('msg').value=e.message;$('enter').disabled=false;console.error(e)}
}
function levels(){
 let any=channels.some(c=>c.solo.ariaPressed==='true')
 channels.forEach(c=>{c.on=(!any||c.solo.ariaPressed==='true')&&c.mute.ariaPressed!=='true'&&+c.vol.value>0;c.g.gain.setTargetAtTime(c.on?+c.vol.value/100:0,ctx.currentTime,.005)})
}
function build(){
 const sec=$('section').selectedIndex
 ids=[[0,1,2,3,4,5,6,7,8,9],[0,1,6,7],[8,2],[3,4],[9,5]][sec]
 len=B*ids.length;scale=100/+$('speed').value
 liveBuffer=tracks.map((tr,i)=>{
 let src=tr.map(x=>{if(!sec)return x
 const y=new Float32Array(len)
 ids.forEach((b,j)=>y.set(x.subarray(b*B,b*B+B),j*B))
 ids.forEach((b,j)=>{if((ids[mod(j-1,ids.length)]+1)%10===b)return
 for(let k=-1704;k<0;k++){let u=mod(j*B+k,len),w=clamp((1704+k)/288);y[u]+=w*(x[mod(b*B+k,x.length)]-y[u])}})
 return y})
 let out=tempo(src,ids.map(b=>score[i][b]),scale),buf=ctx.createBuffer(2,out[0].length,S)
 out.forEach((x,j)=>buf.copyToChannel(x,j));return buf
 })
 scale=liveBuffer[0].length/len
 rows=events.map(r=>ids.flatMap((b,k)=>r.filter(a=>a[4]===b).map(([t,j,g,v,,slot])=>({t:mod(t+(k-b)*B,len),j,g,v,slot}))).sort((a,b)=>a.t-b.t))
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
 $('play').textContent=playing?'Ⅱ  Pausa':started?'▶  Continuar':'▶  Acordar a Prin!'
 $('sleep').hidden=$('again').hidden=!started
}
function run(){
 ctx.resume();start=ctx.currentTime+.045;playing=started=true
 group=liveBuffer.map((buf,i)=>{let s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;s.loop=true;s.connect(g);g.connect(channels[i].g);g.gain.value=0;g.gain.setTargetAtTime(1,start,.003);s.start(start,clock*scale/S);return [s,g]})
 controls()
}
$('play').onclick=()=>playing?halt():run()
$('sleep').onclick=()=>halt(true)
$('again').onclick=()=>{halt(true);run()}
$('music').onclick=()=>$('panel').showModal()
$('close').onclick=()=>$('panel').close()
$('speed').oninput=()=>$('rate').value=$('speed').value+'%'
$('section').onchange=$('speed').onchange=e=>{const go=playing;halt();if(e.target===$('section'))clock=0;build();if(go)run()}
$('reset').onclick=()=>{channels.forEach(c=>{c.vol.value=100;c.solo.ariaPressed=c.mute.ariaPressed='false'});levels()}
$('show').onchange=()=>$('lyrics').style.visibility=$('show').checked?'visible':'hidden'
function eventAt(r,t){
 let k=r.findIndex(a=>a.t>t);if(k<0)k=0
 let a=r[mod(k-1,r.length)],next=r[k],dt=mod(t-a.t,len)/S,wait=mod(next.t-t,len)/S
 return {...a,dt,wait,next}
}
function karaoke(index,e,on){
 let line=$('lyrics').children[index],g=started?e.g:index?2:0
 if(line.dataset.g!==String(g)){line.dataset.g=g;line.innerHTML=phrases[g].map(x=>'<span>'+x+'</span>').join('')}
 let j=e.j
 if(index&&e.j<2&&Math.floor((e.t+500)/B)%2===1)j+=5
 for(let k=0;k<line.children.length;k++)line.children[k].classList.toggle('lit',started&&on&&k===j&&e.dt<.34)
 line.style.opacity=on?1:.32
}
function frame(now){
 let d=elapsed()
 if(playing&&!$('repeat').checked&&clock+d>=len){halt();clock=0;d=0}
 let t=mod(clock+d,len),a=eventAt(rows[0],t),b=eventAt(rows[1],t),bar=Math.floor(t/B)
 if(lastBar!==bar){
 lastBar=bar;let ix=ids[bar];$('bar').textContent='Compasso '+(ix+1)+' · '+'AABCCDAABD'[ix]
 $('score').textContent=names.map((n,i)=>n.padEnd(7)+score[i][ix].marks.match(/.../g).join('  ')).join('\n')
 }
 karaoke(0,a,channels[0].on);karaoke(1,b,channels[2].on)
 let time=(story+d)/S,u=clamp(time/(20.44*+$('duration').value))
 $('won').hidden=u<1||time-20.44*+$('duration').value>5
 draw(started?time:now/1000,u,a,b,started&&channels[0].on,started&&channels[2].on)
 requestAnimationFrame(frame)
}
