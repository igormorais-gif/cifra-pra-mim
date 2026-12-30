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
 piece('arm',7,'M106 850 Q97 630 205 563 Q270 508 327 688 L336 765 L440 690 L517 727 Q340 1021 254 980 Q198 966 164 846Z',80,505,490,500)
 piece('hand',7,'M310 799 Q467 661 541 610 Q594 576 640 571 L650 612 Q691 653 642 688 Q625 721 591 700 Q566 724 535 715 L405 886 Z',300,550,400,360)
 piece('tip',7,'M586 585 Q646 559 723 570 Q747 584 716 602 L644 614 L605 627Z',575,550,175,95)
 piece('mouth',7,'M422 408 L546 385 L545 505 L435 503Z',403,363,170,162,4)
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
 let hit=tap?Math.max(anticipation**2,release**2):0
 const back=1-hit,range=tap?(b.wait+b.dt<.26?.86:1):1
 const glow=0,awake=0,flinch=tap?Math.exp(-b.dt*16)*sin(b.dt*29)*b.v:0
 c.drawImage(pictures[2],0,0,1536,1024)

 c.save();c.translate(0,breath*4-flinch*11);paint('sleeve',1-glow);c.restore()
 c.save();c.translate(0,breath*2-flinch*6);paint('cheek',1-glow)
 c.restore()
 c.save();let lean=sing&&a.g===3?9:0
 c.translate(lean,pulse*6+breath*1.5);pivot(318,483,.011*pulse+.009*breath+.015*awake*sin(beat*.5));paint('head')
 let voice=sing?a:tap?b:null
 if(voice){let amount=clamp(1-voice.dt/(sing?.162:.29));let syl=phrases[voice.g][voice.j];if(amount>.15){c.translate(0,411);c.scale(1,.57+.43*amount);c.translate(0,-411);paint('mouth')}}
 c.restore()
 c.save()
 let dx=back*range*(tap?98+17*b.v:102)
 c.translate(-dx*.86,back*6);pivot(235,850,-.072*back*range)
 paint('arm')
 pivot(510,687,.052*back*range);paint('hand')
 pivot(616,595,-.055*back*range);paint('tip');c.restore()
 if(tap&&b.dt<.13){
 c.save();c.globalAlpha=1-b.dt/.13;c.strokeStyle='#fff4b0';c.lineWidth=4;c.lineCap='round'
 for(let j=-2;j<=2;j++){let r=22+b.dt*120;c.beginPath();c.moveTo(735+cos(j*.64)*r,579+sin(j*.64)*r);c.lineTo(735+cos(j*.64)*(r+12),579+sin(j*.64)*(r+12));c.stroke()}c.restore()
 }
 points.slice(0,awake?65:24).forEach(([x,y,p],k)=>{
 if(x>.12&&x<.92&&y>.17&&y<.78)return
 sparkle(c,x*1536+10*sin(t+p),y*1024+13*sin(t*.6+p),2.9+2.6*sin(t*2+k))
 })
}
