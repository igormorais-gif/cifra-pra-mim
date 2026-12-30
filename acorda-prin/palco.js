const c=$('art').getContext('2d'),sky=$('space'),night=sky.getContext('2d'),sin=Math.sin,cos=Math.cos,pi=Math.PI
let points=Array.from({length:90},()=>[Math.random(),Math.random(),Math.random()*6])
function sparkle(ctx,x,y,r){
 ctx.fillStyle='#ffda87';ctx.beginPath();ctx.moveTo(x-r,y);ctx.quadraticCurveTo(x,y,x,y-r*1.6);ctx.quadraticCurveTo(x,y,x+r,y);ctx.quadraticCurveTo(x,y,x,y+r*1.6);ctx.quadraticCurveTo(x,y,x-r,y);ctx.fill()
}
function stars(t){
 if(ready)return
 sky.width=innerWidth;sky.height=innerHeight
 points.forEach(([x,y,p])=>sparkle(night,x*innerWidth,y*innerHeight,1.6+sin(t*.001+p)))
 requestAnimationFrame(stars)
}
stars(0)
let layers={}
function initArt(){
 // Articulated cutouts in the common 1536 x 1024 coordinate system
 function piece(name,id,path,x,y,w,h,feather=0){
 let el=document.createElement('canvas');el.width=w;el.height=h
 let a=el.getContext('2d');a.translate(-x,-y);a.filter=feather?'blur('+feather+'px)':'none';a.fill(new Path2D(path));a.filter='none';a.globalCompositeOperation='source-in';a.drawImage(pictures[id],0,0,1536,1024);layers[name]=[el,x,y]
 }
 piece('arm',7,'M128 826 Q187 768 291 762 L315 804 Q371 754 464 667 L535 694 Q460 822 321 962 Q259 1022 198 898 L171 833Z',113,650,420,360)
 piece('hand',7,'M371 749 L465 662 Q504 630 546 611 L601 580 L625 582 L640 607 Q665 634 648 645 Q646 662 629 675 Q621 712 585 693 Q550 715 524 709 L421 838 Z',355,565,320,260)
 piece('tip',7,'M584 594 Q601 579 626 579 Q674 570 713 574 Q732 582 706 596 L654 603 L626 613 Z',570,560,170,65)
 piece('mouth',7,'M457 407 L534 391 L529 457 L451 454Z',440,376,113,93,3)
 piece('blink',7,'M398 343 Q426 310 470 318 L479 377 L396 386Z M490 319 L510 302 L523 354 L491 355Z',380,281,155,120,3)
 piece('head',2,'M62 390 Q-5 117 228 8 Q499 -31 611 219 L576 448 L548 506 L420 521 L371 583 L147 502Z',0,0,646,615,12)
 piece('cheek',2,'M877 209 Q1020 -39 1410 73 L1480 345 L1194 475 L1004 530 L947 498Z',830,0,706,570,14)
 piece('sleeve',2,'M616 460 Q633 290 756 277 Q868 268 907 409 L697 500Z',565,229,388,320,11)

}
function paint(key,opacity=1){
 if(opacity<=0)return
 c.globalAlpha=clamp(opacity);c.drawImage(...layers[key]);c.globalAlpha=1
}
function pivot(x,y,r){c.translate(x,y);c.rotate(r);c.translate(-x,-y)}
function draw(t,u,a,b,sing,tap){
 const beat=t*2*pi/.511,breath=sin(t*2.1),pulse=started?sin(beat):0
 let anticipation=clamp(1-b.wait/.125),release=clamp(1-b.dt/.156)
 let hit=tap?Math.max(Math.sin(anticipation*pi/2)**2,Math.sin(release*pi/2)**2):0
 const back=1-hit,range=tap?(b.wait+b.dt<.26?.86:1):1
 const glow=0,awake=0,flinch=tap?Math.exp(-b.dt*16)*sin(b.dt*29)*b.v:0
 c.drawImage(pictures[2],0,0,1536,1024)

 c.save();c.translate(0,breath*4-flinch*11);paint('sleeve',1-glow);c.restore()
 c.save();c.translate(0,breath*2-flinch*6);paint('cheek',1-glow)
 c.restore()
 c.save();let lean=sing&&a.g===3?9:0
 c.translate(lean,pulse*6+breath*1.5);pivot(318,483,.011*pulse+.009*breath+.015*awake*sin(beat*.5));paint('head')
 if(((t+1)%4.83)<.13||(sing&&a.g===3&&a.j<2))paint('blink');let voice=sing?a:tap?b:null
 if(voice){let amount=clamp(1-voice.dt/(sing?.162:.29));let syl=phrases[voice.g][voice.j];if(amount>.15){c.translate(0,421);c.scale(1,.57+.43*amount);c.translate(0,-421);paint('mouth')}}
 c.restore()
 c.save()
 let dx=back*range*(tap?98+17*b.v:102)
 c.translate(-dx*.62,back*38);pivot(251,859,-.138*back*range)
 paint('arm')
 pivot(492,688,.045*back*range);paint('hand')
 pivot(615,595,-.025*back*range);paint('tip');c.restore()
 if(tap&&b.dt<.13){
 c.save();c.globalAlpha=1-b.dt/.13;c.strokeStyle='#fff4b0';c.lineWidth=4;c.lineCap='round'
 for(let j=-2;j<=2;j++){let r=22+b.dt*120;c.beginPath();c.moveTo(720+cos(j*.64)*r,579+sin(j*.64)*r);c.lineTo(720+cos(j*.64)*(r+12),579+sin(j*.64)*(r+12));c.stroke()}c.restore()
 }
 points.slice(0,awake?65:24).forEach(([x,y,p],k)=>{
 if(x>.12&&x<.92&&y>.17&&y<.78)return
 sparkle(c,x*1536+10*sin(t+p),y*1024+13*sin(t*.6+p),2.9+2.6*sin(t*2+k))
 })
}
