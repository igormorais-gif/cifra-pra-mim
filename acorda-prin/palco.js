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
 // Keep the original painted palm, thumb, ring finger and little finger.
 // Index and middle are independently articulated from the same painted skin.
 piece('farPalm',8,'M557 409 L575 350 Q585 332 622 307 Q641 293 647 282 Q654 277 656 286 Q658 299 643 315 L651 322 Q658 338 650 348 L646 352 Q672 351 680 366 Q682 381 667 379 Q668 395 656 394 Q651 392 650 385 L641 382 Q624 402 601 403 L583 418Z',530,260,180,200)
 piece('farIndex',8,'M628 319 Q649 313 667 308 Q685 304 705 305 L724 304 Q736 304 733 312 Q729 320 716 322 L685 325 Q664 326 649 334 L637 338Z',620,295,120,50)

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
function finger(key,rootX,rootY,pressure,baseAngle,length,thickness,isMiddle){
 c.save();c.translate(rootX,rootY)
 const curl=(1-pressure)*(isMiddle?-.10:.10);
 c.rotate(baseAngle+curl)
 c.scale(length*((isMiddle?.77:.82)+(isMiddle?.23:.18)*pressure),thickness)
 c.translate(-650,-326);paint(key);c.restore()
}
// Dorsal surface: the thumb lies below the index, and the other two fingers
// remain naturally folded above the middle; no palmar crease faces the camera.
function paintedSkin(path,light='#f5bc89',shade='#d88e5d',stroke='#996044'){
 let p=new Path2D(path),g=c.createLinearGradient(588,306,645,391)
 g.addColorStop(0,light);g.addColorStop(.65,'#efad78');g.addColorStop(1,shade)
 c.fillStyle=g;c.fill(p);c.strokeStyle=stroke;c.lineWidth=1.55;c.lineJoin='round';c.stroke(p)
}
function dorsalHand(g){
 // The thumb rests below the index; the little and ring fingers curl toward the palm.
 paintedSkin('M608 367 Q623 380 639 375 Q647 369 656 365 Q662 362 667 367 Q673 375 662 384 Q650 395 634 391 L612 382Z')
 c.save();c.strokeStyle='#b57651';c.lineWidth=1.1;c.beginPath();c.moveTo(654,367);c.quadraticCurveTo(660,369,661,375);c.quadraticCurveTo(657,379,650,379);c.stroke();c.restore()
 paintedSkin('M612 331 Q619 317 631 307 Q641 299 650 304 Q661 310 662 318 Q662 325 654 326 Q646 325 644 316 L638 320 L635 340Z')
 paintedSkin('M636 329 Q645 310 660 307 Q672 305 682 316 Q686 323 681 328 Q675 332 671 323 L664 320 L654 340Z')
 // A continuous dorsal contour, without the transverse line of a cutout at the wrist.
 const palm='M554 407 Q567 384 575 367 Q579 346 598 334 Q619 321 640 320 Q651 320 657 333 L660 348 Q655 366 641 376 Q621 394 599 400 L580 416 Q565 417 554 407Z'
 const path=new Path2D(palm),grad=c.createLinearGradient(590,332,641,389)
 grad.addColorStop(0,'#f7bb88');grad.addColorStop(.6,'#f0ad78');grad.addColorStop(1,'#ce885b')
 c.save();c.clip(path);c.fillStyle=grad;c.fillRect(550,315,119,105)
 c.globalAlpha=.73;c.drawImage(pictures[2],1165,507,56,48,553,317,110,103);c.restore()
 c.strokeStyle='#996044';c.lineWidth=1.45;c.lineCap='round';c.stroke(new Path2D('M565 388 Q569 380 575 367 Q579 346 598 334 Q619 321 640 320 Q651 320 657 333 M659 348 Q655 366 641 376 Q621 394 599 400 L580 416'))
 finger('farIndex',648,328,g.middle,-.02,1.00,.92,true)
 finger('farIndex',649,343,g.index,-.01,.98,.97,false)
 c.save();c.strokeStyle='#bc805a';c.lineWidth=1.05;c.lineCap='round'
 c.beginPath();c.moveTo(625,341);c.quadraticCurveTo(638,334,643,335);c.moveTo(625,357);c.quadraticCurveTo(637,350,645,350);c.stroke();c.restore()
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
 // The palm faces the shoulder; the dorsal surface faces upward/out.
 c.translate(578,386);c.transform(1,-.018,.08,.91,0,0);c.translate(-578,-386)
 dorsalHand(g)
 // Derive actual active fingertip from the transformed drawing, not a fixed sparkle point.
 const press=g.active==='index'?g.index:g.middle
 const pivotX=g.active==='index'?649:648,pivotY=g.active==='index'?343:328
 const angle=(g.active==='index'?-.01:-.02)+(1-press)*(g.active==='index'?.10:-.10)
 const length=(g.active==='index'?.98:1)*(g.active==='index'?.82+.18*press:.77+.23*press)
 const dx=82*length,dy=-15
 const tipX=pivotX+dx*cos(angle)-dy*sin(angle),tipY=pivotY+dx*sin(angle)+dy*cos(angle)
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
