'use strict';
// Perspectivas Modais: alternate game mode using the original Pista rendering,
// illustrated sprites, musical instruments and ambient audio engine.
// The microphone is processed locally; nothing is recorded or transmitted.
const MG_PCS=[0,2,4,5,7,9,11],
 MG_ROOTS=[0,2,4,5,-5,-3,-1],
 MG_DIATONIC=[0,1,2,3,-3,-2,-1],
 MG_MODES=['Jônio','Dórico','Frígio','Lídio','Mixolídio','Eólio','Lócrio'],
 MG_GRADES=['I','IIm7','IIIm7','IV','V7','VIm7','VIIm7(b5)'],
 MG_SUFFIX=['7M','m7','m7','7M','7','m7','m7(b5)'],
 MG_TONES=[[0,4,7,11],[0,3,7,10],[0,3,7,10],[0,4,7,11],[0,4,7,10],[0,3,7,10],[0,3,6,10]],
 MG_COLORS=['#303E92','#F3BE83','#7089D3','#FF9C24','#C82C3C','#555A85','#792E48'],
 MG_SYLLABLES=[['Dó','Ré','Mi','Fá','Sol','Lá','Ti','Dó'],['Dó','Ré','Me','Fá','Sol','Lá','Te','Dó'],['Dó','Ra','Me','Fá','Sol','Le','Te','Dó'],['Dó','Ré','Mi','Fi','Sol','Lá','Ti','Dó'],['Dó','Ré','Mi','Fá','Sol','Lá','Te','Dó'],['Dó','Ré','Me','Fá','Sol','Le','Te','Dó'],['Dó','Ra','Me','Fá','Se','Le','Te','Dó']],
 MG_KEY_NAMES=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'],
 MG_CENTS=42,MG_HOLD_MS=52;
let mg={};
function mgRootNote(midi){
 const pc=mod(midi,12),spelling=MG_KEY_NAMES[pc],letter=CIFRAS.indexOf(spelling[0]),acc=spelling[1]==='#'?1:spelling[1]==='b'?-1:0;
 const oct=Math.floor((midi-acc-NAT[letter])/12)-1;
 return note(oct*7+letter,acc);
}
function mgNoteFromD(midi,d){return note(d,midi-baseMidi(d))}
function mgRealName(n,showOct=false){
 // The same octave convention used by Perspectivas Modais (central C = Dó3).
 return PT[mod(n.d,7)]+(n.a<0?'♭'.repeat(-n.a):'♯'.repeat(n.a))+(showOct?Math.floor(n.d/7)-1:'');
}
function mgChord(n,suffix){return CIFRAS[mod(n.d,7)]+(n.a<0?'b'.repeat(-n.a):'#'.repeat(n.a))+suffix}
function mgModeRoot(tonic,d){return mgNoteFromD(tonic.midi+MG_ROOTS[d],tonic.d+MG_DIATONIC[d])}
function mgModeNote(tonic,d,i){
 const root=mgModeRoot(tonic,d),rel=MG_PCS[mod(d+i,7)]-MG_PCS[d];
 const st=i===7?12:mod(rel,12);
 return mgNoteFromD(root.midi+st,root.d+i);
}
function mgInterval(a,b){
 const n=Math.abs(b.d-a.d)+1,st=Math.abs(b.midi-a.midi),base=NAT[mod(n-1,7)]+12*Math.floor((n-1)/7);
 const delta=st-base,perfect=[1,4,5].includes((n-1)%7+1);
 const q=perfect?(delta===0?'J':delta>0?'aum':'dim'):(delta===0?'M':delta===-1?'m':delta>0?'aum':'dim');
 return n+q+' '+(b.midi>a.midi?'↑':'↓');
}
function mgShuffle(rng=Math.random,complete=false){
 const order=[1,2,3,5,6];
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 return [0,...(complete?order:order.slice(0,2)),4,0];
}
function mgJourney(tonic,route=mgShuffle()){
 const targets=[];
 for(let stage=0;stage<route.length;stage++){
  const d=route[stage],last=stage===route.length-1;
  // Each mode completes its own ascending AND descending scale, landing
  // on the original low fundamental. Every bridge is root-to-root.
  const order=last?[0]:[0,1,2,3,4,5,6,7,6,5,4,3,2,1,0];
  for(let k=0;k<order.length;k++){
   const i=order[k],n=mgModeNote(tonic,d,i),bridge=stage>0&&k===0;
   targets.push({n,d,stage,i,k,bridge,descending:k>7,final:last,modeEnd:!last&&k===14,
    interval:bridge?mgInterval(targets.at(-1).n,n):null});
  }
 }
 return targets;
}
// Efficient monophonic fundamental-frequency estimator, using a decimated
// YIN cumulative normalized difference. A confidence gate rejects noise.
function mgPitch(samples,sampleRate){
 const stride=Math.max(1,Math.round(sampleRate/10000)),fs=sampleRate/stride,N=Math.floor(samples.length/stride);
 if(N<256)return null;
 const x=new Float32Array(N);
 let mean=0;
 for(let i=0;i<N;i++){let z=0;for(let j=0;j<stride;j++)z+=samples[i*stride+j]||0;x[i]=z/stride;mean+=x[i]}
 mean/=N;let power=0;
 for(let i=0;i<N;i++){x[i]-=mean;power+=x[i]*x[i]}
 const rms=Math.sqrt(power/N);
 if(rms<.0028)return null;
 const min=Math.max(3,Math.floor(fs/1850)),max=Math.min(Math.floor(fs/28),Math.floor(N*.47)),win=N-max;
 const diff=new Float32Array(max+1);diff[0]=1;
 let sum=0;
 for(let tau=1;tau<=max;tau++){
  let raw=0;for(let i=0;i<win;i++){const d=x[i]-x[i+tau];raw+=d*d}
  sum+=raw;diff[tau]=sum>1e-12?raw*tau/sum:1;
 }
 let t=-1,minima=1;
 for(let tau=min;tau<max;tau++){
  if(diff[tau]<.19&&diff[tau]<=diff[tau-1]){
   while(tau<max-1&&diff[tau+1]<diff[tau])tau++;
   t=tau;break;
  }
  if(diff[tau]<minima){minima=diff[tau];t=tau}
 }
 if(t<min||t>=max||diff[t]>.28)return null;
 const y0=diff[t-1],y1=diff[t],y2=diff[t+1],den=y0-2*y1+y2;
 const delta=Math.abs(den)>1e-7?clamp(.5*(y0-y2)/den,-.5,.5):0;
 const frequency=fs/(t+delta);
 if(frequency<28||frequency>1850||!Number.isFinite(frequency))return null;
 const midi=69+12*Math.log2(frequency/440);
 return {frequency,midi,confidence:1-y1,rms};
}
function mgHarmonicPlan(d,root,previous=null,bassOverride=null){
 const bass=bassOverride??(36+mod(root,12)),rel=MG_TONES[d].slice(1),major=d===0||d===3;
 const roles=rel.map((x,i)=>({pc:mod(root+x,12),role:i===2?'seventh':i===1?'fifth':'third'}));
 if(major)roles.push({pc:mod(root+9,12),role:'sixth'});
 const ref=previous?.length?previous.slice(1).sort((a,b)=>a-b):[54,59,64],neutral=[54,59,64];
 let best=null;
 function visit(i,p,penalty){
  if(best&&penalty>=best.cost)return;
  if(i===roles.length){
   const main=p.slice(0,3).sort((a,b)=>a-b);let cost=penalty;
   for(let j=0;j<3;j++)cost+=Math.abs(main[j]-ref[Math.min(j,ref.length-1)])*2.4+Math.abs(main[j]-neutral[j])*.75;
   for(const m of ref)if(!main.includes(m)&&main.some(n=>mod(n-m,12)===0))cost+=8;
   if(major)cost+=Math.abs(p[2]-p[3]-2)*6;
   if(!best||cost<best.cost)best={cost,regular:[bass,...main],sixth:major?[bass,...[p[0],p[1],p[3]].sort((a,b)=>a-b)]:null};
   return;
  }
  for(let n=49;n<=72;n++)if(mod(n,12)===roles[i].pc){
   let cost=penalty+Math.max(0,bass+4-n)*50+Math.max(0,n-68)*.8;
   for(let j=0;j<i;j++){
    if(major&&j===2&&i===3)continue;
    const delta=Math.abs(n-p[j]);if(delta%12===1||delta===0)cost+=10000;
   }
   visit(i+1,[...p,n],cost);
  }
 }
 visit(0,[],0);return best;
}
function mgReferenceMidi(){return mg.referenceMidi??48}
function mgCalibrationTarget(p){
 if(!p)return null;
 if(mg.referenceMidi==null)return Math.round(p.midi);
 // The singer chooses the octave, but not a different chromatic note.
 return mg.referenceMidi+12*Math.round((p.midi-mg.referenceMidi)/12);
}
function mgCurrent(){return mg.targets?.[mg.index]||null}
function mgStableReset(){mg.stableSince=0;mg.stableMidi=null;mg.goodFrames=0;mg.lastPitchGood=0;mg.pitchHistory=[]}
function mgSetFeedback(t,k=''){const el=$('mgFeedback');if(el.textContent!==t)el.textContent=t;if(el.dataset.kind!==k)el.dataset.kind=k}
function mgPitchName(m){return mgRealName(mgRootNote(Math.round(m)),true)}
function mgTargetLabel(t){return mg.relative?MG_SYLLABLES[t.d][t.i]:mgRealName(t.n)}
function mgGrade(d,adapted){return d===0||d===3?MG_GRADES[d]+(adapted?'6':'7M'):MG_GRADES[d]}

