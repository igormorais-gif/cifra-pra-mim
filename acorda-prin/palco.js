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
 piece('arm',7,'M106 824 Q132 624 181 568 L260 530 Q346 531 367 690 L324 794 Q392 747 467 675 L527 640 L563 699 C488 750 453 875 331 975 Q253 1024 177 861 L155 833 Z',90,505,495,510,1)
 piece('hand',7,'M449 689 Q535 603 609 583 Q645 572 675 571 L674 599 L650 605 Q691 639 648 681 Q635 709 604 702 L603 683 Q577 703 541 710 L507 736 Z',440,555,260,190,1)
 piece('tip',7,'M593 590 Q642 570 722 568 Q744 570 728 589 Q715 597 633 604Z',585,555,170,70,1)
 piece('mouth',8,'M451 420 Q492 391 558 389 L557 475 L468 465Z',425,367,154,135,7)
 piece('head',2,'M62 390 Q-5 117 228 8 Q499 -31 611 219 L576 448 L548 506 L420 521 L371 583 L147 502Z',0,0,646,615,12)
 piece('sun',5,'M450 0 H1536 V1024 H818 L759 730 L754 560 L600 547 L529 500 L607 304 L602 186Z',410,0,1126,1024,13)
 piece('cheek',2,'M877 209 Q1020 -39 1410 73 L1480 345 L1194 475 L1004 530 L947 498Z',830,0,706,570,14)
 piece('sleeve',2,'M616 460 Q633 290 756 277 Q868 268 907 409 L697 500Z',565,229,388,320,11)
 for(let [key,x,y] of [['eye',1056,271],['eye2',1166,348]])piece(key,5,'M'+(x-40)+' '+y+' q15 -60 85 10 q-6 47 -85 -10',x-65,y-56,137,116,5)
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
 const glow=clamp((u-.81)/.16),awake=clamp((u-.92)/.055),flinch=tap?Math.exp(-b.dt*16)*sin(b.dt*29)*b.v:0
 c.drawImage(pictures[2],0,0,1536,1024)
 paint('sun',glow)
 c.save();c.translate(0,breath*4-flinch*11);paint('sleeve',1-glow);c.restore()
 c.save();c.translate(0,breath*2-flinch*6);paint('cheek',1-glow)
 let peek=clamp((u-.42)*14)*clamp((.64-u)*17)+clamp((u-.71)*9)
 for(let j=0;j<2;j++){
 let x=j?1166:1056,y=j?348:271
 let open=(j?clamp((u-.76)*9):peek)*(1-glow)
 if(open>0){c.save();c.translate(j?18:23,j?70:46);c.translate(x,y);c.rotate(.24);c.scale(1,.25+.67*open);c.translate(-x,-y);paint(j?'eye2':'eye',open);c.restore()}
 }
 c.restore()
 c.save();let lean=sing&&a.g===3?9:0
 c.translate(lean,pulse*6+breath*1.5);pivot(318,483,.011*pulse+.009*breath+.015*awake*sin(beat*.5));paint('head')
 let voice=sing?a:tap?b:null
 if(voice){let amount=clamp(1-voice.dt/(sing?.162:.29));let syl=phrases[voice.g][voice.j];paint('mouth',amount*(syl.includes('A')?1:.69))}
 c.restore()
 c.save()
 let dx=back*range*(tap?98+17*b.v:102)
 c.translate(-dx*.99,back*13);pivot(235,850,-.045*back*range)
 paint('arm')
 pivot(510,687,.086*back*range);paint('hand')
 pivot(616,595,-.12*back*range);paint('tip');c.restore()
 if(tap&&b.dt<.13){
 c.save();c.globalAlpha=1-b.dt/.13;c.strokeStyle='#fff4b0';c.lineWidth=4;c.lineCap='round'
 for(let j=-2;j<=2;j++){let r=22+b.dt*120;c.beginPath();c.moveTo(735+cos(j*.64)*r,579+sin(j*.64)*r);c.lineTo(735+cos(j*.64)*(r+12),579+sin(j*.64)*(r+12));c.stroke()}c.restore()
 }
 points.slice(0,awake?65:24).forEach(([x,y,p],k)=>{
 if(x>.12&&x<.92&&y>.17&&y<.78)return
 sparkle(c,x*1536+10*sin(t+p),y*1024+13*sin(t*.6+p),2.9+2.6*sin(t*2+k))
 })
}
