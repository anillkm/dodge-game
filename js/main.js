import {Game} from './game.js';
import {Bullet,Wall,S} from './hazards.js';
import {WORLDS,DIFFS,EVENTS,UPGRADES} from './content.js';
import {botInput} from './bot.js';
import {input,poll,on,setView,setPlaying,setPlayer,clearInput} from './input.js';
import {backdrop,frame} from './backdrop.js';
import {store,save,record,today,refresh} from './store.js';
import {find} from './cosmetics.js';
import {hash} from './rng.js';
import {glow,rgba,TAU} from './draw.js';
import {initAudio,setMusic,setVolume,sfx,suspendAudio} from './audio.js';
import {startRun,submit} from './leaderboard.js';
import {adBreak} from './ads.js';
import * as UI from './ui.js';
const {$}=UI,cv=$('#cv'),c=cv.getContext('2d',{alpha:false});
let g=null,phase='menu',W=0,H=0,dpr=1,q=1,view={x:0,y:0,k:1},last=0,ticket=null,opts=null,tut=null,slow=0,frames=0,beat=false,hudc={};
WORLDS.forEach((w,i)=>w.idx=i);setVolume({music:store.set.music,sfx:store.set.sfx});refresh();
const cos=()=>({skin:store.eq.skin,trail:store.eq.trail,burst:store.eq.burst,color:find('color',store.eq.color).hex});
// ---------- sizing: the arena is drawn wherever the visible .slot sits ----------
function size(){dpr=Math.min(window.devicePixelRatio||1,2)*q;W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);place()}
function place(){const s=phase==='menu'?$('#slot-home'):$('#slot-play');if(!s)return;const r=s.getBoundingClientRect();if(r.width<10)return;view={x:r.left,y:r.top,k:r.width/S};setView(view);
  const pos=(e,top,w)=>{e.style.left=r.left+r.width*(1-w)/2+'px';e.style.width=r.width*w+'px';e.style.top=top+'px'};pos($('#boss'),r.top+10,.6);pos($('#event'),r.top+r.height-32,.9);pos($('#tip'),r.top+r.height*.1,1);$('#banner').style.top=r.top+r.height*.26+'px'}
addEventListener('resize',()=>{size()});
// ---------- flow ----------
function attract(i=Math.floor(Math.random()*5)){
  g=new Game({mode:'adventure',world:i,diff:DIFFS[1],cos:cos(),settings:store.set,hooks:{upgrade:(l,x)=>x.choose(0),over:()=>setTimeout(()=>phase==='menu'&&attract(),0)}});g.s.maxHp=g.hp=9;setMusic({world:g.world,menu:true,intensity:.1,duck:1});document.documentElement.style.setProperty('--ac',g.world.accent)}
const go={home(){phase='menu';tut=null;clearInput();$('#hud').hidden=$('#boss').hidden=$('#event').hidden=$('#tip').hidden=true;$('#banner').classList.remove('on');UI.home(go);if(!g||!g.menu||g.state==='over')attract();g.menu=true;place()},
 preview:i=>{attract(i);g.menu=true},play(){if(!store.tut&&store.mode!=='training')go.tutorial(true);else begin()},restart(){begin(opts)},resume(){if(phase!=='pause')return;UI.hide();phase='play';clearInput();setMusic({duck:1});last=performance.now()},tutorial:t=>startTut(t)};
