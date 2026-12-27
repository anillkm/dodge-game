// All music and sound is synthesised here. Layers join in as the multiplier climbs.
let ac,master,musicG,sfxG,delay,noise,timer=null,step=0,next=0,world=null,inten=0,target=0,menu=true,duck=1,vol={music:.7,sfx:.8};
const f=n=>440*Math.pow(2,(n-69)/12);
export function initAudio(){
  if(ac){if(ac.state!=='running')ac.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();
  master=ac.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=5;master.connect(ac.destination);
  musicG=ac.createGain();sfxG=ac.createGain();musicG.connect(master);sfxG.connect(master);setVolume(vol);
  delay=ac.createDelay(1);delay.delayTime.value=.33;const fb=ac.createGain();fb.gain.value=.34;const w=ac.createGain();w.gain.value=.4;delay.connect(fb);fb.connect(delay);delay.connect(w);w.connect(musicG);
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  next=ac.currentTime+.1;timer=setInterval(tick,40);
}
export function setVolume(v){vol={...vol,...v};if(!ac)return;musicG.gain.setTargetAtTime(vol.music*.5*duck,ac.currentTime,.05);sfxG.gain.setTargetAtTime(vol.sfx*.7,ac.currentTime,.02)}
export function setMusic(o){if(o.world)world=o.world;if(o.intensity!=null)target=o.intensity;if(o.menu!=null)menu=o.menu;if(o.duck!=null&&o.duck!==duck){duck=o.duck;setVolume({})}}
export function suspendAudio(b){if(ac)b?ac.suspend():ac.resume()}
function tone(t,type,n,dur,g,o={}){
  const s=ac.createOscillator(),a=ac.createGain();s.type=type;s.frequency.setValueAtTime(o.hz||f(n),t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.glide||dur));if(o.det)s.detune.value=o.det;
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+(o.att||.004));a.gain.exponentialRampToValueAtTime(.0008,t+dur);
  let out=s;if(o.lp){const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.setValueAtTime(o.lp,t);if(o.lpTo)q.frequency.exponentialRampToValueAtTime(o.lpTo,t+dur);q.Q.value=o.q||2;s.connect(q);out=q}
  out.connect(a);a.connect(o.out||sfxG);if(o.send)a.connect(delay);s.start(t);s.stop(t+dur+.02);
}
function hiss(t,dur,g,type,hz,o={}){
  const s=ac.createBufferSource(),q=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;q.type=type;q.frequency.setValueAtTime(hz,t);if(o.to)q.frequency.exponentialRampToValueAtTime(o.to,t+dur);q.Q.value=o.q||.8;
  a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(q);q.connect(a);a.connect(o.out||sfxG);s.start(t,Math.random()*.5,dur+.02);
}
const MIN=[0,3,7,10,12,15,19,22],ARPS=[[0,2,4,1,3,5,2,4],[0,4,2,5,1,4,3,6],[0,1,2,4,5,4,2,1],[4,2,0,3,5,3,1,2],[0,5,3,6,2,5,1,4]],BASS=['x..x..x.x..x..x.','x.x.x..xx.x.x..x','x.....x...x.....','x..xx..x..x.x..x','x.xx.xx.x.xx.xxx'];
function tick(){
  if(ac.state!=='running')return;if(!world)return;if(next<ac.currentTime-.3)next=ac.currentTime+.05;
  while(next<ac.currentTime+.14){beat(next);next+=60/world.bpm/4;step++}
}
function beat(t){
  inten+=(target-inten)*.12;const w=world,b=step%16,bar=Math.floor(step/16),r=w.root+w.prog[Math.floor(bar/2)%4],i=menu?.12:inten,o=musicG,wi=w.idx||0,sixteenth=60/w.bpm/4;delay.delayTime.value=sixteenth*3;
  if(b===0&&bar%2===0)for(const[k,d]of[[12,-7],[19,6],[27-(wi%2?0:0),0]])tone(t,'sawtooth',r+k,sixteenth*32,.05,{lp:500+900*i,q:.6,att:.5,det:d,out:o});
  if(!menu&&(b%4===0))tone(t,'sine',0,.26,.75,{hz:150,to:43,glide:.1,out:o});
  if(!menu&&i>.12&&b%8===4){hiss(t,.16,.3,'bandpass',1900,{out:o});tone(t,'triangle',0,.1,.2,{hz:240,to:130,out:o})}
  if(!menu&&i>.2&&(b%4===2||i>.6&&b%2===1))hiss(t,b%4===2?.07:.03,.16,'highpass',8000,{out:o});
  if(!menu&&BASS[wi][b]==='x')tone(t,'sawtooth',r-(b>11&&i>.5?0:12)+(b===14?7:0),sixteenth*1.7,.34,{lp:300+1500*i,lpTo:120,q:5,out:o});
  if(b%2===0||i>.45){const a=ARPS[wi],n=MIN[a[(step+(bar%2)*3)%8]];tone(t,menu?'triangle':'square',r+24+n,sixteenth*1.6,menu?.1:.05+.04*i,{lp:900+3800*i,out:o,send:1})}
  if(i>.62&&(b===0||b===3||b===6||b===10||b===12)){const n=[12,10,7,15,14][[0,3,6,10,12].indexOf(b)];tone(t,'sawtooth',r+24+n-(bar%4===3?2:0),sixteenth*2.6,.075,{lp:3200,out:o,send:1,det:5})}
}
let last={};
export function sfx(n,a=0){
  if(!ac||ac.state!=='running'||vol.sfx<=0)return;const t=ac.currentTime;if(last[n]&&t-last[n]<.035)return;last[n]=t;const R=world?world.root+36:81;
  switch(n){
    case'graze':tone(t,'triangle',R+[0,7,12][a],.16,.22+.06*a,{send:0});if(a===2){tone(t+.04,'sine',R+19,.24,.2);hiss(t,.05,.1,'highpass',6000)}break;
    case'echo':tone(t,'sine',R+5,.3,.24,{to:f(R+12)});tone(t+.05,'sine',R+17,.3,.14);break;
    case'phase':tone(t,'sawtooth',R-12,.22,.16,{to:f(R+12),lp:3000});break;
    case'dash':hiss(t,.2,.32,'bandpass',700,{to:4200,q:1.4});break;
    case'ready':tone(t,'sine',R+12,.07,.08);break;
    case'hit':hiss(t,.34,.6,'lowpass',2400,{to:160});tone(t,'square',0,.32,.3,{hz:210,to:46});break;
    case'die':hiss(t,1,.6,'lowpass',3000,{to:70});tone(t,'sawtooth',0,1.1,.36,{hz:330,to:32,lp:1600});break;
    case'shield':tone(t,'sine',R+7,.35,.25);tone(t,'sine',R+12.1,.35,.18);break;
    case'laser':tone(t,'sawtooth',0,.22,.15,{hz:1100,to:130,lp:3500});hiss(t,.12,.14,'highpass',3000);break;
    case'shoot':tone(t,'square',0,.1,.1,{hz:620,to:210,lp:2200});break;
    case'tick':tone(t,'square',0,.04,.04,{hz:880,to:500,lp:2600});break;
    case'shock':tone(t,'sine',0,.5,.5,{hz:120,to:30});hiss(t,.35,.2,'lowpass',900,{to:120});break;
    case'blast':case'tile':tone(t,'sine',0,.3,.36,{hz:170,to:40});hiss(t,.18,.22,'lowpass',1800,{to:200});break;
    case'wall':hiss(t,.5,.2,'bandpass',300,{to:900});break;
    case'spin':case'zone':tone(t,'sawtooth',0,.5,.15,{hz:70,to:190,lp:900});break;
    case'missile':hiss(t,.35,.18,'bandpass',900,{to:2600,q:3});break;
    case'pop':case'crack':case'bounce':tone(t,'triangle',0,.09,.16,{hz:n==='crack'?1500:420,to:160});break;
    case'pulse':tone(t,'sine',R-12,.4,.3,{to:f(R+7)});break;
    case'echoin':tone(t,'sine',R+12,.8,.16,{to:f(R),att:.2});tone(t,'sine',R+15,.8,.1,{to:f(R+3),att:.25});break;
    case'event':[0,3,7].forEach((k,i)=>tone(t+i*.08,'square',R-12+k,.25,.12,{lp:1800}));break;
    case'boss':[0,1,0].forEach((k,i)=>tone(t+i*.28,'sawtooth',R-36+k,.5,.36,{lp:800}));break;
    case'bosshit':tone(t,'sawtooth',0,.6,.4,{hz:300,to:40,lp:2000});hiss(t,.5,.4,'lowpass',4000,{to:200});break;
    case'clear':case'win':(n==='win'?[0,4,7,12,16,19]:[0,7,12]).forEach((k,i)=>tone(t+i*.07,'triangle',R-12+k,.4,.2));break;
    case'pick':[0,7].forEach((k,i)=>tone(t+i*.06,'triangle',R+k,.25,.2));break;
    case'ui':tone(t,'triangle',R-5,.05,.1);break;
    case'unlock':[0,4,7,11,14].forEach((k,i)=>tone(t+i*.09,'sine',R+k,.5,.17));break;
  }
}
