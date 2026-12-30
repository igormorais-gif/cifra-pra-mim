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
 // Upper hand now uses the exact brushwork and skin shading of Nilo's other
 // illustrated hand. No synthetic paths are painted as skin or fingers.
 piece('farDorsum',7,'M477 646 Q532 616 584 587 Q598 579 611 578 L620 594 L624 605 Q627 630 640 644 Q647 656 634 670 L625 676 Q627 687 614 693 Q599 701 585 695 Q575 691 583 685 Q551 703 519 705 L492 727 L465 710Z',455,565,200,180,.8)
 const dorsum=layers.farDorsum[0],dg=dorsum.getContext('2d');dg.setTransform(1,0,0,1,0,0);dg.globalCompositeOperation='destination-in'; const fade=dg.createLinearGradient(65,0,101,0);fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'rgba(0,0,0,1)');dg.fillStyle=fade;dg.fillRect(0,0,dorsum.width,dorsum.height);dg.globalCompositeOperation='source-over'
 piece('farWrist',8,'M557 409 L575 365 Q582 357 598 351 Q611 347 622 345 L630 354 Q626 374 613 390 L601 403 L583 418Z',545,305,100,130,1.5)
 piece('leftThumb',8,'M596 338 Q604 322 622 307 Q641 293 647 282 Q654 277 656 286 Q658 299 643 315 Q631 329 614 342Z',590,270,78,80,.9)
 piece('farDigit',7,'M590 584 Q608 578 633 576 Q674 572 708 573 Q720 573 719 582 Q716 593 700 596 L660 600 Q641 606 632 607 Q621 603 613 597 L598 600Z',580,565,150,50,.4)

 piece('carolIndex',2,'M1238 548 Q1256 552 1270 565 Q1285 578 1290 587 Q1295 598 1285 599 Q1274 600 1265 591 L1245 578 L1236 570Z',1228,540,80,70)
 // Underneath the index is the other arm: use its own unaltered painted fabric/skin.
 const under=document.createElement('canvas');under.width=90;under.height=75;
 const uc=under.getContext('2d');uc.translate(-1220,-540);
 uc.clip(new Path2D('M1237 549 Q1251 552 1272 568 Q1292 580 1292 592 Q1296 603 1284 603 Q1272 603 1263 594 L1241 579 L1233 570Z'));
 uc.drawImage(pictures[2],0,-49);layers.carolUnder=[under,1220,540];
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
// Rumpi is written from the barline as TU ki TÁ KÁ TU KU.
// The six-note spoken cycle begins at slot 4: TU KU TU ki TÁ KÁ.
const rumpiFingers=['index','middle','index','middle','index','middle']
const rumpiHeight=[-1,0,1,1,-1,-1]
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function upperGesture(r,on){
 if(!on)return {height:-1,index:0,middle:0,active:'index',level:0}
 const slot=r.slot%6,next=r.next.slot%6
 const a=rumpiFingers[slot],b=rumpiFingers[next]
 const duration=Math.max(.001,r.dt+r.wait)
 // Transport the wrist gradually to the next contact height, reaching it at the attack.
 const height=rumpiHeight[slot]+(rumpiHeight[next]-rumpiHeight[slot])*ease(clamp((r.dt-duration*.18)/(duration*.82)))
 const release=Math.pow(clamp(1-r.dt/.095),1.3)
 const approach=ease(clamp(1-r.wait/Math.min(.075,duration*.45)))
 return {height,index:Math.max(a==='index'?release:0,b==='index'?approach:0),
   middle:Math.max(a==='middle'?release:0,b==='middle'?approach:0),active:a,level:r.v}
}
// Two fully painted digits articulated around their own knuckles.
// The lower painted hand remains entirely untouched.
function dorsalDigit(x,y,pressure,middle){
 c.save();c.translate(x,y);
 c.rotate((middle?-.045:0)+(1-pressure)*(middle?.13:-.16));
 const extension=.84+.16*pressure;
 c.scale(extension*(middle?1.01:1),middle?.94:1);
 c.translate(-613,-592);paint('farDigit');c.restore();
}
function dorsalHand(g){
 c.save();c.translate(582,391);c.rotate(-.10);c.scale(.77,.68);c.rotate(-.42);c.scale(1,-1);c.rotate(.42);c.translate(-530,-660);
 // The middle digit mounts below the index; the original remaining three
 // fingers and thumb shading stay in the intact painted dorsum.
 dorsalDigit(617,610,g.middle,true);
 paint('farDorsum');
 dorsalDigit(613,592,g.index,false);
 c.restore();
}
function carolGan(g,on){
 if(!on||!g)return;
 const phase=g.dt/Math.max(.001,g.dt+g.wait)
 const lift=Math.pow(Math.sin(Math.PI*phase),1.35)
 if(lift<.025)return
 paint('carolUnder')
 c.save();pivot(1239,553,-.31*lift);paint('carolIndex');c.restore()
}
function upperArm(r,on,g){
 const h=g.height,back=1-Math.max(g.index,g.middle)
 c.save()
 pivot(385,585,-.01*back)
 paint('farSleeve')
 pivot(477,584,.039*h-.018*back)
 paint('farArm')
 pivot(578,386,-.13*h-.027*back)
 paint('farWrist');
 c.save();c.translate(615,394);c.rotate(.99);c.scale(.98,.90);c.translate(-612,-332);paint('leftThumb');c.restore();
 dorsalHand(g)
 const isMiddle=g.active==='middle',press=isMiddle?g.middle:g.index;
 // Same geometric transform as the painted finger tip, including wrist bend.
 const rot=(isMiddle?-.045:0)+(1-press)*(isMiddle?.13:-.16);
 const ext=(.84+.16*press)*(isMiddle?1.01:1);
 const sx=(isMiddle?617:613)+Math.cos(rot)*105*ext-Math.sin(rot)*(-10);
 const sy=(isMiddle?610:592)+Math.sin(rot)*105*ext+Math.cos(rot)*(-10);
 const hx=(sx-530)*cos(-.84)+(sy-660)*sin(-.84),hy=(sx-530)*sin(-.84)-(sy-660)*cos(-.84);
 const tipX=582+.77*hx*cos(-.10)-.68*hy*sin(-.10);
 const tipY=391+.77*hx*sin(-.10)+.68*hy*cos(-.10);
 if(on&&r.dt<.068){
  c.globalAlpha=(1-r.dt/.068)*(.35+.45*r.v)
  c.strokeStyle='#ffe18e';c.lineWidth=3;c.lineCap='round'
  for(let k=-1;k<=1;k++){
   let a=-.26+k*.67,d=9+80*r.dt
   c.beginPath();c.moveTo(tipX+cos(a)*d,tipY+sin(a)*d);c.lineTo(tipX+cos(a)*(d+7),tipY+sin(a)*(d+7));c.stroke()
  }
  c.globalAlpha=1
 }
 c.restore()
}
function draw(t,u,a,b,sing,tap,r,upperOn,gan,ganOn){
 const beat=t*2*pi/.511,breath=sin(t*2.1),pulse=started?sin(beat):0
 let anticipation=clamp(1-b.wait/.125),release=clamp(1-b.dt/.156)
 let hit=tap?Math.max(Math.sin(anticipation*pi/2)**2,Math.sin(release*pi/2)**2):0
 const back=1-hit,range=tap?(b.wait+b.dt<.26?.86:1):1
 const glow=0,awake=0,flinch=tap?Math.exp(-b.dt*16)*sin(b.dt*29)*b.v:0
 c.drawImage(pictures[2],0,0,1536,1024)

 carolGan(gan,ganOn)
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
