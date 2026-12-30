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
 let a=el.getContext('2d');a.translate(-x,-y);a.filter=feather?'blur('+feather+'px)':'none';a.fill(new Path2D(path));a.filter='none';a.globalCompositeOperation='source-in';if(id===8)a.drawImage(pictures[id],340,255);else a.drawImage(pictures[id],0,0,1536,1024);layers[name]=[el,x,y]
 }
 piece('farSleeve',8,'M350 583 L398 538 Q449 543 469 543 L486 617 L452 635 Q441 694 410 691 L366 692 Z',340,515,166,190)
 piece('farArm',8,'M447 632 Q470 584 467 547 L503 496 L526 454 Q548 412 561 376 L604 395 Q577 476 565 514 Q531 615 505 620 Q470 632 447 632Z',427,355,200,300)
 piece('farHand',8,'M557 409 L575 350 Q581 332 622 307 Q641 293 647 282 Q654 277 656 286 Q658 299 643 315 Q664 305 678 305 L724 304 Q741 304 730 315 Q718 323 686 324 L661 331 Q687 335 691 349 Q692 364 680 361 Q682 381 667 379 Q668 395 656 394 Q651 392 650 385 L641 382 Q624 402 601 403 L583 418Z',530,260,220,200)
 piece('arm',7,'M128 826 Q187 768 291 762 L315 804 Q371 754 464 667 L535 694 Q460 822 321 962 Q259 1022 198 898 L171 833Z',113,650,420,360)
 piece('hand',7,'M371 749 L465 662 Q504 630 546 611 L601 580 L625 582 L640 607 Q665 634 648 645 Q646 662 629 675 Q621 712 585 693 Q550 715 524 709 L421 838 Z',355,565,320,260)
 piece('tip',7,'M584 594 Q601 579 626 579 Q674 570 713 574 Q732 582 706 596 L654 603 L626 613 Z',570,560,170,65)
 piece('mouth',7,'M457 407 L534 391 L529 457 L451 454Z',440,376,113,93,3)
 piece('blink',7,'M398 343 Q426 310 470 318 L479 377 L396 386Z M490 319 L510 302 L523 354 L491 355Z',380,281,155,120,3)
 piece('head',2,'M62 390 Q-5 117 228 8 Q499 -31 611 219 L536 350 Q555 373 524 475 Q519 492 506 495 L432 502 L371 565 L147 502Z',0,0,646,615,3)
 piece('cheek',2,'M877 209 Q1020 -39 1410 73 L1480 345 L1194 475 L1004 530 L947 498Z',830,0,706,570,14)
 piece('sleeve',2,'M616 460 Q633 290 756 277 Q868 268 907 409 L697 500Z',565,229,388,320,11)

}
function paint(key,opacity=1){
 if(opacity<=0)return
 c.globalAlpha=clamp(opacity);c.drawImage(...layers[key]);c.globalAlpha=1
}
function pivot(x,y,r){c.translate(x,y);c.rotate(r);c.translate(-x,-y)}
function upperGesture(r,on){
 if(!on)return 0
 const phase=r.dt/(r.dt+r.wait)
 const lift=sin(pi*phase)**2
 return 1-lift*(.64+.36*(r.v*(1-phase)+r.next.v*phase))
}
function upperArm(r,on,amount){
 const back=1-amount
 c.save()
 pivot(385,585,-.021*back)
 paint('farSleeve')
 pivot(477,584,-.060*back)
 paint('farArm')
 pivot(578,386,-.164*back)
 paint('farHand')
 c.restore()
 if(on&&r.dt<.088){
  c.save();c.globalAlpha=(1-r.dt/.088)*(.55+.45*r.v)
  c.strokeStyle='#ffe18e';c.lineWidth=4;c.lineCap='round'
  for(let k=-1;k<=1;k++){
   let a=-.26+k*.67,d=17+110*r.dt
   c.beginPath();c.moveTo(733+cos(a)*d,310+sin(a)*d);c.lineTo(733+cos(a)*(d+10),310+sin(a)*(d+10));c.stroke()
  }
  c.restore()
 }
}
function draw(t,u,a,b,sing,tap,r,upperOn){
 const beat=t*2*pi/.511,breath=sin(t*2.1),pulse=started?sin(beat):0
 let anticipation=clamp(1-b.wait/.125),release=clamp(1-b.dt/.156)
 let hit=tap?Math.max(Math.sin(anticipation*pi/2)**2,Math.sin(release*pi/2)**2):0
 const back=1-hit,range=tap?(b.wait+b.dt<.26?.86:1):1
 const glow=0,awake=0,flinch=tap?Math.exp(-b.dt*16)*sin(b.dt*29)*b.v:0
 c.drawImage(pictures[2],0,0,1536,1024)

 const touch=upperGesture(r,upperOn)
 const reaction=upperOn?Math.exp(-r.dt*23)*sin(40*r.dt)*r.v:0
 c.save();c.translate(0,breath*4-flinch*11+reaction*9);paint('sleeve',1-glow);c.restore()
 c.save();c.translate(0,breath*2-flinch*6);paint('cheek',1-glow)
 c.restore()
 upperArm(r,upperOn,touch)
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