const MG_EAR_BEAT_MS=550;
function mgIsEar(){return mg.gameType!=='voice'}
function mgEarHidden(){return mgIsEar()&&['listen-source','listen-target','listen-harmony','question'].includes(mg.earPhase)}
function mgEarTonic(){return mg.tonic||mgRootNote(mgReferenceMidi())}
function mgEarSymbol(d){return mgChord(mgModeRoot(mgEarTonic(),d),MG_SUFFIX[d])}
function mgEarVoice(m,dur=.32,volume=.10,bass=false,delay=0){
 if(!sound||!ensureAudio())return;
 const t=ac.currentTime+.008+delay,env=ac.createGain(),filter=ac.createBiquadFilter(),mix=ac.createGain(),f=440*Math.pow(2,(m-69)/12);
 filter.type='lowpass';filter.frequency.value=bass?Math.max(440,f*5.5):Math.min(2400,Math.max(950,f*7));filter.Q.value=.32;
 mix.connect(filter);filter.connect(env);env.connect(noteBus);if(!bass&&arrivalVerb)env.connect(arrivalVerb);
 const parts=bass?[[1,.82,'sine'],[2,.21,'sine'],[3,.065,'sine']]:[[1,.74,'triangle'],[2,.21,'sine'],[3,.055,'sine']];
 const osc=[],nodes=[];
 const vib=ac.createOscillator(),vibDepth=ac.createGain();vib.frequency.value=4.8;vibDepth.gain.value=bass?0:5;vib.connect(vibDepth);osc.push(vib);
 for(const [harm,amp,type] of parts){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f*harm;g.gain.value=amp;o.connect(g);g.connect(mix);vibDepth.connect(o.detune);osc.push(o);nodes.push(g)}
 const attack=bass?.024:.035,release=bass?.22:.13,hold=t+Math.max(attack+.02,dur-.04);
 env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(volume,t+attack);env.gain.exponentialRampToValueAtTime(volume*(bass?.75:.83),t+attack+.045);
 env.gain.setValueAtTime(volume*(bass?.75:.83),hold);env.gain.setTargetAtTime(.0001,hold,release*.36);
 const item={gain:env,osc};noteNodes.add(item);for(const o of osc){o.start(t);o.stop(t+dur+release+.09)}
 osc[1].onended=()=>{noteNodes.delete(item);for(const n of [...nodes,env,filter,mix,vibDepth])try{n.disconnect()}catch(e){}};
}