function begin(o){
  initAudio();const mode=o?o.mode:store.mode,diff=o?o.diff:store.diff,day=today();opts={mode,diff,world:o?o.world:mode==='adventure'?UI.selection.world:0,drill:o?o.drill:UI.selection.drill,day};
  UI.hide();phase='play';tut=null;hudc={};beat=false;clearInput();$('#hud').hidden=false;$('#boss').hidden=$('#event').hidden=$('#tip').hidden=true;$('#banner').classList.remove('on');place();
  ticket=null;const mine=opts;startRun(mode,diff).then(t=>{if(opts===mine)ticket=t});
  g=new Game({mode,diff:DIFFS.find(d=>d.id===diff),world:opts.world,drill:opts.drill,drillK:1.2,seed:mode==='daily'?hash('echoskim'+day):undefined,cos:cos(),settings:store.set,hooks});
}
function pause(){if(phase!=='play'||!g||g.state==='over')return;phase='pause';setMusic({duck:.35});clearInput();UI.pause(g,go)}
const buzz=p=>{if(store.set.haptics&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}};
let bt;const hooks={sfx,banner(a,b,t){const e=$('#banner');e.innerHTML='<b></b><span></span>';e.firstChild.textContent=a;e.lastChild.textContent=b||'';e.classList.add('on');clearTimeout(bt);bt=setTimeout(()=>e.classList.remove('on'),t*1000)},
 world(w){document.documentElement.style.setProperty('--ac',w.accent);setMusic({world:w,menu:false})},upgrade(l,x){setMusic({duck:.5});$('#banner').classList.remove('on');setTimeout(()=>UI.upgrade(l,x,i=>{setMusic({duck:1});clearInput();x.choose(i);place()}),x.wave?120:0)},
 hit(){buzz(60)},graze(n){const b=$('#h-mult b');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump');if(n.endsWith('PERFECT'))buzz(12)},
 event(id){const e=$('#event');e.hidden=!id;if(id)e.dataset.n=EVENTS[id].name},
 async over(run,x){
  if(phase!=='play')return;if(opts.mode==='adventure'){const reach=Math.min(4,run.win?4:Math.floor((x.wave-1)/5));if(reach>store.world)store.world=reach}
  phase='results';clearInput();setMusic({duck:.45});const rec=record(run,opts.mode,opts.diff,opts.day),o=opts,tk=ticket;await adBreak('results');
  const fin=()=>{UI.results(run,rec,o,go);place();submit(run,o.mode,o.diff,o.day,tk).then(r=>{if(opts===o&&phase==='results')UI.rankNote(r)})};
  if(!store.nick&&!store.asked&&store.stats.runs>=2)UI.askName(fin);else fin();if(rec.L1.level>rec.L0.level||rec.fresh.length)sfx('unlock');
 }};
// ---------- tutorial ----------
const touch=()=>document.documentElement.classList.contains('touch')||matchMedia('(pointer:coarse)').matches,kn=k=>store.set.keys[k].replace(/^Key/,'').replace('ShiftLeft','Shift');
function startTut(then){initAudio();opts={mode:'training',diff:'calm',drill:'echo'};UI.hide();phase='play';hudc={};clearInput();if(touch())document.documentElement.classList.add('touch');$('#hud').hidden=false;$('#boss').hidden=$('#event').hidden=true;place();
  g=new Game({mode:'training',diff:DIFFS[0],drill:'echo',cos:cos(),settings:store.set,tutorial:'noecho',hooks});$('#banner').classList.remove('on');tut={i:-1,then,w:0};next()}
const TS=[
 {t:'Move to the rings',d:()=>touch()?'Drag anywhere. The dot follows your finger from a distance.':`${kn('up')} ${kn('left')} ${kn('down')} ${kn('right')} or the arrow keys`,start(){tut.dots=[[200,300],[600,250],[400,640]]},run(){const p=g.player;tut.dots=tut.dots.filter(d=>{if(Math.hypot(p.x-d[0],p.y-d[1])<34){sfx('graze',1);g.burst(d[0],d[1],'#ffe14d',12);return false}return true});return!tut.dots.length}},
 {t:'Almost touch the shots',d:()=>'Close passes are grazes. They pay points and raise your multiplier. Land three.',start(){tut.n=g.run.grazes},run(dt){tut.w-=dt;if(tut.w<=0){tut.w=1.5;const p=g.player,s=Math.random()<.5?1:-1;for(const o of[-1,1])g.add(new Bullet({x:s>0?0:S,y:p.y+o*30,vx:s*170,vy:0,r:9}))}return g.run.grazes-tut.n>=3}},
 {t:'Dash through the wall',d:()=>(touch()?'Tap Dash, or tap with a second finger, while moving into it.':`Press ${kn('dash')} while moving into it.`)+' You are untouchable mid-dash.',start(){tut.n=g.run.phase;tut.w=0;g.clearHazards(true)},run(dt){tut.w-=dt;if(tut.w<=0){tut.w=4.2;g.add(new Wall({side:g.player.x>400?0:1,warn:1.2,v:190,gaps:[]}))}return g.run.phase>tut.n}},
 {t:'This is your Echo',d:()=>'It walks the path you just took. Touching it hurts. Skim past it twice for a big bonus.',start(){tut.n=g.run.echo;g.clearHazards(true);g.tut=true;g.echoClock=9},run(){return g.run.echo-tut.n>=2}},
];
function next(){tut.i++;const s=TS[tut.i];if(!s){const th=tut.then;store.tut=true;save();$('#tip').hidden=true;tut=null;sfx('win');if(th){hooks.banner('You are ready','',1);const x=g;setTimeout(()=>{if(g===x&&phase==='play')begin()},1100)}else go.home();return}
  tut.w=0;s.start();const e=$('#tip');e.hidden=false;e.innerHTML='<b></b><span></span><button>Skip tutorial</button>';e.children[0].textContent=s.t;e.children[1].textContent=s.d();e.children[2].onclick=()=>{tut.i=TS.length;next()}}
// ---------- HUD ----------
const set=(k,v,f)=>{if(hudc[k]!==v){hudc[k]=v;f(v)}};
function hud(){
  const tr=g.mode==='training';set('sc',tr?(tut?'Tutorial':'Practice'):Math.floor(g.score).toLocaleString('en'),v=>$('#h-score').textContent=v);
  const pbk=opts.mode==='daily'?'daily:'+opts.day:opts.mode+':'+opts.diff,pb=store.best[pbk]||0;
  set('pb',tr||!pb?-1:Math.min(100,Math.floor(g.score/pb*200)/2),v=>{const e=$('#h-best');e.hidden=v<0;e.style.setProperty('--p',v+'%');e.lastElementChild.textContent=v>=100?'New best':'Best '+pb.toLocaleString('en')});
  if(pb&&!beat&&g.score>pb&&!tr){beat=true;hooks.banner('New best','Everything from here is extra',1.6);sfx('win')}
  set('mu',g.mult.toFixed(1),v=>$('#h-mult b').textContent='x'+v);
  set('wv',tr?'t':g.mode==='rush'?'r'+Math.max(0,Math.ceil(60-g.waveT)):'w'+g.wave,v=>$('#h-wave').innerHTML=tr?'':g.mode==='rush'?v.slice(1)+' s<small>remaining</small>':`${g.mode==='bossrush'?'Boss':'Wave'} ${g.wave}<small>${g.world.name}</small>`);
  set('hp',tr||g.mode==='rush'?'':g.hp+'/'+g.s.maxHp,v=>{const e=$('#h-hp');e.setAttribute('aria-label',v?v+' hearts':'');e.innerHTML=v?Array.from({length:g.s.maxHp},(_,i)=>`<i class="${i<g.hp?'':'off'}"></i>`).join(''):''});
  set('up',g.run.upgrades,()=>$('#h-ups').innerHTML=UPGRADES.filter(u=>g.up[u.id]).map(u=>`<span style="--t:${UI.TAGCOL[u.tag]}">${u.name}${g.up[u.id]>1?' '+g.up[u.id]:''}</span>`).join(''));
  set('pd',g.run.dashes>1||g.t>14,v=>$('#pad').classList.toggle('off',v));const d=g.dashes>0;set('da',d?100:Math.round(g.dashCd/g.s.dashCd*50)*2,v=>{const e=$('#b-dash');e.classList.toggle('on',d);e.style.setProperty('--c',v+'%')});set('dn',g.s.charges>1?g.dashes:0,v=>$('#b-dash span').textContent=v?'Dash '+v:'Dash');
  const b=g.boss;set('bo',b?b.d.name:'',v=>{const e=$('#boss');e.hidden=!v;if(v)e.firstElementChild.textContent=v});if(b)set('bh',Math.max(0,Math.round(b.hp/b.max*200)/2),v=>$('#boss i').style.width=v+'%');
  if(g.event)set('ev',Math.ceil(g.event.t),v=>$('#event').textContent=EVENTS[g.event.id].name+' '+v);else if(!$('#event').hidden)$('#event').hidden=true;
}
// ---------- loop ----------
function render(t){
  const s=dpr,v=view;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle=g.pal.bg;c.fillRect(0,0,cv.width,cv.height);
  const gr=c.createRadialGradient(cv.width/2,cv.height/2,0,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.7);gr.addColorStop(0,g.pal.bg2);gr.addColorStop(1,g.pal.bg);c.globalAlpha=.35;c.fillStyle=gr;c.fillRect(0,0,cv.width,cv.height);c.globalAlpha=1;
  const sh=(phase==='menu'?0:g.shk*store.set.shake),ox=(Math.random()-.5)*sh,oy=(Math.random()-.5)*sh;c.setTransform(v.k*s,0,0,v.k*s,(v.x+ox*v.k)*s,(v.y+oy*v.k)*s);
  c.save();c.beginPath();c.rect(0,0,S,S);c.clip();const mt=store.set.reduced?t*.25:t;backdrop(c,g,mt);
  if(tut&&tut.dots&&tut.i===0)for(const d of tut.dots){glow(c,d[0],d[1],60,'#ffe14d',.8);c.strokeStyle='#ffe14d';c.lineWidth=4;c.beginPath();c.arc(d[0],d[1],22+3*Math.sin(t*5),0,TAU);c.stroke()}
  g.draw(c);if(g.flash>0&&!store.set.reduced){c.fillStyle=rgba(g.pal.hz,.22*g.flash);c.fillRect(0,0,S,S)}c.restore();frame(c,g,t);
}
function loop(now){
  requestAnimationFrame(loop);const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;if(!g||document.hidden)return;
  if(phase==='play'){poll();g.focus=input.focus;g.update(dt,input);if(tut&&g.state==='play'){tut.hold=(tut.hold||0)-dt;if(TS[tut.i].run(dt))next()}if(phase==='play'){hud();setMusic({intensity:Math.min(1,(g.mult-1)/7*.75+(g.boss?.35:0)+Math.min(.25,g.k*.04))})}}
  else if(phase==='menu'&&UI.screen()==='home'||phase==='results'){if(phase==='menu')g.update(dt,botInput(g));else g.fx(dt)}
  if(phase!=='menu'||UI.screen()==='home')render(now/1000);UI.tickUI(now/1000);
  // drop resolution when a device cannot keep up
  if(frames%20===0&&(phase==='play'||phase==='menu'))place();
  frames++;if(phase==='play'&&raw<.2){slow+=raw>.021?1:0}if(frames>=120){if(phase==='play'&&slow>55&&q>.62){q=Math.max(.6,q-.2);size()}frames=slow=0}
}
// ---------- wiring ----------
setPlaying(()=>phase==='play'&&!!g&&g.state!=='upgrade'&&g.state!=='over');setPlayer(()=>g&&g.player);
on('pause',()=>{if(phase==='play'&&g.state!=='upgrade')pause();else if(phase==='pause')UI.screen()==='pause'?go.resume():UI.pause(g,go);else UI.back(go)});
on('restart',()=>{if(phase==='results'&&UI.screen()==='results'||phase==='play'&&!tut&&g.state!=='upgrade')go.restart()});
on('blur',()=>{if(phase==='play'&&g.state==='play')pause()});
on('key',e=>{initAudio();if(UI.screen()==='upgrade')UI.upgrade.key(e);if((e.code==='Enter'||e.code==='Space')&&(document.activeElement===document.body||!document.activeElement)){if(UI.screen()==='home')go.play();else if(UI.screen()==='results'&&e.code==='Enter')go.restart()}});
$('#b-pause').onclick=pause;document.addEventListener('visibilitychange',()=>{suspendAudio(document.hidden);if(document.hidden)pause();last=performance.now()});
if(matchMedia('(pointer:coarse)').matches)document.documentElement.classList.add('touch');
size();go.home();document.fonts&&document.fonts.ready.then(()=>place());last=performance.now();requestAnimationFrame(loop);
if(/[?&]test\b/.test(location.search))window.__t={get g(){return g},get phase(){return phase},get view(){return view},go,UI,store,begin,bot:()=>botInput(g),input};
