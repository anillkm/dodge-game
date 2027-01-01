// Music and sound, synthesised in the browser. Instruments are rendered once into small buffers,
let odd=false; // midnight to one: slower, lower and never quite in tune
// then a lookahead scheduler plays them, so nothing is downloaded and nothing drifts.
import {TRACKS,FORM} from './tracks.js';
const D=c=>c==='.'?-1:parseInt(c,16),TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v;
const BARS=FORM.reduce((a,f)=>a+f[1],0),START={};{let b=0;for(const[n,l]of FORM){START[n]??=b;b+=l}}
const sect=bar=>{let b=bar%BARS;for(const[n,l]of FORM){if(b<l)return[n,b,l];b-=l}};
function instruments(ctx){
  const sr=ctx.sampleRate,B={},mk=(n,len,f,ch=1)=>{const L=Math.floor(len*sr),b=ctx.createBuffer(ch,L,sr);for(let c=0;c<ch;c++){const d=b.getChannelData(c);f(d,L,c)}B[n]=b};
  let s=1234567;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x3fffffff-1};
  mk('kick',.34,(d,L)=>{let p=0;for(let i=0;i<L;i++){const t=i/sr,f=44+150*Math.exp(-t*34);p+=f/sr;d[i]=Math.tanh(1.75*Math.sin(p*TAU)*Math.exp(-t*7.4)+(t<.003?.22*rnd():0))*Math.min(1,(L-i)/400)*.98}});
  mk('snare',.24,(d,L)=>{let h=0,q=0,z=0;for(let i=0;i<L;i++){const t=i/sr,n=rnd();h=.72*(h+n-q);q=n;z+=.55*(h-z);d[i]=Math.tanh(1.5*(z*.95*Math.exp(-t*18)+.7*Math.sin(TAU*(196*t+.9*(1-Math.exp(-t*60))))*Math.exp(-t*26)))*.8}});
  mk('clap',.26,(d,L)=>{let lo=0,bp=0;for(let i=0;i<L;i++){const t=i/sr;let e=Math.exp(-Math.max(0,t-.026)*17);if(t<.026)e=.8*Math.exp(-(t%.0095)*210);const n=rnd();const hp=n-lo-bp*.7;bp+=.19*hp;lo+=.19*bp;d[i]=bp*e*1.5}});
  const hat=(n,len,dec,g)=>mk(n,len,(d,L)=>{let q=0,h=0,h2=0,q2=0;for(let i=0;i<L;i++){const t=i/sr,x=rnd()*.6+.4*Math.sign(Math.sin(TAU*5230*t)*Math.sin(TAU*7411*t));h=.42*(h+x-q);q=x;h2=.42*(h2+h-q2);q2=h;d[i]=h2*Math.exp(-t*dec)*g}});
  hat('hat',.05,88,1.25);hat('open',.2,18,1);hat('crash',1.7,3.1,.95);
  mk('boom',1.1,(d,L)=>{let p=0;for(let i=0;i<L;i++){const t=i/sr;p+=(34+70*Math.exp(-t*9))/sr;d[i]=Math.tanh(1.7*Math.sin(p*TAU)*Math.exp(-t*3.4))*.9*Math.min(1,(L-i)/900)}});
  mk('noise',1.5,(d,L)=>{for(let i=0;i<L;i++)d[i]=rnd()*.7});
  mk('ir',1.7,(d,L)=>{let lp=0;for(let i=0;i<L;i++){const t=i/L;lp+=(.5-.35*t)*(rnd()-lp);d[i]=lp*Math.pow(1-t,2.6)*(i<200?i/200:1)}},2);
  // Band-limited wavetables, detuned by whole half-hertz so a 2 s loop is seamless.
  // warm = a saw with its top rolled off, ep = the few partials of an electric piano.
  const EP={1:1,2:.42,3:.1,4:.16,7:.05},table=(kind,max)=>{const w=new Float32Array(4097);for(let h=1;h<=max;h++){if((kind==='sq'||kind==='tri')&&h%2===0||kind==='ep'&&!EP[h])continue;const a=kind==='ep'?EP[h]:kind==='warm'?Math.pow(h,-1.55):(kind==='tri'?(h%4===1?1:-1)/(h*h):1/h)*(1-.6*h/max);for(let i=0;i<=4096;i++)w[i]+=a*Math.sin(TAU*h*i/4096)}let m=0;for(const x of w)m=Math.max(m,Math.abs(x));for(let i=0;i<=4096;i++)w[i]/=m;return w};
  for(const k of['saw','sq','tri','warm','ep'])for(const[o,hz]of[['1',55],['3',220],['5',880]]){
    const w=table(k,Math.min(150,Math.floor(Math.min(12000,sr*.42)/hz/1.6))),det=k==='tri'||k==='ep'?[0]:o==='1'?[0,.5,-.5]:[0,1.5,-1.5,3,-2.5].map(x=>o==='5'?x*3:x);
    mk(k+o,2,(d,L,c)=>{for(let j=0;j<det.length;j++){const inc=(hz+det[j])/sr*4096;let p=((j*977+c*1531)%4096);const g=(j?(j%2===c?.75:.42):.8)/Math.sqrt(det.length);for(let i=0;i<L;i++){const f=p|0;d[i]+=(w[f]+(w[f+1]-w[f])*(p-f))*g;p+=inc;if(p>=4096)p-=4096}}},det.length>1&&o!=='1'?2:1);
  }
  return B;
}
// How much a sound matters: 0 background, 1 the world, 2 the player, 3 must be heard.
const PRIO={shoot:0,tick:0,tile:0,crack:0,pop:0,bounce:0,spin:0,w_marker:1,laser:1,shock:1,blast:1,wall:1,zone:1,missile:1,ready:1,wave:1,clear:2,hit:3,die:3,shield:3,boss:3,bosshit:3,chalwarn:3,heart:2,doom:3,thump:3,crack2:3,eye:3,life:3,lifeheart:3,curse:3};
const DUCK={hit:[.42,.22],die:[.3,.7],boss:[.45,.8],bosshit:[.5,.3],shield:[.6,.15],chalwarn:[.62,.35],record:[.55,.5],win:[.45,.7],chalwin:[.7,.25],echoin:[.7,.3]};
let made={}; // the instruments serve every context of the same rate, so starting afresh costs nothing
export class Engine{
  constructor(ctx){
    this.c=ctx;this.B=ctx.sampleRate===made.sr?made.B:instruments(ctx);made={sr:ctx.sampleRate,B:this.B};const g=v=>{const n=ctx.createGain();n.gain.value=v;return n};
    this.out=ctx.createDynamicsCompressor();Object.assign(this.out.threshold,{value:-9});this.out.ratio.value=6;this.out.attack.value=.004;this.out.release.value=.16;this.out.knee.value=8;const F=(type,hz,v)=>{const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;if(v!=null)f.gain.value=v;else f.Q.value=.6;return f},low=F('highpass',34),top=F('highshelf',6800,-4.5),post=g(.86),lim=ctx.createDynamicsCompressor();lim.threshold.value=-2.5;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.08;lim.knee.value=0;this.out.connect(low);low.connect(top);top.connect(post);post.connect(lim);lim.connect(ctx.destination);
    this.music=g(.6);this.fx=g(.7);this.ui=g(.7);this.lp=ctx.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.lp.Q.value=.4;this.dip=g(1);this.turn=g(1);this.lp.connect(this.dip);this.dip.connect(this.turn);this.turn.connect(this.music);
    // Effects by importance: background, world, player and warnings.
    this.bus=[.34,.55,.95,1.05].map((v,i)=>{const n=g(v);if(i<2){const f=F('lowpass',i?6500:4200);n.connect(f);f.connect(this.fx)}else n.connect(this.fx);return n});this.heard=[];for(const n of[this.music,this.fx,this.ui])n.connect(this.out);
    this.drums=g(.64);this.drums.connect(this.lp);this.pump=g(1);this.pump.connect(this.lp);this.synth=g(.78);this.synth.connect(this.pump);
    this.rev=ctx.createConvolver();this.rev.buffer=this.B.ir;this.wet=g(.5);this.rev.connect(this.wet);this.wet.connect(this.pump);this.dly=ctx.createDelay(1.2);const fb=g(.36),dw=g(.42),df=ctx.createBiquadFilter();df.type='highpass';df.frequency.value=500;this.dly.connect(df);df.connect(fb);fb.connect(this.dly);df.connect(dw);dw.connect(this.pump);
    this.pre=g(1);this.pre.connect(this.rev);this.pre.connect(this.dly);this.fxRev=g(.25);this.fxRev.connect(this.rev);
    this.id=null;this.n=0;this.pos=0;this.next=0;this.rate=1;this.inten=.2;this.goal=.2;this.build=0;this.combo=0;this.comboT=0;this.last={};this.voice={};this.fade=1;
  }
  get tr(){return TRACKS[this.id]||TRACKS.menu}
  note(d,o=0){const s=this.tr.scale,l=s.length;return this.tr.root+12*o+12*Math.floor(d/l)+s[((d%l)+l)%l]}
  buf(name,t,g,{rate=1,out=this.drums,off=0,dur}={}){const s=this.c.createBufferSource(),a=this.c.createGain();s.buffer=this.B[name];s.playbackRate.value=rate*(odd&&out===this.drums?.72:1);a.gain.value=g;s.connect(a);a.connect(out);s.start(t,off,dur);s.onended=()=>{s.disconnect();a.disconnect()}}
  tone(wave,midi,t,dur,g,{lp=6000,lpTo,q=1,att=.004,rel=.05,out=this.synth,send=0,to,glide,hz}={}){
    const c=this.c,f=(hz||440*Math.pow(2,(midi-69)/12))*(odd&&out===this.synth?.794*(1+.011*Math.sin(t*1.9)+.006*Math.sin(t*5.3)):1),o=f<110?['1',55]:f<520?['3',220]:['5',880],s=c.createBufferSource(),a=c.createGain(),q0=c.createBiquadFilter();s.buffer=this.B[wave+o[0]];s.loop=true;const r=f/o[1];s.playbackRate.setValueAtTime(r,t);if(to)s.playbackRate.exponentialRampToValueAtTime(to/o[1],t+(glide||dur));
    q0.type='lowpass';q0.Q.value=q;q0.frequency.setValueAtTime(Math.min(lp,18000),t);if(lpTo)q0.frequency.exponentialRampToValueAtTime(Math.max(60,lpTo),t+dur);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+att);a.gain.setValueAtTime(g,t+Math.max(att,dur-rel));a.gain.linearRampToValueAtTime(0,t+Math.max(att,dur-rel)+rel);
    s.connect(q0);q0.connect(a);a.connect(out);let sg;if(send){sg=c.createGain();sg.gain.value=send;a.connect(sg);sg.connect(out===this.synth?this.pre:this.fxRev)}
    s.start(t,Math.random()*.9);s.stop(t+dur+rel+.03);s.onended=()=>{s.disconnect();q0.disconnect();a.disconnect();sg&&sg.disconnect()};
  }
  hiss(t,dur,g,type,hz,{to,q=.8,out=this.fx,att=.002}={}){const c=this.c,s=c.createBufferSource(),f=c.createBiquadFilter(),a=c.createGain();s.buffer=this.B.noise;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(hz,t);if(to)f.frequency.exponentialRampToValueAtTime(to,t+dur);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+att);a.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(a);a.connect(out);s.start(t,Math.random());s.stop(t+dur+.02);s.onended=()=>{s.disconnect();f.disconnect();a.disconnect()}}
  play(id,at){if((this.soon||this.id)===id)return;if(this.soon&&id===this.id){this.soon=null;const w=this.turn.gain,t=this.c.currentTime;w.cancelScheduledValues(t);w.setTargetAtTime(1,t,.08);return}if(this.id&&at==null&&this.c.state==='running'){this.soon=id;const w=this.turn.gain,t=this.c.currentTime;w.cancelScheduledValues(t);w.setValueAtTime(w.value,t);w.linearRampToValueAtTime(.4,t+this.step*6);return}this.start(id,at)}
  start(id,at){const first=!this.id;this.soon=null;this.id=id;this.pos=id==='menu'?START.drop*16:this.tr.dirty?START.build*16:0;if(first||at!=null)this.next=at??this.c.currentTime+.08;else this.n=Math.ceil(this.n/4)*4}
  duck(v,sec){const d=this.dip.gain,t=this.c.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(v,t,.012);d.setTargetAtTime(1,t+sec,.16)}
  get step(){return 60/this.tr.bpm/4/this.rate*(odd?1.3:1)}
  beat(){if(!this.id||this.c.state!=='running')return null;return(this.n-(this.next-this.c.currentTime)/this.step)/4}
  run(until){if(!this.id)return;const now=this.c.currentTime;if(this.next<now-.25)this.next=now+.05;while(this.next<until){if(this.soon&&this.n%8===0){this.start(this.soon,this.next);const w=this.turn.gain,t=Math.max(this.next,this.c.currentTime);w.cancelScheduledValues(t);w.setValueAtTime(.4,t);w.linearRampToValueAtTime(1,t+.5)}this.sixteenth(this.next);this.next+=this.step;this.pos++;this.n++}}
  cue(k,sec=2){
    const t=this.c.currentTime+.02;
    if(k==='build'){this.build=sec;this.buildEnd=t+sec;this.hiss(t,sec,.2,'bandpass',300,{to:7000,q:1.6,out:this.lp,att:sec*.9});const n=Math.round(sec/this.step);for(let i=0;i<n;i++)if(i%4===0||i>n*.4&&i%2===0||i>n*.75)this.buf('snare',t+i*this.step,.12+.22*i/n,{rate:1+.3*i/n});this.tone('saw',this.note(0,2),t,sec,.07,{to:440*Math.pow(2,(this.note(0,4)-69)/12),lp:1200,lpTo:7000,att:sec*.8,out:this.lp})}
    if(k==='drop'){this.build=0;this.pos=START.drop*16+(this.pos%4);this.buf('boom',t,.7);this.buf('crash',t,.3)}
  }
  sixteenth(t){
    const T=this.tr,b=this.pos%16,bar=Math.floor(this.pos/16),[sec,sb,sl]=sect(bar),half=this.pos%8,ch=T.prog[bar%4],i=this.inten+=(this.goal-this.inten)*.1,soft=T.soft;
    this.dly.delayTime.setTargetAtTime(this.step*3,t,.02);
    const drop=sec==='drop'||sec==='ride',brk=sec==='break',bld=sec==='build',last=sb===sl-1,rise=(sb*16+b)/(sl*16),riser=this.build&&t<this.buildEnd-.02,W=this.voice.lead||T.wave,G=T.gain,round=Math.floor(bar/BARS),part=Math.floor(sb/4)+(bar%BARS>START.break?2:0)+round,V=(k,m)=>{const x=Math.sin((bar+round*7)*12.9898+k*78.233)*43758.5453;return Math.floor((x-Math.floor(x))*m)}; // V: small choices that differ from bar to bar and round to round
    const answer=sec==='drop'&&!soft&&part%3===2; // every third phrase the melody rests and a second voice answers
    // drums
    const k=T.kick[b],kick=k!=='.'&&!riser&&!(brk&&sb<sl-2)&&!(bld&&last&&b>=8)&&!(sec==='intro'&&b%4);
    if(kick){this.buf('kick',t,(k==='x'?.84:.5)*(soft?.55:1));const pg=this.pump.gain;pg.cancelScheduledValues(t);pg.setValueAtTime(soft?.6:.34,t);pg.linearRampToValueAtTime(1,t+this.step*3.1)}
    const s=T.snare[b];if(s!=='.'&&(drop||bld&&!last)&&!riser){const v=s==='x'?1:.4;this.buf('snare',t,.5*v*(soft?.5:1));if(s==='x'&&(i>.25||T.dirty))this.buf('clap',t,.5*(soft?.4:1))}
    if(bld&&last&&!riser)if(b%2===0||b>=8)this.buf('snare',t,.18+.34*b/16,{rate:1+b/40});
    if(T.hat[b]!=='.'&&(sec!=='intro'||sb>1))if(b%4===2||V(b,7))this.buf('hat',t,(b%4===2?.3:.15+.03*V(b+20,3))*(soft?.5:1),{rate:.9+V(b+9,6)*.03});
    if(drop&&b%4===2&&(i>.3||T.dirty))this.buf('open',t,.24*(soft?0:1));if(drop&&i>.65&&b%2===1)this.buf('hat',t,.14,{rate:1.3});
    if(b===0&&sb===0&&(drop||brk)&&!soft)this.buf('crash',t,.3);if(drop&&last&&b>=12&&!soft){const f=V(3,3);if(f<2)this.buf('snare',t,.26+.06*(b-12),{rate:f?1.1-.1*(b-12):.8+.12*(b-12)});else if(b%2===0)this.buf('clap',t,.4)};
    // bass
    const bd=D(T.bass[b]);if(bd>=0&&!(brk&&(b%4||sb<1))&&!(bld&&last)&&!(sec==='intro'&&sb<2)&&!riser){const n=this.note(ch+bd,ch>3?-1:0)-(T.root>43?12:0),l=this.step*1.05,open=bld?300+1400*rise:sec==='intro'?420:700+1700*i+(T.dirty?500:0);
      this.tone('warm',n,t,l,.36*G*(soft?.7:1),{lp:open*1.7,lpTo:open*.4,q:T.dirty?3:1.6,rel:.03});if(T.dirty)this.tone('sq',n,t,l,.09*G,{lp:open,lpTo:open*.4,q:2,rel:.02});this.tone('tri',n<34?n+12:n,t,l,.24*G,{lp:520,rel:.03})}
    // chords: long pads in quiet parts, off-beat stabs in the drop
    const trip=[0,2,4,...(i>.5?[7]:[])];
    if(b===0&&(brk||bld||sec==='intro'||soft))for(const d of trip)this.tone('warm',this.note(ch+d,1),t,this.step*16.4,.17*G,{lp:bld?500+3000*rise:(brk?1500:900)+1600*(brk?rise:.3),att:.12,rel:.2,send:.3});
    if(drop&&!soft&&(b%8===3||b%8===6||b===0&&i>.35))for(const d of trip)this.tone(T.dirty?'saw':'warm',this.note(ch+d,1),t,this.step*1.5,(T.dirty?.14:.24)*G,{lp:1500+2900*i,lpTo:700,q:1.5,rel:.04,send:.22});
    // arp
    const ad=D(T.arp[b]);if(ad>=0&&!(drop&&i<.2&&!soft&&b%4)){const up=drop?0:0;this.tone('ep',this.note(ch+ad%7+(ad>6?7:0)-(ch>3?7:0),2+up),t,this.step*1.8,(soft?.2:.22)*G,{lp:900+(bld?3800*rise:brk?1500:2600*i+1200),lpTo:700,q:2.5,rel:.04,send:.45})}
    // lead: full in the drop, thinner in the break, answers itself an octave up when the multiplier is high
    const ph=T.lead[bar%4],ld=D(ph[b]);if(ld>=0&&!answer&&!(sec==='drop'&&round%2&&b%4&&!V(b+40,4))&&(drop||brk||soft)&&!(sec==='ride'&&sb%4<2)){let l=1;while(b+l<16&&ph[b+l]==='.'&&l<(soft?6:3))l++;const n=this.note(ld,2),v=(brk?.26:.4)*(T.root<41?1.25:1)*G*(soft?.7:1);
      this.tone(W,n,t,this.step*l*.92,v,{lp:brk?2400:T.lp*(this.voice.bright||1)*(.7+.5*i),lpTo:brk?900:T.lp*.45,q:1.2,rel:.06,send:.3});if(drop&&i>.55)this.tone('ep',n+12,t,this.step*l*.8,v*.4,{lp:T.lp,rel:.05,send:.4});if(drop&&i>.8)this.tone('warm',this.note(ld+2,2),t,this.step*l*.8,v*.4,{lp:T.lp*.8,rel:.05})}
    if(answer&&'x..x..x...x.x...'[(b+V(0,2)*8)%16]==='x'){const n=this.note(ch+[4,7,9,7,4,2,0,2][(b+V(1,8))%8]-(ch>3?7:0),2);this.tone('ep',n,t,this.step*3,.4*G,{lp:4200,lpTo:1400,rel:.12,send:.5});this.tone('tri',n-12,t,this.step*3,.16*G,{lp:1800,rel:.1,send:.3})}
  }
  // ---- effects, all tuned to the current track ----
  sfx(n,a=0){
    const t=this.c.currentTime+.002,p=PRIO[n]??(n.startsWith('w_')?3:2);
    // Small sounds give way when others are playing. What the player must hear always plays.
    this.heard=this.heard.filter(h=>t-h[0]<.16);if(p<2&&(this.heard.filter(h=>h[1]<2).length>p||this.heard.length>(p?5:1)))return;
    const F=this.bus[p],U=this.ui,j=(Math.random()-.5)*2,B=(x,g,r=1)=>this.buf(x,t,g*(1+.1*j),{rate:r*(1+.04*j),out:F}),N=(d,o=2)=>this.note(d,o),T=(w,m,dl,dur,g,o={})=>this.tone(w,m+.07*j,t+dl,dur,g,{out:F,rel:.03,...o,...(o.hz?{hz:o.hz*(1+.05*j)}:{})}),hz=m=>440*Math.pow(2,(m-69)/12);
    const Z=(d,g,k,h,o={})=>this.hiss(t,d,g*.8,k,h,{out:F,...o});
    const gap=n.startsWith('w_')?.09:[.2,.12,.03,.05][p];if(this.last[n]&&t-this.last[n]<gap)return;this.last[n]=t;this.heard.push([t,p]);const dk=DUCK[n];if(dk)this.duck(...dk);
    switch(n){
      case'graze':case'echo':{this.combo=t-this.comboT<2.4?Math.min(this.combo+1,15):0;this.comboT=t;const d=[0,1,2,4,5,7,8,9,11,12,14,15,16,18,19,21][this.combo],w=this.voice.graze||'tri';
        if(n==='echo'){T('tri',N(d+4,2),0,.22,.44,{send:.8,to:hz(N(d+7,2)),glide:.12});T('sq',N(d,3),.05,.2,.05,{lp:3000,send:.8})}
        else{const K=this.voice.skin;if(K){T(K[0],N(d+K[1],1),.015,.16+.06*a,.13,{lp:K[3],lpTo:K[3]*.5,send:.5});if(a>0)T(K[0],N(d+K[2],1),.06,.24,.1,{lp:K[3],send:.8})}T(w==='sq'?'warm':w,N(d,2),0,.09+.05*a,a?.32:.17,{send:a?.4:.1});if(a>0)T(w,N(d+4,2),.03,.12,.18,{send:.4});if(a>1){T('tri',N(d+7,3),.055,.28,.2,{send:.9});Z(.07,.16,'highpass',7000)}}break}
      case'phase':T('saw',N(0,1),0,.2,.2,{to:hz(N(0,3)),lp:2400,lpTo:9000});Z(.16,.2,'highpass',3000);break;
      case'dash':Z(.17,.5,'bandpass',420,{to:3200,q:.9});T('tri',0,0,.13,.42,{hz:260,to:85});if(this.voice.skin){const K=this.voice.skin;T(K[0],N(K[1],1),0,.22,.15,{to:hz(N(K[2],2)),lp:K[3],send:.6});T('tri',N(K[2],2),.07,.2,.12,{send:.8})}break;
      case'ready':T('ep',N(7,2),0,.07,.1);break;
      case'nodash':T('sq',N(0,1),0,.07,.1,{lp:900});break;
      case'hit':B('boom',.75,1.5);B('snare',.6,.7);T('saw',0,0,.3,.28,{hz:240,to:48,lp:2400,q:3});Z(.25,.34,'lowpass',2400,{to:180});break;
      case'die':{const D=this.voice.die,Q={deep:[['saw',-5],['saw',-12],['tri',-17]],choir:[['tri',14],['tri',18],['tri',21]],bright:[['saw',7],['tri',14],['tri',19]],bell:[['tri',12],['sq',19],['tri',24]],glass:[['tri',21],['tri',26],['tri',31]],glitch:[['sq',1],['sq',13],['sq',6]]}[D];if(Q)Q.forEach(([w,n],i)=>{for(let k=0;k<(D==='glitch'?4:2);k++)T(w,N(n,1),i*.09+k*(D==='glitch'?.07:.28),D==='deep'?.9:.7,.2/(k+1),{lp:D==='deep'?900:4200,lpTo:300,send:.9})})}B('boom',1,.9);T('saw',N(7,1),0,1.1,.3,{to:hz(N(0,-1)),lp:3000,lpTo:200,q:3});Z(1,.34,'lowpass',3000,{to:90});break;
      case'shield':T('tri',N(4,3),0,.3,.26,{send:.9});T('tri',N(8,3),.02,.3,.18,{send:.9});break;
      case'laser':T('warm',0,0,.17,.26,{hz:1050,to:130,lp:3600,lpTo:700});;break;
      case'shoot':T('sq',0,0,.075,.12,{hz:720,to:240,lp:2600});break;
      case'tick':T('sq',N(7,2),0,.028,.05,{lp:2400});break;
      case'shock':B('boom',.6,1.15);Z(.4,.22,'lowpass',1400,{to:120});break;
      case'blast':B('kick',.6,.8);Z(.2,.3,'lowpass',2600,{to:180});break;
      case'tile':B('kick',.5,1.2);T('sq',N(0,1),0,.09,.12,{lp:1500});break;
      case'wall':Z(.42,.26,'bandpass',260,{to:1300,q:1.2});T('saw',N(0,0),0,.3,.16,{lp:500});break;
      case'spin':T('saw',N(0,0),0,.5,.2,{lp:300,lpTo:2400,q:5});break;
      case'zone':T('saw',N(1,1),0,.5,.16,{to:hz(N(0,0)),lp:1400,q:3});break;
      case'missile':Z(.4,.9,'bandpass',700,{to:3400,q:2.4});B('hat',.3,.5);break;
      case'pop':T('tri',0,0,.08,.24,{hz:500,to:170});break;case'crack':T('sq',0,0,.05,.12,{hz:1900,to:700,lp:6000});B('hat',.3,.8);break;case'bounce':T('tri',0,0,.09,.26,{hz:260,to:120});break;
      case'pulse':T('tri',N(0,2),0,.35,.3,{to:hz(N(7,2)),send:.7});Z(.3,.2,'bandpass',900,{to:5000});break;
      case'w_laser':T('ep',N(9,2),0,.06,.1);break;case'w_zone':T('tri',N(4,1),0,.1,.221);break;case'w_shockwave':T('saw',N(0,0),0,.32,.221,{lp:240,lpTo:1100,q:4});break;case'w_pendulum':case'w_lattice':T('tri',N(2,1),0,.16,.2,{to:hz(N(5,1))});break;case'w_boomerang':for(const i of[0,1,2])T('tri',N(7-i*2,2),i*.06,.06,.12);break;case'w_shears':T('sq',N(9,2),0,.05,.1,{lp:3400});T('sq',N(5,2),.09,.05,.1,{lp:3400});break;case'w_fuse':Z(.2,.22,'highpass',5200);break;case'w_tide':Z(.6,.3,'lowpass',420,{to:1500});break;case'w_wall':T('sq',N(4,1),0,.08,.153,{lp:1200});T('sq',N(4,1),.12,.08,.153,{lp:1200});break;case'w_spinner':T('tri',N(2,2),0,.2,.204,{to:hz(N(7,2))});break;case'w_missile':for(const i of[0,1])T('ep',N(11,2),i*.09,.05,.09);break;case'w_marker':T('tri',N(7,2),0,.05,.119);break;case'w_comet':T('tri',N(0,2),0,.16,.238,{to:hz(N(-3,2))});break;
      case'echoin':T('tri',N(7,3),0,.7,.16,{to:hz(N(0,2)),att:.2,send:1});T('tri',N(9,3),.05,.7,.1,{to:hz(N(2,2)),att:.25,send:1});break;
      case'boss':for(const i of[0,1,2])T('saw',N([0,1,0][i],-1),i*.3,.4,.42,{lp:1400,lpTo:200,q:5});B('boom',.7,.7);break;
      case'bosshit':B('boom',.9,1);B('crash',.4,.8);T('saw',N(7,1),0,.6,.24,{to:hz(N(0,-1)),lp:4000,lpTo:300});break;
      case'doom':T('warm',0,0,6.4,.5,{hz:52,to:29,lp:420,lpTo:120});T('tri',0,0,6.2,.42,{hz:55,to:30});B('boom',.9,.6);Z(5.5,.16,'bandpass',190,{to:90,q:.8});break;
      case'crack2':B('snare',.5,.5);B('boom',.8,.8);Z(.9,.5,'highpass',1800,{to:500});for(const i of[0,1,2,3])T('sq',0,i*.07+.02,.03,.12,{hz:900-i*170,lp:2600});break;
      case'eye':T('warm',0,0,3.2,.34,{hz:98,to:61,lp:700,lpTo:200,send:.8});T('warm',0,.05,3.1,.3,{hz:104,to:64,lp:700,lpTo:200,send:.8});break;
      case'thump':T('tri',0,0,.16,.95,{hz:72,to:38});T('tri',0,.17,.2,.7,{hz:62,to:33});break;
      case'life':[0,2,4,7,9,11,14,16,18,21].forEach((d,i)=>T('ep',N(d,1),i*.13,1.1,.24,{send:.9}));for(const d of[0,4,7])T('warm',N(d,0),0,3.4,.16,{lp:1500,lpTo:600,send:.7});break;
      case'lifeheart':T('ep',N([0,2,4,7,9,11][a%6],2),0,.5,.34,{send:.8});T('tri',N([0,2,4,7,9,11][a%6],1),0,.4,.2,{send:.5});break;
      case'curse':T('warm',N(0,0),0,.7,.34,{lp:1300,lpTo:200,send:.6});T('warm',N(0,0)+1,0,.7,.3,{lp:1300,lpTo:200,send:.6});B('boom',.5,.8);break;
      case'heart':T('tri',N(0,0),0,.12,.3);T('tri',N(0,0),.16,.12,.2);break;
      case'orb':T('tri',N(4+a*1,2),0,.12,.26,{send:.5});T('tri',N(8+a,2),.05,.16,.2,{send:.5});break;
      case'chalwarn':for(const i of[0,1,2])T('ep',N([4,4,7][i],2),i*.13,.11,.16,{send:.3});break;
      case'chalwin':[0,4,7,9,11].forEach((d,i)=>T('tri',N(d,2),i*.055,.26,.24,{send:.6}));break;
      case'chalfail':T('tri',N(2,2),0,.14,.2);T('tri',N(0,2),.13,.26,.2);break;
      case'wave':if(this.voice.kit)for(const[d,l]of[[0,.09],[.13,.3]])for(const f of[2350,2480])T('sq',0,d,l,.035,{hz:f,to:f*1.015,lp:5200,send:.3});break;case'clear':[0,2,4,7].forEach((d,i)=>T('tri',N(d,2),i*.06,.24,.25,{send:.6}));break;
      case'win':[0,2,4,7,9,11,14].forEach((d,i)=>{T('saw',N(d,1),i*.075,.36,.16,{lp:4000,send:.6});T('tri',N(d,2),i*.075,.36,.2,{send:.6})});B('crash',.35);break;
      case'record':[4,7,9,11,14,11,14].forEach((d,i)=>T('tri',N(d,2),i*.08,.3,.26,{send:.7}));B('crash',.3,1.1);break;
      case'pick':T('tri',N(0,2),0,.12,.26,{send:.4});T('tri',N(4,2),.06,.14,.26,{send:.4});T('tri',N(7,2),.12,.3,.26,{send:.7});break;
      case'unlock':[0,4,7,11,14].forEach((d,i)=>T('tri',N(d,2),i*.08,.45,.22,{send:.9,out:U}));break;
      case'equip':{const K=this.voice.skin;if(K)[0,K[1],K[2],K[2]+5].forEach((d,i)=>T(K[0],N(d,1),i*.07,.4,.2,{lp:K[3],lpTo:K[3]*.4,out:U,send:.9}))}break;
      case'buy':T('tri',N(7,2),0,.08,.4,{out:U});T('tri',N(11,2),.07,.3,.4,{out:U,send:.6});break;
      case'ui':T('ep',N(4,2),0,.035,.2,{out:U,lp:2600});break;case'back':T('ep',N(0,2),0,.04,.18,{out:U,lp:2200});break;case'denied':T('sq',N(1,1),0,.09,.12,{lp:900,out:U});T('sq',N(0,1),.1,.12,.12,{lp:900,out:U});break;
    }
  }
}
// ---- the live instance ----
let ac=null,E=null,vol={music:.7,sfx:.8,ui:.6,mute:false},want='menu',mix={duck:1,low:false};
const RAW=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
// Back from another app a phone can hold the sound back, or say that it runs while its clock stands still.
// The watch asks again every 1.2 seconds, and when that does not help the next touch starts a new context.
let seen=-1,still=0,tries=0;
function watch(){const t=ac.currentTime;if(document.hidden||t!==seen){if(t!==seen)tries=0;seen=t;still=0}else if(++still>=40){still=0;tries++;if(ac.state==='running')ac.suspend().catch(()=>{});ac.resume().catch(()=>{})}if(E&&ac.state==='running')E.run(t+.16)}
function engine(){const o=E;E=new Engine(ac);applyVol(0);if(o){E.rate=o.rate;E.goal=o.goal;E.inten=o.inten}if(mix.low)E.lp.frequency.value=650;if(pendingVoice)E.voice=pendingVoice;E.play(want)}
export function initAudio(){
  if(!RAW)return;if(ac&&tries<2){if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{});return}
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){} // play even with the ring switch off on iPhone and iPad
  const old=ac;try{ac=new RAW({latencyHint:'interactive'})}catch(e){tries=0;if(!old)throw e;return}ac.resume().catch(()=>{});seen=-1;still=tries=0;
  if(old){if(E)engine();old.close().catch(()=>{})}else setTimeout(()=>{engine();setInterval(watch,30)},0);
}
if(typeof window!=='undefined')for(const e of['pointerup','touchend','keydown','click'])addEventListener(e,initAudio,{passive:true});
let pendingVoice=null;export function setVoice(v){pendingVoice=v||{};if(E)E.voice=pendingVoice}
function applyVol(tc=.06){if(!E)return;const t=ac.currentTime,k=vol.mute?0:1,q=v=>k*v*v;E.music.gain.setTargetAtTime(q(vol.music)*.95*mix.duck,t,tc||.001);E.fx.gain.setTargetAtTime(q(vol.sfx)*1.05,t,.02);E.ui.gain.setTargetAtTime(q(vol.ui)*1.1,t,.02)}
export function setVolume(v){vol={...vol,...v};applyVol()}
export function setTrack(id){want=id;if(E)E.play(id)}
export function setMix(m){if(m.odd!=null)odd=m.odd;if(!E)return;if(Number.isFinite(m.intensity))E.goal=cl(m.intensity,0,1);if(m.rate>0&&Math.abs(m.rate-E.rate)>.005)E.rate=m.rate;if(m.duck!=null&&m.duck!==mix.duck){mix.duck=m.duck;applyVol()}if(m.low!=null&&m.low!==mix.low){mix.low=m.low;E.lp.frequency.setTargetAtTime(m.low?650:20000,ac.currentTime,m.low?.08:.2)}}
export const cue=(k,s)=>{if(E&&ac.state==='running')E.cue(k,s)};
export const sfx=(n,a)=>{if(E&&ac.state==='running'&&!vol.mute)E.sfx(n,a)};
export const beatNow=()=>E?E.beat():null;
export function suspendAudio(b){if(ac)(b?ac.suspend():ac.resume()).catch(()=>{})}