function mgEarTempo(){return [72,88,104].includes(mg.earTempo)?mg.earTempo:88}
let mgBrushBuffer=null,mgBrushContext=null;
function mgEarPercussion(brush=false){
 if(!sound||!ensureAudio())return;
 if(!mgBrushBuffer||mgBrushContext!==ac){
  mgBrushContext=ac;mgBrushBuffer=ac.createBuffer(1,Math.ceil(ac.sampleRate*.18),ac.sampleRate);
  const b=mgBrushBuffer.getChannelData(0);for(let j=0;j<b.length;j++)b[j]=(Math.random()*2-1)*(.88+.12*Math.cos(j*.23));
 }
 const t=ac.currentTime+.008,src=ac.createBufferSource(),eq=ac.createBiquadFilter(),gain=ac.createGain();
 src.buffer=mgBrushBuffer;eq.type='bandpass';eq.frequency.value=brush?1550:3450;eq.Q.value=brush?.64:.48;
 src.connect(eq);eq.connect(gain);gain.connect(noteBus);
 const peak=brush?.029:.019,dur=brush?.14:.075;
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(peak,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+dur);
 const item={gain,osc:[src]};noteNodes.add(item);src.start(t);src.stop(t+dur+.012);
 src.onended=()=>{noteNodes.delete(item);try{gain.disconnect();eq.disconnect()}catch(e){}};
}
function mgEarGroove(t,eighth){
 if(!sound||!ac)return;
 const beat=t.k%8;
 // A small original syncopated accompaniment: the low root remains the
 // anchor; a chord-tone pickup gives motion without changing the mode.
 if(beat===0||beat===3||beat===6){
  const root=bedNotes[0]??mgModeRoot(mg.tonic,t.d).midi-12;
  const fifth=t.d===6?6:7,m=beat===3?root+fifth:root;
  const audible=m<39?m+12:m;
  mgEarVoice(audible,eighth*(beat===3?1.03:1.55),beat===3?.057:.077,true);
 }
 if(beat===2||beat===6)mgEarPercussion(true);
 else if(beat%2===1)mgEarPercussion(false);
 // Let the chord breathe on the beat without re-attacking all its voices.
 if(padBus){
  const now=ac.currentTime,amp=beat===0||beat===4?.68:beat===3||beat===7?.63:.58;
  padBus.gain.cancelScheduledValues(now);padBus.gain.setTargetAtTime(amp,now,.095);
 }
}
function mgEarScaleStrip(t){
 const strip=$('mgScaleStrip');
 if(!t||mgEarHidden()||state==='victory'){strip.hidden=true;return}
 strip.hidden=false;strip.replaceChildren();
 const d=t.d,tonic=mgEarTonic();
 for(let i=0;i<8;i++){
  const n=mgModeNote(tonic,d,i),cell=document.createElement('span');
  cell.textContent=mg.relative?MG_SYLLABLES[d][i]:mgRealName(n);
  cell.className=(i===t.i?'on ':'')+(i===0||i===7?'root':'');
  cell.style.setProperty('--sc',MG_COLORS[d]);
  cell.setAttribute('aria-label',mgRealName(n,true)+' · '+MG_SYLLABLES[d][i]);if(i===t.i)cell.setAttribute('aria-current','true');
  strip.append(cell);
 }
}
function mgEarRepeat(){
 if(state!=='running'||!mgIsEar()||!mg.tonic)return;
 const stage=mg.revealedStage||0,start=mg.targets.findIndex(t=>t.stage===stage);
 if(start<0||mg.targets[start].final)return;
 mgStopAudio();mg.harmonyKey=null;mgMix();
 mg.index=start;mg.earPlayingIndex=-1;mg.earPhase='scale';mg.earAt=performance.now()+160;
 mg.pos=Math.max(0,start-1);mg.posTo=mg.pos;mg.posFrom=mg.pos;mg.velocity=0;mg.lastGood=performance.now();mg.gateBurst=0;
 mgEarRefresh();mgSetFeedback('Repita a escala no seu ritmo.','ready');
}
function mgEarBass(){if(!bedNotes.length)return;const root=bedNotes[0];mgEarVoice(root+12,.45,.075,true)}
function mgEarRefresh(){
 const t=mgCurrent(),hidden=mgEarHidden(),n=mg.targets?.length||61,done=Math.min(mg.index||0,n),currentStage=Math.max(0,mg.revealedStage||0),currentDegree=mg.route[currentStage]??0;
 $('mgCount').textContent=(mg.completed||0)+'/'+(mg.route.length-1);
 $('mgNoteCount').textContent=(mg.earCorrect||0)+'/'+(mg.route.length-1);
 $('mgCombo').textContent=mg.earCorrect?(mg.earFirst||0)+'/'+mg.earCorrect:'—';
 $('mgCombo').classList.toggle('hot',!!mg.earCorrect);
 $('mgTonic').textContent=mgRealName(mgEarTonic())+' maior';
 $('mgProgress').style.width=(100*done/n)+'%';$('progress').setAttribute('aria-valuenow',done);$('progress').setAttribute('aria-valuemax',n);
 $('mgRoute').replaceChildren();$('mgRoute').style.gridTemplateColumns='repeat('+mg.route.length+',1fr)';
 for(let i=0;i<mg.route.length;i++){
  const d=mg.route[i],p=document.createElement('i'),visible=i<=currentStage||state==='victory';p.style.setProperty('--mg-degree',visible?MG_COLORS[d]:'#aab6ac');
  p.className=(i===currentStage||hidden&&i===currentStage+1?'active ':'')+(i<currentStage||state==='victory'?'done':'');
  p.textContent=visible?['I','II','III','IV','V','VI','VII'][d]:'?';p.setAttribute('aria-label',visible?MG_MODES[d]:'Grau oculto');$('mgRoute').append(p);
 }
 $('mgMic').hidden=true;$('mgTuner').hidden=true;$('mgHeard').hidden=true;
 $('mgChoices').hidden=!hidden;$('mgScaleStrip').hidden=hidden||state==='victory';
 $('mgTargetReal').hidden=hidden;$('mgListen').hidden=!hidden;
 $('mgListen').disabled=mg.earPhase!=='question';$('mgListen').textContent='♫ Ouvir de novo';$('mgListen').setAttribute('aria-label','Ouvir novamente os baixos e a harmonia');
 if(hidden){
  $('mgStageName').textContent='Partindo de '+mgEarSymbol(currentDegree);
  $('mgChord').textContent='Qual grau você ouviu?';
  $('mgTarget').textContent=mg.earPhase==='question'?'Escolha o acorde':mg.earPhase==='listen-harmony'?'Harmonia':'Baixos';
  $('mgChoices').replaceChildren();
  for(let d=0;d<7;d++){
   const b=document.createElement('button');b.type='button';b.className='mg-choice'+([1,3].includes(d)?' light':'')+(mg.earWrong?.includes(d)?' tried':'');b.style.setProperty('--gc',MG_COLORS[d]);
   b.innerHTML='<small>'+mgGrade(d,false)+'</small><b>'+mgEarSymbol(d)+'</b><span>'+MG_MODES[d]+'</span>';
   b.disabled=mg.earPhase!=='question'||mg.earWrong?.includes(d);b.onclick=()=>mgEarChoose(d);$('mgChoices').append(b);
  }
 }else if(state==='victory'){
  $('mgStageName').textContent='Cadência completa';$('mgChord').textContent='V7 → I';$('mgTarget').textContent='✓';$('mgTargetReal').textContent='De volta à tônica';
 }else{
  const played=mg.targets[mg.earPlayingIndex??-1],visible=mg.earPhase==='reveal'&&t?t:played&&played.stage<=currentStage?played:t&&t.stage<=currentStage?t:mg.targets[Math.max(0,mg.index-1)],d=visible?.d??0;
  $('mgStageName').textContent=mg.earPhase==='reveal'&&t?.bridge?(mgRealName(mg.targets[mg.index-1].n,true)+' → '+mgRealName(t.n,true)+' · '+t.interval):MG_MODES[d]+' · '+(visible?.descending?'↓':'↑');
  $('mgChord').textContent=mgEarSymbol(d)+' · '+MG_MODES[d];$('mgTarget').textContent=visible?mgTargetLabel(visible):mgRealName(mgEarTonic());$('mgTargetReal').textContent=visible?(mg.relative?'Nota real: '+mgRealName(visible.n,true):'Dó móvel: '+MG_SYLLABLES[visible.d][visible.i]):'';
  mgEarScaleStrip(visible);
 }
 document.documentElement.style.setProperty('--mg-active',MG_COLORS[currentDegree]);
 $('mgReading').textContent=mg.relative?'Dó móvel':'Notas reais';$('mgReading').setAttribute('aria-pressed',String(mg.relative));$('mgHeadphones').checked=mg.headphones;
 mgEarSettings();
}
function mgEarSettings(){
 const ready=state==='ready',ear=mgIsEar();
 document.documentElement.classList.toggle('mg-ear',ear);
 $('mgModeChoice').hidden=true;$('mgMode').value='ear';
 $('mgTempo').value=String(mgEarTempo());$('mgRepeat').disabled=state!=='running';$('mgTempo').disabled=false;
 $('mgRepeat').hidden=!ear;$('mgTempoLabel').hidden=!ear;if(!ear)$('mgScaleStrip').hidden=true;
 $('mgFull').checked=!!mg.complete;$('mgLengthChoice').hidden=!ready;$('mgKeyChoice').hidden=!ready;
 $('mgKey').value=mg.referenceMidi==null?'free':String(mg.referenceMidi);
 $('mgKey').querySelector('option[value="free"]').disabled=ear;
 $('mgNoteLabel').textContent=ear?'Acertos':'Notas';$('mgComboLabel').textContent=ear?'De primeira':'Escala';
 $('mgHeard').hidden=ear;$('mgTuner').hidden=ear;$('mgMic').hidden=ear;$('mgChoices').hidden=!ear||!mgEarHidden();
}
function mgEarQuestion(replay=false){
 if(!mgCurrent()?.bridge)return;
 mg.earPhase='listen-source';
 if(!replay&&mg.earQuestionIndex!==mg.index){mg.earQuestionIndex=mg.index;mg.earWrong=[];mg.earAttempts=0;mg.earSourceHarmony=mg.harmony;mg.earTargetHarmony=null}
 const prev=mg.targets[mg.index-1];
 // First isolate the fundamentals, in the same octaves as the modal
 // circle and the actual staff. Quarter note + dotted half note.
 // Keep the previous plan for voice leading, but silence the pad itself.
 mgStopAudio();showHarmony('');mg.harmonyKey=null;
 if(mg.earSourceHarmony)mg.harmony=mg.earSourceHarmony;
 mgMix();mgEarVoice(prev.n.midi,MG_EAR_BEAT_MS/1000-.035,.113,true);
 mg.earAt=performance.now()+MG_EAR_BEAT_MS;mgEarRefresh();mgSetFeedback('Ouça o baixo de partida…','ready');
}
function mgEarChoose(d){
 if(!mgIsEar()||state!=='running'||mg.earPhase!=='question')return;
 const t=mgCurrent();if(!t?.bridge)return;
 mg.earAttempts=(mg.earAttempts||0)+1;
 if(d!==t.d){if(!mg.earWrong.includes(d))mg.earWrong.push(d);mgEarRefresh();mgSetFeedback('Ainda não. Ouça novamente ou tente outro grau.','ready');return}
 mg.earCorrect=(mg.earCorrect||0)+1;if(mg.earAttempts===1)mg.earFirst=(mg.earFirst||0)+1;
 mg.revealedStage=t.stage;mg.earPhase='reveal';mg.earAt=performance.now()+480;
 mgPlayHarmony({...t,i:1},true);mgEarRefresh();mgSetFeedback('Acertou! '+t.interval+' · '+MG_MODES[d],'good');
 burst=1;mg.gateBurst=1;mg.gateDegree=d;
}
function mgEarAdvance(time){
 const t=mgCurrent();if(!t)return;
 if(t.bridge&&t.stage>mg.revealedStage){mgEarQuestion();return}
 const k=t.k,eighth=30/mgEarTempo(),step=t.modeEnd?eighth*2:eighth;
 mg.earPlayingIndex=mg.index;mg.index++;if(t.modeEnd)mg.completed=Math.max(mg.completed,t.stage+1);mg.lastGood=time;mg.posTo=mg.index-1;mg.posT=0;mg.combo=k+1;
 score=Math.max(score,Math.min(15,Math.round(mg.index/mg.targets.length*15)));orchestrationLevel=Math.max(1,score);hairTarget=Math.max(hairTarget,1+.91*mg.index/mg.targets.length);burst=.45;landBurst=.50;
 if(t.final){mgVictory(t);return}
 mgPlayHarmony(t,true);
 // Start the melodic reward after the 7M -> 6 crossfade has begun.
 const melodyVol=.12+(k===0||k===7||t.modeEnd?.012:0);
 mgEarVoice(t.n.midi,step*(t.modeEnd?.94:1.045),melodyVol,false,(t.d===0||t.d===3)&&t.i%7===0?.06:0);
 mgEarGroove(t,eighth);
 if(t.modeEnd){mg.gateBurst=1;mg.gateDegree=t.d}
 mg.earAt=time+(step+(t.modeEnd?eighth*.5:0))*1000;
 mgEarRefresh();if(t.modeEnd)mgSetFeedback('Modo completo!','good');else if(k===0)mgSetFeedback(MG_MODES[t.d],'good');else if(k===7)mgSetFeedback('Volta à fundamental','good');
}
function mgEarTick(time){
 if(state!=='running'||time<(mg.earAt||0))return;
 if(mg.earPhase==='scale')mgEarAdvance(time);
 else if(mg.earPhase==='reveal'){mg.earPhase='scale';mgEarAdvance(time)}
 else if(mg.earPhase==='listen-source'){
  const t=mgCurrent();mg.earPhase='listen-target';
  mgEarVoice(t.n.midi,3*MG_EAR_BEAT_MS/1000-.035,.116,true);
  mg.earAt=time+3*MG_EAR_BEAT_MS;mgEarRefresh();mgSetFeedback('Ouça a distância entre os baixos…','ready');
 }else if(mg.earPhase==='listen-target'){
  const t=mgCurrent();mg.earPhase='listen-harmony';
  if(mg.earTargetHarmony)mg.harmony=mg.earTargetHarmony;
  mgPlayHarmony({...t,i:1},true);mg.earTargetHarmony=mg.harmony;
  mg.earAt=time+780;mgEarRefresh();mgSetFeedback('Agora, ouça a harmonia.','ready');
 }else if(mg.earPhase==='listen-harmony'){
  mg.earPhase='question';mg.earAt=Infinity;mgEarRefresh();mgSetFeedback('Escolha o grau que soou.','ready')
 }
}
function mgEarBegin(){
 if(!sound){sound=true;$('sound').textContent='♪';$('sound').setAttribute('aria-pressed','true')}
 if(!ensureAudio()){overlay('Ative o áudio','Não foi possível iniciar o áudio do navegador.','Tentar de novo',mgBegin);return}
 const ready=!mg.tonic;
 if(ready){mg.tonic=mgRootNote(mgReferenceMidi());mg.targets=mgJourney(mg.tonic,mg.route);mgVisualSetup();mg.earPhase='scale';mg.earAt=performance.now()+150}
 state='running';$('overlay').hidden=true;$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pausar');
 if(!ready){if(mgEarHidden())mgEarQuestion(true);else{mg.earPhase='scale';mg.earAt=performance.now()+120}}
 mgEarRefresh();if(ready)mgSetFeedback('Ouça o I e a sua escala.','ready');
}
function mgRefresh(){
 if(mgIsEar())return mgEarRefresh();
 mgEarSettings();$('mgListen').hidden=false;$('mgListen').textContent='♫ Ouvir';$('mgListen').setAttribute('aria-label','Ouvir a nota de referência');$('mgTargetReal').hidden=false;
 const target=mgCurrent(),calibrating=state==='calibrating',n=mg.targets?.length||61,done=Math.min(mg.index||0,n);
 $('mgCount').textContent=(mg.completed||0)+'/'+((mg.route?.length||5)-1);
 $('mgNoteCount').textContent=done+'/'+n;
 $('mgCombo').textContent=state==='victory'?'15/15':target?.final?'15/15':(target?.k||0)+'/15';$('mgCombo').classList.toggle('hot',state==='victory'||!!target?.final||target?.k>=8);
 $('mgTonic').textContent=mg.tonic?mgRealName(mg.tonic,true)+' maior':mg.referenceMidi==null?'Dó livre':mgRealName(mgRootNote(mg.referenceMidi))+' maior';
 $('mgProgress').style.width=(100*done/n)+'%';
 $('progress').setAttribute('aria-valuenow',done);
 $('progress').setAttribute('aria-valuemax',n);
 $('mgRoute').replaceChildren();$('mgRoute').style.gridTemplateColumns='repeat('+mg.route.length+',1fr)';
 for(let i=0;i<(mg.route||[]).length;i++){
  const d=mg.route[i],p=document.createElement('i');p.style.setProperty('--mg-degree',MG_COLORS[d]);
  p.className=(target&&i===target.stage?'active ': '')+(target&&i<target.stage||state==='victory'?'done':'');
  p.textContent=['I','II','III','IV','V','VI','VII'][d];p.setAttribute('aria-label',MG_MODES[d]);$('mgRoute').append(p);
 }
 if(calibrating||!mg.tonic){
  $('mgStageName').textContent='Seu Dó de partida';
  const free=mg.referenceMidi==null,name=mgRealName(mgRootNote(mgReferenceMidi()));
  $('mgChord').textContent=free?'Cante uma nota confortável':'Cante '+name+' na sua oitava';
  $('mgTarget').textContent=mg.relative||free?'Dó':name;$('mgTargetReal').textContent=free?'A tonalidade será reconhecida':'Referência: '+mgRealName(mgRootNote(mgReferenceMidi()),true);
 }else if(target){
  const adapted=(target.d===0||target.d===3)&&target.i%7===0;
  const prev=target.bridge?mg.targets[mg.index-1]?.n:null;
  $('mgStageName').textContent=target.bridge&&prev?mgRealName(prev,true)+' → '+mgRealName(target.n,true)+' · '+target.interval:MG_MODES[target.d]+' · '+(target.descending?'↓':'↑');
  $('mgChord').textContent=mgGrade(target.d,adapted)+' · '+mgChord(mgModeRoot(mg.tonic,target.d),adapted?'6':MG_SUFFIX[target.d])+' · '+MG_MODES[target.d];
  $('mgTarget').textContent=mgTargetLabel(target);
  $('mgTargetReal').textContent=mg.relative?'Nota real: '+mgRealName(target.n,true):'Dó móvel: '+MG_SYLLABLES[target.d][target.i];
 }else if(state==='victory'){
  $('mgStageName').textContent='Jornada completa';$('mgTarget').textContent='✓';$('mgTargetReal').textContent='Cadência final';
 }
 document.documentElement.style.setProperty('--mg-active',target?MG_COLORS[target.d]:'#303E92');
 $('mgMic').textContent=mg.stream?'● Microfone ligado':'○ Microfone desligado';
 $('mgMic').classList.toggle('on',!!mg.stream);
 $('mgListen').disabled=!(calibrating||target);
 $('mgReading').textContent=mg.relative?'Dó móvel':'Notas reais';
 $('mgReading').setAttribute('aria-pressed',String(mg.relative));
 $('mgHeadphones').checked=mg.headphones;if($('mgFull')){$('mgFull').checked=!!mg.complete;$('mgLengthChoice').hidden=state!=='ready';$('mgKeyChoice').hidden=state!=='ready';$('mgKey').value=mg.referenceMidi==null?'free':String(mg.referenceMidi)}
}
function mgSetTuner(cents,heard){
 const v=Number.isFinite(cents)?clamp(cents,-100,100):0;
 $('mgTunerNeedle').style.left=(50+v/2)+'%';$('mgTunerNeedle').style.opacity=heard?'1':'.2';
 $('mgTuner').classList.toggle('in-tune',heard&&Math.abs(cents)<=MG_CENTS);
 $('mgHeard').textContent=heard?mgPitchName(heard.midi)+(Number.isFinite(cents)?' · '+(Math.round(cents)>0?'+':'')+Math.round(cents)+'¢':''):'À escuta…';
}
function mgKillMic(){
 mg.micToken=(mg.micToken||0)+1;
 if(mg.stream)for(const t of mg.stream.getTracks())t.stop();
 for(const key of ['source','analyser','silent'])try{mg[key]?.disconnect()}catch(e){}
 mg.stream=null;mg.source=null;mg.analyser=null;mg.silent=null;mg.buffer=null;mgStableReset();
 if($('mgMic')){$('mgMic').textContent='○ Microfone desligado';$('mgMic').classList.remove('on')}
}
function mgStopAudio(){
 clearTimeout(mg.pulseTimer);clearTimeout(mg.changeTimer);mg.pulseTimer=0;mg.changeTimer=0;silenceAll();
}
async function mgMicStart(){
 const token=(mg.micToken||0)+1;mg.micToken=token;
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Abra em Safari, em uma página HTTPS, para permitir o microfone.');
 // Activate the existing Pista AudioContext from the user's gesture, even
 // if the accompaniment has been muted. The input is never audible.
 const wasSound=sound;if(!ac){sound=true;ensureAudio();sound=wasSound}
 if(!ac)throw Error('O áudio não pôde ser iniciado.');
 try{await ac.resume()}catch(e){}
 const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false,channelCount:1},video:false});
 if(token!==mg.micToken||!embeddedActive||document.hidden){stream.getTracks().forEach(t=>t.stop());return false}
 mg.stream=stream;mg.source=ac.createMediaStreamSource(stream);mg.analyser=ac.createAnalyser();mg.analyser.fftSize=4096;mg.analyser.smoothingTimeConstant=0;
 mg.silent=ac.createGain();mg.silent.gain.value=0;mg.source.connect(mg.analyser);mg.analyser.connect(mg.silent);mg.silent.connect(ac.destination);
 mg.buffer=new Float32Array(mg.analyser.fftSize);
 stream.getAudioTracks().forEach(track=>{track.onended=()=>{if(mg.stream===stream&&['running','calibrating'].includes(state))modalPause(true,'O acesso ao microfone foi interrompido.')}});
 mg.lastSample=0;mg.lastTuner=0;mgStableReset();mgRefresh();return true;
}
function mgSilenceForListen(){
 if(!ac||!master)return;master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(.0001,ac.currentTime,.014);
}
function mgChordFor(t){
 if(!t)return null;
 const root=mgModeRoot(mg.tonic,t.d),adapt=(t.d===0||t.d===3)&&t.i%7===0;
 if(!mg.harmony||mg.harmony.d!==t.d){
  const previous=mg.harmony?.notes||bedNotes;
  mg.harmony={d:t.d,plan:mgHarmonicPlan(t.d,root.midi,previous,36+mod(mg.tonic.midi,12)+MG_ROOTS[t.d])};
 }
 const plan=mg.harmony.plan,notes=adapt&&plan?.sixth?plan.sixth:plan?.regular||[36+mod(root.midi,12),root.midi+7];
 mg.harmony.notes=notes;
 return {notes,symbol:mgChord(root,adapt?'6':MG_SUFFIX[t.d])};
}
function mgMix(){
 if(!ac||!master||!sound)return;
 // With the phone speaker, keep the pad clearly audible but lower than the
 // headphones mix so the live mic / browser echo canceller can separate it.
 master.gain.cancelScheduledValues(ac.currentTime);
 master.gain.setTargetAtTime(mgIsEar()?.78:mg.headphones?.78:.60,ac.currentTime,.065);
}
function mgPlayHarmony(t,arrival=false){
 if(!sound||!t||!mg.tonic)return;
 const h=mgChordFor(t),key=h.notes.join(',')+'|'+orchestrationLevel;
 bedNotes=h.notes;lastHarmony=h;showHarmony(mgEarHidden()?'':h.symbol);
 clearTimeout(mg.pulseTimer);
 if(key!==mg.harmonyKey||!voiceMap.size){
  const degreeChange=mg.playedDegree!==t.d||!voiceMap.size;
  syncPad(h.notes);mg.harmonyKey=key;mg.playedDegree=t.d;mgMix();
  if(!mg.headphones&&degreeChange){
   // Brief echo-reference window after a chord attack, not the former
   // one-second mute. A level gate then rejects quiet speaker leakage.
   mg.echoProbeUntil=performance.now()+75;mg.echoMin=Infinity;
   mg.blockUntil=Math.max(mg.blockUntil||0,performance.now()+60);
  }
 }else mgMix();
}
function mgPlayReference(){
 if(!sound){sound=true;$('sound').textContent='♪';$('sound').setAttribute('aria-pressed','true')}
 if(!ensureAudio())return;
 clearTimeout(mg.pulseTimer);clearTimeout(mg.changeTimer);mgStableReset();
 const t=mgCurrent(),initial=!mg.tonic,m=initial?mgReferenceMidi():t?.n.midi??mgReferenceMidi();
 const delay=initial?850:1000;
 mg.blockUntil=performance.now()+delay;
 if(!initial&&t)mgPlayHarmony(t.bridge&&mg.index?mg.targets[mg.index-1]:t,true);
 // Dry, soft electric-key reference before the initial sung note; no long echo
 // that could be mistaken for a voice. Later cues keep the established pad.
 tone(m,0,initial?.40:.34,initial?.19:.13,!initial,.59);mgMix();
 mg.blockUntil=performance.now()+delay;
 if(initial){mg.pulseTimer=setTimeout(()=>{mgSilenceForListen();if(state==='calibrating')mgSetFeedback(mg.referenceMidi==null?'Sua vez! Cante seu Dó.':'Sua vez! Cante '+mgRealName(mgRootNote(m))+' na sua oitava.','ready')},delay)}
 mgSetFeedback('Ouça. Depois cante.','ready');
}
function mgVisualSetup(){
 // Keep the true diatonic positions. For an extreme register, use an
 // explicitly octave-transposing clef so the entire score stays visible.
 const ds=mgIsEar()?MG_ROOTS.flatMap((_,d)=>[mgModeNote(mgEarTonic(),d,0).d,mgModeNote(mgEarTonic(),d,7).d]):mg.targets.map(t=>t.n.d),low=Math.min(...ds),high=Math.max(...ds),mid=(low+high)/2;
 let best=null;
 for(const c of ['fa','sol'])for(const shift of [0,7,-7,14,-14]){
  const center=c==='fa'?22:34,cost=Math.abs(mid+shift-center)+Math.abs(shift)*.70;
  if(!best||cost<best.cost)best={c,shift,center,cost};
 }
 clef=best.c;staffCenter=best.center;mg.visualShift=best.shift;mg.low=low+best.shift;mg.high=high+best.shift;
 const octave=best.shift===0?'':best.shift>0?' · '+(best.shift===7?'8vb':'15mb'):' · '+(best.shift===-7?'8va':'15ma');
 $('clefLabel').textContent='Clave de '+(clef==='fa'?'Fá':'Sol')+octave;
}
function mgCalibrate(midi){
 mg.tonic=mgRootNote(Math.round(midi));mg.targets=mgJourney(mg.tonic,mg.route);mg.index=0;mg.pos=0;mg.posFrom=0;mg.posTo=0;mg.posT=1;mgVisualSetup();
 state='running';mgSetFeedback('Dó definido. Bora!','good');
 mgAccept(true);
}
function mgAccept(calibrated=false){
 if(state!=='running')return;
 const t=mgCurrent();if(!t)return;
 const stamp=performance.now(),oldIndex=mg.index;mg.index++;mg.completed+=t.modeEnd?1:0;
 // Progress measures the notes of the mode, not how quickly they are sung.
 mg.combo=t.k+1;if(t.modeEnd){mg.gateBurst=1;mg.gateDegree=t.d}
 mg.posFrom=mg.pos;mg.posTo=oldIndex;mg.posT=0;mg.lastGood=stamp;mgStableReset();
 mg.blockUntil=Math.max(mg.blockUntil||0,stamp+22);
 score=Math.min(15,Math.round(mg.index/mg.targets.length*15));orchestrationLevel=Math.max(1,score);
 burst=t.modeEnd||t.bridge?1:.65;landBurst=.65;hairTarget=1+.91*mg.index/mg.targets.length;
 const next=mgCurrent();
 if(t.final){mgVictory(t);return}
 // The source remains sounding until the sung arrival; then the new
 // functional harmony takes over, with only 7M <-> 6 adapted as needed.
 clearTimeout(mg.changeTimer);mg.pendingRestore=null;
 const rootOfMajor=(t.d===0||t.d===3)&&t.i%7===0;
 if(calibrated||t.bridge||rootOfMajor){
  mgPlayHarmony(t,true);mg.soundDegree=t.d;
  if(rootOfMajor&&next&&!next.bridge&&next.i%7!==0)mg.pendingRestore=next;
 }else if(next&&!next.bridge)mgPlayHarmony(next);
 else mgPlayHarmony(t);
 mgRefresh();
 if(next?.bridge)mgSetFeedback('Modo completo! Salto: '+next.interval,'good');
 else if(t.bridge)mgSetFeedback('Nova harmonia!','good');
 else if(t.i===7)mgSetFeedback('Agora desça até a mesma fundamental.','good');
 else mgSetFeedback('','good');
}
function mgInputRms(b){
 let a=0,n=0;for(let i=0;i<b.length;i+=4){a+=b[i]*b[i];n++}return Math.sqrt(a/Math.max(1,n))
}
function mgAnalyze(time){
 if(!mg.analyser||!mg.stream||time-(mg.lastSample||0)<20)return;
 mg.lastSample=time;
 mg.analyser.getFloatTimeDomainData(mg.buffer);
 const rms=mgInputRms(mg.buffer);
 if(mg.echoProbeUntil&&time<=mg.echoProbeUntil){
  mg.echoMin=Math.min(mg.echoMin??Infinity,rms);
  if(!mg.headphones&&mg.tonic)mg.echoFloor=Math.min(mg.echoMin,(mg.voiceRms||.025)*.42);
 }
 if(time<(mg.blockUntil||0)){return}
 const expected=mgCurrent()?.n.midi??mgReferenceMidi(),frames=state==='calibrating'||expected<45?4096:expected<55?3072:2048;
 const p=mgPitch(mg.buffer.subarray(Math.max(0,mg.buffer.length-frames)),ac.sampleRate);
 const target=state==='calibrating'?mgCalibrationTarget(p):mgCurrent()?.n.midi;
 if(target==null||!p||p.confidence<.72){
  if(time-(mg.lastPitchGood||0)>90)mgStableReset();
  if(time-(mg.lastTuner||0)>100){mg.lastTuner=time;mgSetTuner(null,null)}
  if(!mg.headphones&&mg.tonic&&rms<(mg.voiceRms||.025)*.42){mg.echoFloor=mg.echoFloor==null?rms:.85*mg.echoFloor+.15*rms}
  return;
 }
 const cents=(p.midi-target)*100;
 if(time-(mg.lastTuner||0)>65){mg.lastTuner=time;mgSetTuner(cents,p)}
 const tolerance=state==='calibrating'?45:MG_CENTS;
 // Keep octave and direction strict: a note outside the chosen semitone
 // can never advance the game. Quiet signals in the accompaniment's pitch
 // classes require vocal energy above the measured speaker echo.
 const sounding=!mg.headphones&&sound&&mg.tonic&&bedNotes.length;
 const chordPC=sounding&&bedNotes.some(n=>mod(n-target,12)===0);
 const vocalFloor=sounding?Math.max(.0028,(mg.echoFloor||0)*1.48+.0008,(mg.voiceRms||.018)*.14):.0028;
 const vocal=(!chordPC||p.rms>=vocalFloor) && (!sounding||p.rms>=vocalFloor*.72);
 if(!vocal||Math.abs(cents)>tolerance||state==='calibrating'&&(target<32||target>76)){
  if(Math.abs(cents)>=50||time-(mg.lastPitchGood||0)>90)mgStableReset();
  if(time-(mg.lastGood||0)>500&&vocal)mgSetFeedback(state==='calibrating'?(mg.referenceMidi==null?'Sustente uma nota confortável.':Math.abs(cents)<100?(cents>0?'Um pouco mais grave.':'Um pouco mais agudo.'):'Cante '+mgRealName(mgRootNote(mgReferenceMidi()))+' na sua oitava.'):Math.abs(cents)<100?(cents>0?'Um pouco mais grave.':'Um pouco mais agudo.'):'Siga a altura da próxima plataforma.','ready');
  return;
 }
 if(mg.pendingRestore&&state==='running'&&mg.pendingRestore===mgCurrent()){mgPlayHarmony(mg.pendingRestore);mg.pendingRestore=null}
 if(mg.stableMidi!==target||!mg.stableSince){mg.stableMidi=target;mg.stableSince=time;mg.goodFrames=1;mg.lastPitchGood=time;return}
 mg.lastPitchGood=time;mg.goodFrames=(mg.goodFrames||0)+1;
 if(mg.goodFrames>=3&&time-mg.stableSince>=(state==='calibrating'?110:MG_HOLD_MS)){
  mg.voiceRms=mg.voiceRms==null?p.rms:.86*mg.voiceRms+.14*p.rms;
  if(state==='calibrating')mgCalibrate(target);else mgAccept();
 }
}
function mgVictory(t){
 state='victory';victoryT=0;victoryShown=false;victorySilenced=false;mgKillMic();clearTimeout(mg.pulseTimer);clearTimeout(mg.changeTimer);
 orchestrationLevel=15;score=15;hairTarget=2.03;burst=1;landBurst=1;
 mgRefresh();$('mgStageName').textContent='Cadência completa';$('mgChord').textContent='V7 → I6';mgSetFeedback('Você voltou pra casa!','good');
 if(sound){const h=mgChordFor(t);bedNotes=h.notes;showHarmony(h.symbol);syncPad(h.notes);mgIsEar()?mgEarVoice(t.n.midi,1.15,.125):tone(t.n.midi,0,1.35,.105,true,.65)}
}
async function mgBegin(){
 if(mgIsEar()){mgEarBegin();return}
 if(mg.starting)return;mg.starting=true;
 const wasReady=!mg.tonic;
 $('overlayAction').disabled=true;$('overlayAction').textContent='Ativando…';
 try{
  const ok=await mgMicStart();
  if(!ok)return;
  state=wasReady?'calibrating':'running';$('overlay').hidden=true;$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pausar');
  mg.blockUntil=performance.now()+180;mgStableReset();
  if(wasReady){mgStopAudio();if(sound)mgPlayReference();else mgSetFeedback('Cante ou toque em Ouvir.','ready')}
  else{const t=mgCurrent();if(t?.bridge&&mg.index)mgPlayHarmony(mg.targets[mg.index-1]);else mgPlayHarmony(t);mgSetFeedback('Continue cantando.','ready')}
  mgRefresh();
 }catch(e){
  mgKillMic();mgStopAudio();state='paused';
  const denied=e?.name==='NotAllowedError';
  $('mgLengthChoice').hidden=true;$('mgKeyChoice').hidden=true;$('mgModeChoice').hidden=true;overlay('Microfone necessário',denied?'Permita o acesso ao microfone no Safari e tente outra vez.':e?.message||'Não foi possível ativar o microfone. Tente novamente.','Ativar microfone',mgBegin);
 }finally{mg.starting=false;$('overlayAction').disabled=false;if($('overlayAction').textContent==='Ativando…')$('overlayAction').textContent='Continuar'}
}
function modalPause(force=false,message=''){
 if(state==='victory'||state==='ready')return;
 if(!force&&state==='paused'){mgBegin();return}
 state='paused';mgKillMic();mgStopAudio();$('pause').textContent='▶';$('pause').setAttribute('aria-label','Continuar');
 overlay('Pausa',message||(mgIsEar()?'A pista espera por você.':'A pista espera pela sua voz.'),'Continuar',mgBegin);mgRefresh();
}
function modalReset(){
 if(mg.starting)mg.micToken=(mg.micToken||0)+1;
 mgKillMic();mgStopAudio();
 const hp=!!mg.headphones,relative=mg.relative===true,token=mg.micToken||0,complete=!!mg.complete,gameType='ear',earTempo=mgEarTempo(),referenceMidi=mg.referenceMidi==null?48:mg.referenceMidi;
 mg={route:mgShuffle(Math.random,complete),complete,referenceMidi,gameType,earTempo,earPhase:'ready',revealedStage:0,earFirst:0,earCorrect:0,earWrong:[],targets:[],tonic:null,index:0,completed:0,pos:0,posFrom:0,posTo:0,posT:1,headphones:hp,relative,micToken:token,starting:false,blockUntil:0,visualShift:0,combo:0,echoFloor:0,gateBurst:0,velocity:0};
 // Draw a C-major preview while waiting for the singer's chosen starting note.
 mg.targets=mgJourney(mgRootNote(mgReferenceMidi()),mg.route);mgVisualSetup();
 state='ready';score=0;x=0;orchestrationLevel=0;sceneLevel=0;hairSize=1;hairTarget=1;burst=0;landBurst=0;angle=0;wheelSpin=0;victoryT=0;victoryShown=false;victorySilenced=false;lastHarmony=null;bedNotes=[];showHarmony('');
 $('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pausar');
 mgRefresh();mgSetTuner(null,null);mgSetFeedback(mgIsEar()?'Sua escuta é o controle.':'Sua voz é o controle.','ready');
 if(mgIsEar())overlay('Descubra o caminho','Ouça os baixos e a harmonia, escolha o grau e cante junto com a escala.','Jogar',mgBegin);
 else overlay('Bora cantar?', 'Ouça a primeira nota. Cante cada modo subindo e descendo; depois, salte para o próximo grau.','Ativar microfone',mgBegin);
 $('mgLengthChoice').hidden=false;$('mgKeyChoice').hidden=false;$('mgModeChoice').hidden=true;
}
function modalEmbedded(active){
 if(!active){if(state==='running'||state==='calibrating'||mg.starting)modalPause(true);else{mgKillMic();mgStopAudio()}}else drawModalScene();
}
function modalTick(dt){
 const time=performance.now();
 if(mgIsEar())mgEarTick(time);else if(state==='running'||state==='calibrating')mgAnalyze(time);
 if(state==='running'||state==='victory'){
  const previous=mg.pos;
  // Carry momentum across consecutive notes; coast on the current platform
  // but never land on an unsung one. Movement rewards each sung note, at any pace.
  const landed=Math.max(0,mg.index-1),waiting=state==='running'&&mg.index<mg.targets.length;
  const drift=waiting?.15*(1-Math.exp(-Math.max(0,time-(mg.lastGood||time))/340)):0;
  const goal=Math.min(mg.targets.length-1,landed+drift),delta=Math.max(0,goal-mg.pos);
  const speed=7.6;
  mg.velocity+=(Math.min(speed,delta*13)-mg.velocity)*(1-Math.exp(-dt*16));
  mg.pos=Math.min(goal,mg.pos+Math.max(0,mg.velocity)*dt);
  mg.posT=delta>.20?0:1; x=mg.pos*250;wheelSpin+=(mg.pos-previous)*17;
  burst=Math.max(0,burst-dt);landBurst=Math.max(0,landBurst-dt);mg.gateBurst=Math.max(0,(mg.gateBurst||0)-dt*.72);
  hairSize+=(hairTarget-hairSize)*(1-Math.exp(-dt*7));
 }
 sceneLevel+=(orchestrationLevel-sceneLevel)*(1-Math.exp(-dt*2.1));
 if(state==='victory'){
  victoryT+=dt;
  if(!victoryShown&&victoryT>VICTORY_REVEAL){
   victoryShown=true;overlay('Você ganhou!',mgIsEar()?mg.earCorrect+' mudanças reconhecidas · '+mg.earFirst+' de primeira · V7 → I.':mg.completed+' modos cantados na ida e na volta · V7 → I.','Nova partida',modalReset);$('mgLengthChoice').hidden=true;$('mgKeyChoice').hidden=true;$('mgModeChoice').hidden=true;
  }
  if(!victorySilenced&&victoryT>6.7){victorySilenced=true;mgStopAudio()}
 }
}
function mgRounded(g,x,y,w,h,r){
 g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else{g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r)}g.closePath();
}
function drawModalScene(){
 if(!ctx||!mg.targets?.length)return;
 const {w,h}=fit(scene,ctx),g=ctx,mobile=w<620;
 const anchor=mobile?w*.22:w*.20,spacing=mobile?Math.max(66,(w-anchor-18)/3.55):Math.max(94,(w-anchor-26)/5.7);
 const panel=$('mgPanel'),panelBottom=mgIsEar()?Math.max(205,panel?panel.offsetTop+panel.offsetHeight:175):panel?panel.offsetTop+panel.offsetHeight:175;
 const staffTop=Math.min(h-171,Math.max(panelBottom+(mobile?61:83),h*.40)),staffBottom=h-50,rangeLow=Math.min(mg.low,staffCenter-4),rangeHigh=Math.max(mg.high,staffCenter+4);
 const step=Math.max(7.4,Math.min(mobile?15:21,(staffBottom-staffTop)/Math.max(14,rangeHigh-rangeLow+2)));
 const mid=(rangeHigh+rangeLow)/2,center=(staffTop+staffBottom)/2;
 const X=i=>anchor+(i-mg.pos)*spacing,Y=d=>center-(d-mid)*step;
 const actorScale=mobile?clamp(h/780,.53,.72):.86;
 g.clearRect(0,0,w,h);g.fillStyle='#f7f5ed';g.fillRect(0,0,w,h);
 const laneTop=Math.max(0,Y(rangeHigh)-24),laneBottom=Math.min(h,Y(rangeLow)+24);
 g.save();drawAtmosphere(g,w,h);g.restore();
 const activeDegree=mgIsEar()?mg.route[mg.revealedStage||0]??0:mgCurrent()?.d??0,activeColor=MG_COLORS[activeDegree];
 g.save();g.globalAlpha=.07+.07*clamp(sceneLevel/15,0,1);g.fillStyle=activeColor;g.fillRect(0,0,w,laneTop);g.restore();
 const lane=g.createLinearGradient(0,Math.max(0,laneTop-10),0,Math.min(h,laneBottom+13));lane.addColorStop(0,'#faf9f200');lane.addColorStop(.045,'#faf9f2');lane.addColorStop(.955,'#faf9f2');lane.addColorStop(1,'#faf9f200');g.fillStyle=lane;g.fillRect(0,Math.max(0,laneTop-10),w,laneBottom-laneTop+23);
 const foot=g.createLinearGradient(0,laneBottom,0,h);foot.addColorStop(0,'#faf9f1c8');foot.addColorStop(1,'#faf9f100');g.fillStyle=foot;g.fillRect(0,laneBottom,w,h-laneBottom);
 for(let d=-4;d<=4;d+=2)stroke(g,[[0,Y(staffCenter+d)],[w,Y(staffCenter+d)]],'#8d9c99',1.15);
 drawClef(g,Math.min(31,w*.075),Y(staffCenter+(clef==='fa'?2:-2)),step*.65);
 const min=Math.max(0,Math.floor(mg.pos)-3),max=Math.min(mg.targets.length-1,Math.ceil(mg.pos)+(mobile?5:8));
 for(let i=min;i<=max;i++){
  const t=mg.targets[i];if(mgIsEar()&&t.stage>(mg.revealedStage||0))continue;
  const n=t.n,d=n.d+mg.visualShift,px=X(i),py=Y(d),past=i<mg.index,active=(mgIsEar()?(mg.earPhase==='reveal'?i===mg.index:i===mg.earPlayingIndex&&!mgEarHidden()):i===mg.index)&&state!=='victory',color=MG_COLORS[t.d];
  if(px<-70||px>w+70)continue;
  const radius=mobile?6:7.5,platformWidth=mobile?48:62;
  if(i>0){const p=mg.targets[i-1],prevY=Y(p.n.d+mg.visualShift),prevX=X(i-1),from=[prevX+platformWidth/2,prevY+4],to=[px-platformWidth/2,py+4];
   if(active&&t.bridge){g.save();g.shadowColor=color;g.shadowBlur=8;stroke(g,[from,to],color,3.1,[5,3]);g.restore()}
   else stroke(g,[from,to],past?'#579b89':active?color:'#9cafac',past?2.7:active?2:1.3,past?[]:[4,5]);
  }
  const relative=d-staffCenter;
  for(let j=6;j<=Math.abs(relative);j+=2)stroke(g,[[px-16,Y(staffCenter+Math.sign(relative)*j)],[px+16,Y(staffCenter+Math.sign(relative)*j)]],'#536c70',1.5);
  g.save();
  if(active){g.shadowColor=color;g.shadowBlur=9}
  mgRounded(g,px-platformWidth/2,py+4,platformWidth,9,4);g.fillStyle=past?color:active?'#fffcf5':'#d8ded7';g.fill();g.strokeStyle=active?color:past?color:'#adbbb4';g.lineWidth=active?2:1;g.stroke();g.restore();
  g.save();g.translate(px,py);g.rotate(-.22);g.beginPath();g.ellipse(0,0,radius,radius*.72,0,0,Math.PI*2);g.fillStyle=past?color:'#fffdf7';g.fill();g.strokeStyle=active||past?color:'#849c93';g.lineWidth=active?2:1.5;g.stroke();g.restore();
  if(n.a){g.save();g.font=(mobile?17:21)+'px Georgia,serif';g.textAlign='right';g.textBaseline='middle';g.fillStyle=active||past?color:'#647975';g.fillText((n.a<0?'♭':'♯').repeat(Math.abs(n.a)),px-9,py);g.restore()}
  if(active||past&&i>=mg.index-2||i>mg.index&&i<=mg.index+3){
   // Notes belong to platforms; only interval arrows belong to connectors.
   const caption=t.bridge?mgRealName(t.n):mgTargetLabel(t);
   g.save();g.font=(active?'820 ':'670 ')+(mobile?12:15)+'px system-ui';g.textAlign='center';g.textBaseline='middle';const tw=g.measureText(caption).width;
   g.fillStyle=active?color:'#fffdf8e8';mgRounded(g,px-tw/2-6,py+17,tw+12,19,6);g.fill();g.fillStyle=active?([1,3].includes(t.d)?'#352616':'#fff'):'#4c605a';g.fillText(caption,px,py+26);g.restore();
  }
  if(active){g.save();g.strokeStyle=color;g.lineWidth=1.6;g.globalAlpha=.45+.22*Math.sin(now*6);g.beginPath();g.arc(px,py,15+2*Math.sin(now*6),0,Math.PI*2);g.stroke();const charge=Math.min(1,(mg.goodFrames||0)/4);if(charge>0){g.globalAlpha=1;g.lineWidth=3.3;g.lineCap='round';g.beginPath();g.arc(px,py,19,-Math.PI/2,-Math.PI/2+Math.PI*2*charge);g.stroke()}g.restore()}
 }
 if(mgEarHidden()){
  const prev=mg.targets[Math.max(0,mg.index-1)],px=X(mg.index),py=Y(prev.n.d+mg.visualShift),wq=mobile?48:62;
  g.save();g.globalAlpha=.82;mgRounded(g,px-wq/2,py-24,wq,40,10);g.fillStyle='#f7f6ee';g.fill();g.setLineDash([4,4]);g.strokeStyle='#849b8d';g.lineWidth=1.8;g.stroke();g.setLineDash([]);g.fillStyle='#607669';g.font='820 24px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('?',px,py-4);g.restore();
 }
 const cur=clamp(Math.floor(mg.pos),0,mg.targets.length-1),next=Math.min(cur+1,mg.targets.length-1),frac=mg.pos-cur;
 const a=mg.targets[cur].n.d+mg.visualShift,b=mg.targets[next].n.d+mg.visualShift;
 const ride=clamp((frac-.15)/.70,0,1),hop=Math.sin(Math.PI*ride),boardY=Y(a+(b-a)*ride)+3-hop*Math.min(19,7+Math.abs(b-a)*2.1);
 const tilt=clamp(-Math.atan2((b-a)*step,spacing)*hop,-.40,.40);angle+=(tilt-angle)*.30;
 if(mg.velocity>1.3&&state==='running'){g.save();g.globalAlpha=clamp(mg.velocity/8,.18,.74);for(let j=0;j<6;j++)stroke(g,[[anchor-19-j*8,boardY-5-j*3],[anchor-36-j*9,boardY-5-j*3]],j%2?MG_COLORS[activeDegree]:'#79b395',1.6);g.restore()}
 drawActor(g,anchor,boardY,angle,false,actorScale);
 if(burst>0&&state!=='ready'){g.save();g.globalAlpha=burst*.65;g.fillStyle='#16856f';g.font='750 17px system-ui';g.fillText('✓',anchor+25,boardY-18-18*(1-burst));for(let j=0;j<5;j++){const a=j*1.256+now*.7,r=12+(1-burst)*28;circle(g,anchor+Math.cos(a)*r,boardY-24+Math.sin(a)*r*.65,2,PALETTE[(score+j)%PALETTE.length])}g.restore()}
 if(mg.gateBurst>0&&state==='running'){
  const b=mg.gateBurst,cy=Math.max(panelBottom+15,laneTop-24),c=MG_COLORS[mg.gateDegree];
  g.save();g.globalAlpha=Math.min(1,b*2.2);for(let j=0;j<18;j++){const phase=j*2.399,r=18+(1-b)*62;circle(g,anchor+Math.cos(phase)*r,boardY-28+Math.sin(phase)*r*.60,1.5+hash(j+24)*2,c)}
  g.font='800 '+(mobile?13:17)+'px system-ui';g.textAlign='center';g.textBaseline='middle';const label=MG_MODES[mg.gateDegree]+' ✓',tw=g.measureText(label).width;g.fillStyle=c;mgRounded(g,w*.5-tw/2-12,cy-11,tw+24,24,9);g.fill();g.fillStyle=[1,3].includes(mg.gateDegree)?'#392516':'#fff';g.fillText(label,w*.5,cy+1);g.restore();
 }
 if(state==='victory')drawVictory(g,w,h);
}
function modalInit(){
 document.documentElement.classList.add('modal-game');
 document.title='Perspectivas Modais (Game)';
 document.querySelector('.brand h1').innerHTML='Perspectivas Modais (<em>Game</em>)';
 document.querySelector('.stage').setAttribute('aria-label','Pista modal de percepção harmônica');
 $('scene').setAttribute('aria-label','Skatista percorre as notas de cada modo no pentagrama');
 $('exercise').hidden=true;document.querySelector('.stats').hidden=true;$('time').hidden=true;
 $('progress').setAttribute('aria-label','Progresso modal');
 const hud=document.querySelector('.hud');hud.insertAdjacentHTML('beforeend','<div class="mg-hud"><div><small>Modos</small><b id="mgCount">0/4</b></div><div><small id="mgNoteLabel">Acertos</small><b id="mgNoteCount">0/4</b></div><div><small id="mgComboLabel">De primeira</small><b id="mgCombo">—</b></div><div class="mg-tonic"><small>Tonalidade</small><b id="mgTonic">Dó livre</b></div></div>');
 $('exercise').insertAdjacentHTML('afterend','<div id="mgPanel" class="mg-panel"><div id="mgRoute" class="mg-route" aria-label="Percurso harmônico"></div><div class="mg-meta"><div><small id="mgStageName"></small><strong id="mgChord"></strong></div><div id="mgMic" class="mg-mic">○ Microfone desligado</div></div><div class="mg-target-row"><div><b id="mgTarget">Dó</b><small id="mgTargetReal"></small></div><button id="mgListen" type="button" aria-label="Ouvir a nota de referência">♫ Ouvir</button></div><div class="mg-scale-strip" id="mgScaleStrip" aria-label="Notas do modo" hidden></div><div class="mg-choices" id="mgChoices" hidden></div><div id="mgTuner" class="mg-tuner"><span class="mg-tuner-center"></span><i id="mgTunerNeedle"></i></div><div class="mg-feedback-row"><span id="mgHeard">À escuta…</span><span id="mgFeedback" role="status" aria-live="polite"></span></div><div class="mg-settings"><button id="mgReading" type="button" aria-pressed="false">Notas reais</button><button id="mgRepeat" type="button">↻ Repetir modo</button><label id="mgTempoLabel" class="mg-tempo"><select id="mgTempo" aria-label="Andamento da escala"><option value="72">Calmo · 72</option><option value="88">Médio · 88</option><option value="104">Vivo · 104</option></select></label><label><input id="mgHeadphones" type="checkbox"> Fones · mais som</label></div><div class="mg-mini-progress"><i id="mgProgress"></i></div></div>');
 document.querySelector('.bottom').insertAdjacentElement('beforebegin',document.querySelector('.mg-settings'));
 $('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'♪':'♪̸';$('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?'Desligar som':'Ligar som');if(!sound){mgStopAudio();mg.harmonyKey=null;if(mgIsEar()&&state==='running')modalPause(true,'Ative o som para continuar a escuta.')}else if(state==='running'&&mg.tonic){const t=mgCurrent();mgPlayHarmony(t?.bridge&&mg.index?mg.targets[mg.index-1]:t)}else mgSilenceForListen()};
 $('pause').onclick=()=>{if(state==='running'||state==='calibrating')modalPause();else if(state==='paused')mgBegin()};
 $('restart').onclick=modalReset;$('mgListen').onclick=()=>{if(mgIsEar()){if(mg.earPhase==='question')mgEarQuestion(true)}else mgPlayReference()};
 $('mgReading').onclick=()=>{mg.relative=!mg.relative;mgRefresh()};
 $('mgRepeat').onclick=mgEarRepeat;$('mgTempo').onchange=e=>{mg.earTempo=Number(e.target.value);mgEarRefresh()};
 $('mgHeadphones').onchange=e=>{mg.headphones=e.target.checked;if(mgIsEar()){mgMix();return}if(state==='calibrating'){mgMix();return}clearTimeout(mg.pulseTimer);clearTimeout(mg.changeTimer);mgStableReset();if(state==='running'&&mg.tonic){const t=mgCurrent();mgPlayHarmony(t?.bridge&&mg.index?mg.targets[mg.index-1]:t);mgMix()}mg.blockUntil=performance.now()+100};
 $('overlayAction').insertAdjacentHTML('beforebegin','<label class="mg-key-choice" id="mgModeChoice">Como jogar <select id="mgMode" aria-label="Como jogar"><option value="ear">Ouvir e descobrir</option><option value="voice">Cantar os modos</option></select></label><label class="mg-key-choice" id="mgKeyChoice">Tom inicial <select id="mgKey" aria-label="Tom inicial">'+[48,49,50,51,52,53,54,43,44,45,46,47].map(m=>'<option value="'+m+'">'+mgRealName(mgRootNote(m))+' maior</option>').join('')+'<option value="free" hidden>Dó livre (pela voz)</option></select></label><label id="mgLengthChoice" class="mg-length"><input type="checkbox" id="mgFull"> Jornada completa · 7 modos</label>');
 $('mgFull').onchange=e=>{if(state==='ready'&&!mg.starting){mg.complete=e.target.checked;modalReset()}};
 $('mgKey').onchange=e=>{if(state==='ready'&&!mg.starting){mg.referenceMidi=e.target.value==='free'?null:Number(e.target.value);modalReset()}};
 $('mgMode').onchange=e=>{if(state==='ready'&&!mg.starting){mg.gameType=e.target.value;modalReset()}};
 modalReset();
}
