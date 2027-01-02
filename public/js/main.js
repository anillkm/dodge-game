import {Game} from './game.js';
import {Bullet,Wall,S} from './hazards.js';
import {WORLDS,DIFFS,MODES,UPGRADES,CURSES} from './content.js';
import {lot,weekNo} from './period.js';
import {CH} from './challenges.js';
import {themeOf,applyTheme,hour} from './themes.js';
import {setFx,soft,setStyle,style} from './draw.js';
import {botInput} from './bot.js';
import {input,poll,pollMenu,on,setView,setPlaying,setPlayer,clearInput} from './input.js';
import * as Feel from './feel.js';import {tipFor} from './tips.js';import {backdrop,frame,outer,hourClock,moon} from './backdrop.js';
import {store,save,record,today,refresh,event,auraId,bestKey,onOther,room} from './store.js';
import {find,kit} from './cosmetics.js';
import {hash} from './rng.js';
import {Tape} from './tape.js';
import {glow,rgba,TAU} from './draw.js';
import {initAudio,setTrack,setMix,setVoice,cue,beatNow,setVolume,sfx,suspendAudio} from './audio.js';
import {keepCopy,fresh} from './app.js';
import * as Aw from './awardsui.js';
import {lotOf,sendWaiting,startRun,seedWait,takeSeed,submit,saveLocal,setName,wearTitle,seasonRound} from './leaderboard.js';
import * as X from './friends.js';
import {adBreak} from './breaks.js';
import * as UI from './ui.js';
import {NetGame} from './netgame.js';import {NetTape} from './tape.js';
import {BossGame} from './bossgame.js';import {END,verdict} from './hunt.js';import {BondGame} from './bondgame.js';import {verdict as bondEnd} from './bond.js';import * as Bar from './bossbar.js';
import * as N from './net.js';
import * as O from './online.js';import * as Say from './say.js';import * as Pace from './pace.js';
import {T,fmt,fmtNow,setLang} from './lang.js';
import {sync,signedIn} from './cloud.js';
import {crew,setup as crewReady} from './crew.js';
import {start as beHere,crowd} from './crowd.js';
const {$}=UI,cv=$('#cv'),c=cv.getContext('2d',{alpha:false});
let g=null,phase='menu',W=0,H=0,dpr=1,q=1,view={x:0,y:0,k:1},last=0,ticket=null,opts=null,tut=null,slow=0,ticks=0,frames=0,beat=false,hudc={};
{const v=store.set;setVolume({music:v.music,sfx:v.sfx,ui:v.ui,mute:v.mute})}refresh();setLang(store.set.lang);room.fn=()=>{if(phase==='menu'&&UI.screen()==='home')UI.home(go)};
let trial=null;const eqp=()=>({...store.eq,...trial}); // trial: something from the shop, worn for one practice run
let odd=false;const strange=()=>location.hostname==='localhost'&&window.__odd!==undefined?!!window.__odd:new Date().getHours()===0;
function turn(){const v=strange();if(v!==odd){odd=v;setMix({odd});theme()}return odd}
function theme(){const e=eqp(),t=themeOf(e.theme);setFx(store.set.fx);document.documentElement.dataset.fx=style.fx;setStyle(t);setVoice({...t.voice,...(find('skin',e.skin).snd?{skin:find('skin',e.skin).snd}:{}),die:find('burst',e.burst).die||find('skin',e.skin).die});UI.applyThemeUI(odd);if(g){g.o.cos=cos();recolor()}}
// New colours for a run that is going on. Only the colours: starting the world again would move its current, and the server could not confirm the run.
function recolor(){const p=applyTheme(g.cos.theme,g.world,store.set.colorblind);g.pal=g.o.odd?hour(p):p;document.documentElement.style.setProperty('--ac',g.pal.accent)}
function layout(){const r=document.documentElement,s=store.set;r.classList.toggle('lefty',s.lefty);r.style.setProperty('--ds',Math.max(80,Math.min(160,s.dsize||104))+'px');r.style.setProperty('--da',Math.max(.3,Math.min(1,s.dalpha||1)))}
const cos=()=>{const e=eqp();return{skin:e.skin,trail:e.trail,burst:e.burst,color:find('color',e.color).hex,theme:e.theme,aura:auraId(e)}};
// ---------- sizing: the arena is drawn wherever the visible .slot sits ----------
function size(){dpr=Math.min(window.devicePixelRatio||1,2)*q;W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);place()}
function place(){if((scrollX||scrollY)&&document.body.classList.contains('playing'))scrollTo(0,0); // a phone's keyboard can leave the page pushed up
  const s=phase==='menu'?$('#slot-home'):$('#slot-play');if(!s)return;const r=s.getBoundingClientRect();if(r.width<10)return;view={x:r.left,y:r.top,k:r.width/S};setView(view);if(g&&g.net)g.label=Math.min(26,Math.max(13,11/view.k));
  const pos=(e,top,w)=>{e.style.left=r.left+r.width*(1-w)/2+'px';e.style.width=r.width*w+'px';e.style.top=top+'px'};pos($('#boss'),r.top+10,.6);pos($('#event'),r.top+r.height-32,.9);pos($('#tip'),r.top+r.height*.1,1);$('#banner').style.top=r.top+r.height*.26+'px'}
addEventListener('resize',()=>{size()});
// ---------- flow ----------
function attract(i=Math.floor(Math.random()*5)){
  turn();g=new Game({odd,mode:'adventure',world:i,diff:DIFFS[1],cos:cos(),settings:store.set,hooks:{upgrade:(l,x)=>x.choose(0),over:()=>setTimeout(()=>phase==='menu'&&attract(),0)}});g.s.maxHp=g.hp=9;g.plan=[];setTrack('menu');setMix({intensity:.35,duck:1,rate:1,low:false});document.documentElement.style.setProperty('--ac',g.pal.accent)}
const go={game:()=>g,rank:(run,o,tk)=>Promise.resolve(tk).then(t=>submit(run,o.mode,o.diff,t,o)).then(r=>{if(r.ghost)X.freshGhost();Aw.arrive(r);if(opts===o&&phase==='results')UI.rankNote(r,o);else Aw.quiet(r.news,UI.toast)}),online:()=>O.page(),idle:()=>phase!=='play'&&phase!=='pause',extra:()=>{const d=UI.decree(),r=UI.rival();return{rule:d?d.id:'',...(r?{boss:r.kind%4}:{})}},
 // The room is gone. A run that is still going ends here, unless its results are already on the screen.
 leaveRun(){if(phase==='results'&&UI.screen()==='netres')return false;if(opts&&opts.net&&phase==='play')payNet();N.net.game=null;return true},theme,layout,placed:()=>place(),home(){if(fresh())return;Say.quiet();Bar.draw(null);document.body.classList.remove('fated','watching');if(trial){trial=null;g=null;theme()}phase='menu';tut=null;clearInput();$('#hud').hidden=$('#boss').hidden=$('#event').hidden=$('#tip').hidden=true;$('#banner').classList.remove('on');document.body.classList.remove('playing');setTrack('menu');setMix({intensity:.35,duck:1,rate:1,low:false});UI.home(go);O.dot();O.showAsk();if(!g||!g.menu||g.state==='over')attract();g.menu=true;place()},
 preview:i=>{attract(i);g.menu=true},play(){if(!store.tut&&store.mode!=='training')go.tutorial(true);else{const w=store.mode==='daily'&&UI.readyDecree();w?w.then(()=>phase==='menu'&&begin()):fight()}},restart(){const o=opts;if(o.mode==='rival'){fight(o);return}begin(o);if(trial)g.mult=2.4},resume(){if(phase!=='pause')return;UI.hide();phase='play';clearInput();setMix({duck:1});last=performance.now();hold()},tutorial:t=>startTut(t),duel(d){const o={mode:d.mode,diff:d.diff,world:d.world,seed:d.seed,mods:d.mods,duel:d};store.tut?begin(o):startTut(o)},tryOn(k,id){trial={[k]:id,...k==='skin'&&kit(find(k,id))};theme();begin({mode:'training',diff:'calm',drill:'bullets',world:0,trial:true});g.mult=2.4;hooks.banner(find(k,id).name,'Graze to see every form',2.2)},practice(o,d){begin({mode:'training',diff:o.diff,drill:d,world:0,back:{mode:o.mode,diff:o.diff,world:o.world,seed:o.seed,mods:o.mods,duel:o.duel}})},
 // From a drill straight into the mode it was for.
 played(){const b=opts&&opts.back;if(b)b.mode==='rival'?fight(b):begin(b)},backTo:()=>opts&&opts.back?MODES.find(m=>m.id===opts.back.mode).name:'',rematch(o){begin({...o,duel:null,rematch:true})}};
// The Rival Boss is fought with the health it has right now. Once it has fallen there is only the monument.
async function fight(o){if((o?o.mode:store.mode)==='rival'){const p=phase;if(!UI.rival()||UI.rival().old)await Promise.race([UI.loadRival(true),new Promise(r=>setTimeout(r,2500))]);if(phase!==p)return;const d=UI.rival();if(d&&d.old&&!d.fell)UI.toast('No connection. You fight the boss as it was last seen, and this fight does not count.');if(d&&(d.fell||d.hp<=0)){go.home();UI.rivalPage(go);return}if(!d)UI.toast('You are offline. This fight does not count.')}begin(o)}
// A ranked run is played with a seed from the server. It nearly always lies ready; if it is still on its way, the start waits a moment for it.
let due=0;function begin(o){
  const m=o?o.mode:store.mode,own=m==='daily'||m==='training'||!!(o&&o.duel),w=own?null:seedWait(),p=phase,n=++due;if(!w)return launch(o,own);initAudio();w.then(()=>{if(n===due&&phase===p)launch(o,own)})}
let again=false; // Restart was pressed while the run was ending: it is counted first
function launch(o,own){
  again=false;initAudio();turn();const mode=o?o.mode:store.mode,diff=o?o.diff:store.diff,day=today(),s=own?null:takeSeed();const duel=o&&o.duel||null,rematch=!!(o&&o.rematch);
  opts={mode,diff,back:o&&o.back,world:o?o.world:mode==='adventure'?UI.selection.world:0,drill:o?o.drill:UI.selection.drill,day,duel,rematch,rule:mode==='daily'&&!duel?(UI.decree()||{id:''}).id:null,seed:duel?o.seed:mode==='daily'?hash('echoskim'+day):s?s.seed:crypto.getRandomValues(new Uint32Array(1))[0],mods:duel?o.mods:mode==='event'?event().mods:[]};if(opts.rule)opts.mods=[opts.rule];
  const A=document.activeElement;A&&A!==document.body&&A.blur();UI.hide();phase='play';document.body.classList.add('playing');tut=null;hudc={};beat=false;setMix({duck:1,rate:1,low:false});clearInput();$('#hud').hidden=false;$('#boss').hidden=$('#event').hidden=$('#tip').hidden=true;$('#banner').classList.remove('on');place();
  hold();document.body.classList.remove('fated');ticket=startRun(mode,diff,s,own);if(mode==='daily')X.loadGhost(); // fresh for the next try
  if(mode==='rival'){const d=UI.rival();opts.rival=d?{kind:d.kind,hp:d.hp,max:d.max,rage:d.rage}:{kind:weekNo()%4,hp:1000,max:1000,rage:0}}
  if(mode!=='training'){opts.tape=new Tape();if(opts.rival)opts.boss={...opts.rival}}
  g=new Game({odd,mode,tape:opts.tape,rival:opts.rival,diff:DIFFS.find(d=>d.id===diff),world:opts.world,drill:opts.drill,drillK:1.2,seed:opts.seed,mods:opts.mods,record:mode==='daily'&&!duel,ghost:mode==='daily'&&!duel?X.ghostFor():null,cos:cos(),settings:store.set,hooks});
  Pace.begin(mode==='training'||duel?'':bestKey(mode,diff,opts.day),opts.world|0);if(opts.rule!==null)g.run.rule=opts.rule;if(opts.rule){const d=UI.decree();hooks.banner(d.name,d.rule,3)}
  // The lot comes with the server's ticket. Offline the device draws it, with the same odds.
  const x=g,t0=ticket;if(mode!=='training')Promise.resolve(t0).then(t=>{if(g!==x)return;const r=crypto.getRandomValues(new Uint32Array(2)),f=location.hostname==='localhost'&&window.__fate||(t?lotOf():lot(r[0],r[1],mode));if(f)x.lot(f)});
}
// ---------- a run with other people ----------
let paid=null;
function payNet(){const r=g&&g.out&&g.out.run;if(!r||paid===g||opts.mode==='training')return null;paid=g;return record({...r,win:!!r.won},opts.mode,opts.diff,opts.day,true,true)}
function goNet(m){
  initAudio();turn();O.hideAsk();opts={mode:m.mode,diff:m.diff,world:0,drill:m.drill,day:today(),net:true,no:m.no,seed:m.seed};ticket=null;
  const A=document.activeElement;A&&A!==document.body&&A.blur();UI.hide();phase='play';document.body.classList.remove('fated');document.body.classList.add('playing');tut=null;hudc={};beat=false;paid=null;setMix({duck:1,rate:1,low:false});clearInput();$('#hud').hidden=false;$('#boss').hidden=$('#event').hidden=$('#tip').hidden=true;$('#banner').classList.remove('on');place();
  Say.quiet();const line=N.begin(m);let over=null;const nh={...hooks,
    upgrade(l,x){setMix({duck:.55});$('#banner').classList.remove('on');if(g!==x&&g&&g.net&&g.o.seed!==x.o.seed)return;UI.upgrade(l,x,i=>{setMix({duck:1});clearInput();if(x.state==='upgrade')x.choose(i);place()});const h=$('.pickh');if(h)h.insertAdjacentHTML('beforebegin','<p class="opick"><i></i><span>Everyone picks at the same time</span></p>')},
    auto(){if(UI.screen()==='upgrade'){UI.hide();setMix({duck:1});clearInput();place()}},ready(x){N.picked(x.offerNo);hooks.banner('Waiting for the others','',9)},wave(){if(phase==='play'&&UI.screen()==='upgrade')UI.hide()},
    out(o,x){N.out(o);if(o.win||x.fate)return;watchBar()},sceneOver(){document.body.classList.remove('fated');over?over():watchBar()}};
  const king=!!m.hunt&&m.hunt.boss===(N.net.room||{}).you&&!m.watch;g=new(m.bond?BondGame:m.hunt?BossGame:NetGame)({bond:m.bond&&{...m.bond,slot:(N.net.room||{}).you,back:m.back},hunt:m.hunt&&{...m.hunt,name:N.nameOf(((N.net.room||{}).pl||[]).find(p=>p.slot===m.hunt.boss)||{name:m.hunt.name}),role:king?'boss':m.watch?'watch':'run',you:T('You')},odd,mode:m.mode,kind:m.kind,diff:DIFFS.find(d=>d.id===m.diff),world:0,drill:m.drill,drillK:1.2,seed:m.seed,mods:m.mods,doom:m.lot&&m.lot.doom,grace:m.lot&&m.lot.grace,cos:cos(),settings:store.set,rec:king||m.back||m.out||m.watch||m.mode==='training'?null:new NetTape(),net:{...line,n:m.n},hooks:nh});g.watch=N.watch;N.net.game=g;const x=g;
  if(m.hunt)hooks.banner(king?'You are the boss':'60 seconds',king?(touch()?'Take every heart within 60 seconds. Tap your attacks. The arrows change your form.':'Take every heart within 60 seconds. Keys 1 to 4 attack, Q and E change your form.'):'Near misses and dashes through attacks or the boss hurt it. Bring it down or stay alive for 60 seconds.',king||!m.watch?7:.1);
  if(m.bond){for(const c of m.bond.log)x.cast(c);hooks.banner('Nothing may touch the core','It hangs between the two of you. If your partner falls, go and stand next to them.',7)}
  if(!m.bond&&!king&&(m.back||m.out||m.watch)){x.guest=!!m.watch;x.hooks={...nh,out:o=>N.out(o)};x.lose();x.dieT=9;x.hooks=nh;paid=x;watchBar()} // the page was reloaded in the middle of a round: watch the rest
  N.net.on.over=r=>{if(opts.mode!=='training')seasonRound((N.net.room||{}).code,m.no).then(r=>setTimeout(()=>Aw.quiet(Aw.arrive(r).news,UI.toast),1500));const fin=()=>{if(g!==x)return;Say.watch(false);Bar.draw(null);if(!x.out)x.out={tick:x.tick,win:false,run:x.result(false)};x.state='over';document.body.classList.remove('playing','fated','watching');$('#tip').hidden=true;$('#banner').classList.remove('on');const me=r.rows.find(q=>N.net.room?q.slot===N.net.room.you:true);if(r.won&&me){const u=x.out.run;u.won=me.won;if(me.won){u.score+=1500;if(!me.boss)u.bosses=1}me.score=u.score}const rec=payNet();phase='results';clearInput();setMix({duck:.55,low:false,rate:1,intensity:.3});sfx(me&&!m.bond&&(r.won?me.won:me.rank===1)?'win':'clear');O.results(r.rows,rec,N.net.room?N.net.room.you:-1,r.won);place();O.showAsk()};if(r.won&&x.settle){const left=(r.rows.find(q=>q.boss)||{}).hp;x.settle(r.won,left);hooks.banner(m.bond?bondEnd(r.won):verdict(r.won,r.rows),'',1.6);setTimeout(fin,1500)}else x.fate?over=fin:fin()};
}
function watchBar(){const o=N.follow(),e=$('#tip');if(!g.out||g.out.win||!o||phase!=='play'){e.hidden=true;Say.watch(false);return}e.hidden=false;document.body.classList.add('watching');e.innerHTML='<b></b><span></span><button>Next player</button> <button>Leave</button>';e.children[0].textContent=g.guest?'You play in the next round':'You are out';e.children[1].textContent=T('Watching {}').replace('{}',o.name);e.children[1].dataset.raw='';e.children[2].hidden=N.alive()<2;e.children[2].onclick=()=>{N.follow(1);watchBar()};e.children[3].onclick=quitNet;Say.watch(true)}
function quitNet(){Bar.draw(null);payNet();N.leave();phase='menu';go.home()}
Object.assign(N.net.on,{sure:O.sure,line(name,on){if(phase==='play')UI.toast(T(on?'{} is back':'{} lost the connection').replace('{}',name))},late(){if(g&&g.net&&!g.out){g.lose();UI.toast('You were away for too long.')}},go:goNet,dead(m){const L=N.net.live;if(!g||!g.net||phase!=='play'||m.slot===(N.net.room||{}).you)return;const p=L.others[m.slot];if(g.far||g.bond)return;if(p&&!m.win)hooks.banner(T('{} is out').replace('{}',p.name),'',1.4);if(g.out)watchBar()},lost(){if(g&&g.net&&!g.out)g.lose();UI.toast('You were away for too long.')},back(){if(phase==='play'||UI.screen()==='lobby')UI.toast('Reconnecting')}});
function pause(){if(phase==='play'&&opts.net){if(UI.screen()===null&&g&&g.state!=='over'){clearInput();O.menu(()=>{UI.hide();clearInput();place()},quitNet)}return}if(phase!=='play'||!g||g.state==='over')return;phase='pause';setMix({duck:.4});clearInput();UI.pause(g,go)}
const buzz=p=>{if(store.set.haptics&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}};
let bt;const hooks={sfx,cue,fate(k){document.body.classList.toggle('fated',!!k);$('#banner').classList.remove('on');setMix({duck:k==='death'?0:k?.12:1,low:false,rate:1});if(k)buzz(k==='death'?[80,120,160]:[20,40,20])},track:id=>setTrack(id),banner(a,b,t,k){const e=$('#banner');e.className=k||'';e.innerHTML='<b></b><span></span>';e.firstChild.textContent=a;e.lastChild.textContent=b||'';e.classList.add('on');clearTimeout(bt);bt=setTimeout(()=>e.classList.remove('on'),t*1000)},
 world(w){requestAnimationFrame(()=>g&&document.documentElement.style.setProperty('--ac',g.pal.accent));if(!g||phase==='play')setTrack(w.id)},upgrade(l,x){setMix({duck:.55});$('#banner').classList.remove('on');setTimeout(()=>{if(g!==x||phase!=='play')return;UI.upgrade(l,x,i=>{setMix({duck:1});clearInput();x.choose(i);place()})},x.wave?120:0)},
 hit(h){buzz(60);if(g&&g.killer)Feel.hit(g,h,tipFor(g.killer)[0])},dash(){buzz(8)},graze(n,echo,h){if(g)Feel.near(g,n,h);const b=$('#h-mult b');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump');if(n.endsWith('PERFECT'))buzz(12)},
 async over(run,x){
  document.body.classList.remove('fated');if(phase!=='play')return;if(opts.mode==='adventure'){const reach=Math.min(4,run.win?4:Math.floor((x.wave-1)/5));if(reach>store.world)store.world=reach}
  run.cause=x.killer||'';phase='results';document.body.classList.remove('playing');clearInput();setMix({duck:.55,low:false,rate:1,intensity:.3});const o=opts,tk=ticket,rec=record(run,o.mode,o.diff,o.day,!!o.duel),paced=o.duel||o.mode==='training'||Pace.end(run.score,rec.pb),path=x.path&&x.path.b.length?X.packPath(x.path):null;if(o.mode!=='training')X.count(run,o,run.win?'win':x.killer||'other');if(!o.duel)saveLocal(run,o.mode,o.diff,o.day);if(path)X.keepGhost(path,run.score,o.day);await adBreak('results');
  const fin=()=>{UI.results(run,rec,o,go,tk);place();if(o.duel){Promise.resolve(tk).then(t=>X.duelRun(run,o,t)).then(r=>{if(opts===o&&phase==='results')UI.duelNote(r,o,go)}).catch(e=>UI.duelNote({error:e.message},o,go));return}go.rank(run,o,tk)};
  const quick=again&&!o.duel;if(!quick&&!store.acct&&(rec.pb&&rec.old||store.stats.runs>=5)&&store.stats.runs>=(store.asked||0))UI.askName(fin,'',true);else fin();if(quick){go.restart();return}if(rec.pb&&rec.old)sfx('record');else if(rec.L1.level>rec.L0.level||rec.fresh.length)sfx('unlock');
 }};
// ---------- tutorial ----------
const touch=()=>document.documentElement.classList.contains('touch')||matchMedia('(pointer:coarse)').matches,kn=k=>store.set.keys[k].replace(/^Key/,'').replace('ShiftLeft','Shift');
function startTut(then){initAudio();opts={mode:'training',diff:'calm',drill:'echo'};UI.hide();phase='play';hudc={};clearInput();if(touch())document.documentElement.classList.add('touch');$('#hud').hidden=false;$('#boss').hidden=$('#event').hidden=true;document.body.classList.add('playing');setMix({duck:1,rate:1,low:false});place();
  g=new Game({odd,mode:'training',diff:DIFFS[0],drill:'echo',cos:cos(),settings:store.set,tutorial:'noecho',hooks});$('#banner').classList.remove('on');tut={i:-1,then,w:0};next()}
const TS=[
 {t:'Move to the rings',d:()=>touch()?(store.set.drag?'Drag anywhere. The dot copies your finger.':'Put a thumb anywhere and push. Hold it to keep moving.'):`${kn('up')} ${kn('left')} ${kn('down')} ${kn('right')} or the arrow keys`,start(){tut.dots=[[200,300],[600,300],[400,640]]},run(){const p=g.player;tut.dots=tut.dots.filter(d=>{if(Math.hypot(p.x-d[0],p.y-d[1])<34){sfx('graze',1);g.burst(d[0],d[1],'#ffe14d',12);return false}return true});return!tut.dots.length}},
 {t:'Almost touch the shots',d:()=>'Close passes are grazes. They pay points and raise your multiplier. Land three.',start(){tut.n=g.run.grazes},run(dt){tut.w-=dt;if(tut.w<=0){tut.w=1.5;const p=g.player,s=Math.random()<.5?1:-1;for(const o of[-1,1])g.add(new Bullet({x:s>0?0:S,y:p.y+o*30,vx:s*170,vy:0,r:9}))}return g.run.grazes-tut.n>=3}},
 {t:'Dash through the wall',d:()=>(touch()?'Tap Dash, or tap with a second finger, while moving into it.':`Press ${kn('dash')} while moving into it.`)+' You are untouchable mid-dash.',start(){tut.n=g.run.phase;tut.w=0;g.clearHazards(true)},run(dt){tut.w-=dt;if(tut.w<=0){tut.w=4.2;g.add(new Wall({side:g.player.x>400?0:1,warn:1.2,v:190,gaps:[]}))}return g.run.phase>tut.n}},
 {t:'This is your Echo',d:()=>'It walks the path you just took. Touching it hurts. Skim past it twice for a big bonus.',start(){tut.n=g.run.echo;g.clearHazards(true);g.tut=true;g.echoClock=9},run(){return g.run.echo-tut.n>=2}},
];
function next(){tut.i++;const s=TS[tut.i];if(!s){const th=tut.then;store.tut=true;save();$('#tip').hidden=true;tut=null;sfx('win');if(th){hooks.banner('You are ready','',1);const x=g;setTimeout(()=>{if(g===x&&phase==='play')th===true?fight():begin(th)},1100)}else go.home();return}
  tut.w=0;s.start();const e=$('#tip');e.hidden=false;e.innerHTML='<b></b><span></span><button>Skip tutorial</button>';e.children[0].textContent=s.t;e.children[1].textContent=s.d();e.children[2].onclick=()=>{tut.i=TS.length;next()}}
// ---------- HUD ----------
const FN=b=>g.me?T('You'):b.d.name;
const set=(k,v,f)=>{if(hudc[k]!==v){hudc[k]=v;f(v)}};
function paceBar(v){const e=$('#h-best'),up=v.d>=0;e.hidden=false;e.style.setProperty('--l',(up?50:50+v.p*50)+'%');e.style.setProperty('--w',Math.abs(v.p)*50+'%');e.style.setProperty('--c',up?'var(--sun)':'var(--echo)');e.lastElementChild.innerHTML='<em data-raw></em> <b data-raw></b>';const[a,b]=e.lastElementChild.children;a.textContent=up?'▲':'▼';b.textContent=T(up?'{} ahead':'{} behind').replace('{}',fmtNow(Math.abs(v.d)))}
function hud(){
  const nt=!!opts.net,tr=g.mode==='training';set('sc',tr&&!nt?T(tut?'Tutorial':'Practice'):fmtNow(g.score),v=>{const e=$('#h-score');e.textContent=v;e.parentNode.style.setProperty('--n',Math.max(5,v.length))});
  const ne=$('#h-net');if(ne.hidden!==!nt)ne.hidden=!nt;if(nt){const v=g.bond?null:N.rival();if(g.bond){const s=Math.max(0,Math.floor(g.tick/120)),w=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');set('nt','b'+N.net.ms+w,()=>ne.innerHTML=`<b>${N.net.ms} ms</b><span data-raw>${w}</span>`)}else set('nt',N.net.ms+'|'+(v?v.hp+'|'+Math.floor(v.score/50)*50:N.alive()+'/'+N.net.live.m),()=>{ne.innerHTML=`<b>${N.net.ms} ms</b><span>${v?`${T('Rival')} <em></em> ${fmtNow(v.score)}`:`${N.alive()} / ${N.net.live.m} ${T('alive')}`}</span>`;if(v&&!['rush','training'].includes(g.mode))ne.querySelector('em').textContent='♥'.repeat(Math.min(9,v.hp))});const b=$('.opick i');if(b&&g.state==='upgrade')b.style.width=Math.max(0,(g.pickBy-g.tick)/9.6)+'%'}
  Bar.draw(g);if(g.me)g.hits(N.crewOf());
  crew(nt&&!g.bond?N.crewOf():[],!['rush','training'].includes(g.mode));
  const du=opts.duel,pbk=bestKey(opts.mode,opts.diff,opts.day),pb=nt?0:du?du.target:store.best[pbk]||0;
  const pc=nt||du||tr?null:Pace.look(g.t,g.score);set('pc',!!pc,v=>{$('#h-best').classList.toggle('pc',v);hudc.pb=null});
  if(pc)set('pb',pc.d,()=>paceBar(pc));else set('pb',tr||!pb?-1:Math.min(100,Math.floor(g.score/pb*200)/2),v=>{const e=$('#h-best');e.hidden=v<(du?0:60);e.style.setProperty('--p',v+'%');e.lastElementChild.textContent=du?(v>=100?'Ahead':'Score to beat: '+fmt(pb)):v>=100?'New best':'Best '+fmt(pb)});
  if(pb&&!beat&&g.score>pb&&!tr){beat=true;du?hooks.banner('You are ahead','Now make it count',1.6):hooks.banner('New best','Everything from here is extra',1.6);sfx('record')}
  set('mu',g.mult.toFixed(1),v=>$('#h-mult b').textContent='x'+v);
  set('wv',g.hunt?'r'+Math.max(0,Math.ceil((END-Math.max(0,g.tick))/120)):tr&&!nt?'t':g.mode==='rush'||nt&&tr?'r'+Math.max(0,Math.ceil(60-g.waveT)):'w'+g.wave,v=>$('#h-wave').innerHTML=tr&&!nt?(opts.back?`<button class="hback">Back to ${go.backTo()}</button>`:''):g.mode==='rush'||g.hunt||tr?v.slice(1)+' s<small>remaining</small>':`${g.mode==='rival'?'':(g.mode==='bossrush'?'Boss':'Wave')+' '+g.wave}<small>${g.world.name}</small>`);
  set('hp',tr||g.me||g.mode==='rush'?'':g.hp+'/'+g.s.maxHp,v=>{const e=$('#h-hp');e.setAttribute('aria-label',v?v+' hearts':'');e.innerHTML=v?Array.from({length:g.s.maxHp},(_,i)=>`<i class="${i<g.hp?'':'off'}"></i>`).join(''):''});
  set('up',g.run.upgrades,()=>$('#h-ups').innerHTML=[...UPGRADES,...CURSES].filter(u=>g.up[u.id]).map(u=>`<span style="--t:${UI.TAGCOL[u.tag]}"><em>${u.name}</em>${g.up[u.id]>1?' '+g.up[u.id]:''}</span>`).join(''));
  set('pd',g.run.dashes>1||g.t>14,v=>$('#pad').classList.toggle('off',v));const d=g.dashes>0&&!g.has('nodash');set('da',d?100:Math.round(g.dashCd/g.s.dashCd*50)*2,v=>{$('#h-dash').style.setProperty('--c',v+'%');$('#h-dash').classList.toggle('on',d);const e=$('#b-dash');e.classList.toggle('on',d);e.style.setProperty('--c',v+'%')});set('dn',g.s.charges>1?g.dashes:0,v=>$('#b-dash span').textContent=v?'Dash '+v:'Dash');
  const b=g.boss;set('bo',b?(b.hunt?FN(b)+'  ':b.d.name)+(b.rival||b.hunt?'  '+fmtNow(Math.ceil(b.hp))+' / '+fmtNow(b.max):''):'',v=>{const e=$('#boss');e.hidden=!v;if(v)e.firstElementChild.textContent=v});if(b)set('bh',Math.max(0,Math.round(b.hp/b.max*200)/2),v=>$('#boss i').style.width=v+'%');
  const E=$('#event');const EV=g.net?g.ev.filter(e=>!e.over):g.ev;set('ek',g.inc?'inc':EV.map(e=>e.id).join(),v=>{E.hidden=!v||v==='inc';if(!E.hidden)E.innerHTML=EV.map(e=>`<div><b>${CH[e.id].name}</b> <span class="num"></span><i></i></div>`).join('')});
  if(EV.length&&!E.hidden)EV.forEach((e,i)=>{const d=E.children[i];if(!d)return;set('ev'+i,(e.need?`${e.have} of ${e.need}, `:'')+Math.max(0,Math.ceil(e.t))+' s',v=>d.children[1].textContent=v);d.children[2].style.width=Math.max(0,e.t/e.dur*100)+'%'});
  const j=input.joy,J=$('#joy');J.hidden=!j;if(j){const R=store.set.joy;set('jr',R,()=>{J.style.cssText=`left:0;top:0;width:${R*2}px;height:${R*2}px`});J.style.transform=`translate(${j.bx-R}px,${j.by-R}px)`;J.firstElementChild.style.transform=`translate(${j.x-j.bx}px,${j.y-j.by}px)`}
}
// ---------- loop ----------
function render(t){
  const s=dpr,v=view;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle=g.pal.bg;c.fillRect(0,0,cv.width,cv.height);
  const gr=c.createRadialGradient(cv.width/2,cv.height/2,0,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.7);gr.addColorStop(0,g.pal.bg2);gr.addColorStop(1,g.pal.bg);c.globalAlpha=.35;c.fillStyle=gr;c.fillRect(0,0,cv.width,cv.height);c.globalAlpha=1;
  const sh=(phase==='menu'?0:g.shk*store.set.shake*[0,.4,1][style.fx]),ox=(Math.random()-.5)*sh,oy=(Math.random()-.5)*sh;c.setTransform(v.k*s,0,0,v.k*s,(v.x+ox*v.k)*s,(v.y+oy*v.k)*s);
  const mt=t*[0,.4,1][style.fx],bp=g.react.beat*[0,.25,1][style.fx],sc=f=>style.fx>1?f():soft(c,style.fx?.65:.35,f),H=g.pal.hour;sc(()=>outer(c,g,mt,bp));if(H){c.save();c.setTransform(1,0,0,1,0,0);moon(c,g,cv.width,cv.height);c.restore()}c.save();c.beginPath();c.rect(0,0,S,S);c.clip();Feel.zoom(c,g);sc(()=>backdrop(c,g,mt,bp));if(H){moon(c,g,S,S);hourClock(c,g,mt)}
  if(tut&&tut.dots&&tut.i===0)for(const d of tut.dots){glow(c,d[0],d[1],60,'#ffe14d',.8);c.strokeStyle='#ffe14d';c.lineWidth=4;c.beginPath();c.arc(d[0],d[1],22+3*Math.sin(t*5),0,TAU);c.stroke()}
  g.draw(c);if(g.flash>0&&style.fx){c.fillStyle=rgba(g.pal.hz,(style.fx>1?.22:.07)*g.flash);c.fillRect(0,0,S,S)}c.restore();frame(c,g,mt,bp);if(g.fate)g.fate.over(c);
}
function loop(now){
  requestAnimationFrame(loop);const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;if(!g||document.hidden)return;
  if(phase==='play'){input.boss=!!g.me;input.frozen=g.stop>0;input.mirror=g.has('mirror');poll();g.focus=input.focus;g.play(dt,input,beatNow(),now,raw);if(g.net)N.frame(g);if(tut&&g.state==='play'){tut.hold=(tut.hold||0)-dt;if(TS[tut.i].run(dt))next()}if(phase==='play'){hud();if(!g.fate)setMix({odd,intensity:Math.min(1,.18+(g.mult-1)/7*.7+(g.boss?.3:0)+(g.ev.length?.15:0)+Math.min(.22,g.k*.04)),rate:g.has('overdrive')?1.12:g.mode==='rush'&&g.waveT>50?1.06:1,low:g.state==='dying'||g.lowT>0||g.slowT>.2||g.has('slowmo')||g.has('still')&&g.still2<.35})}}
  else{pollMenu();if(phase==='menu'&&UI.screen()==='home'||phase==='results'){g.sync(beatNow());if(phase==='menu')g.update(dt,botInput(g));else g.fx(dt)}}
  if(phase==='menu'?UI.screen()==='home':phase!=='pause'||frames%4===0)render(now/1000);UI.tickUI(now/1000);
  // drop resolution when a device cannot keep up
  if(frames%20===0){if(phase==='play'||phase==='menu')place()}
  // A look every second at what this device manages. The slower it is, the bigger the step, and never back up in the same visit: a picture that keeps changing size is worse.
  frames++;if((phase==='play'||phase==='menu')&&raw<.25){slow+=raw;ticks++}if(slow>=1){const f=ticks/slow;if(f<47&&q>.46){q=Math.max(.45,q*(f<30?.62:.8));style.low=true;size()}slow=ticks=0}
}
// ---------- the phone itself: its back gesture and its sleep ----------
// Going back steps back inside the game. During a run it pauses, so a swipe from the edge never throws anybody out. From the first page it leaves, as anywhere else.
let guard=false,lock=null,locking=false;
function hold(){const busy=phase!=='menu'||UI.screen()!=='home';if(busy&&!guard)try{history.pushState({echoskim:1},'');guard=true}catch(e){}
  const on=phase==='play'&&!document.hidden;if(on&&!lock&&!locking&&navigator.wakeLock){locking=true;navigator.wakeLock.request('screen').then(l=>{lock=l;l.addEventListener('release',()=>{lock=null})},()=>{lock={release(){}}}).finally(()=>{locking=false})}else if(!on&&lock){const l=lock;lock=null;try{l.release()}catch(e){}}}
addEventListener('click',hold); // with the tap itself: whoever opens a page and goes back at once must not leave the game
setInterval(hold,200); // by the clock: a slow phone draws few pictures, and the swipe back must not come first
addEventListener('popstate',()=>{guard=false;if(phase==='play'){if(!['upgrade','netmenu'].includes(UI.screen()))pause()}else if(phase==='results')go.home();else if(phase==='menu')UI.back(go)});
// ---------- wiring ----------
setPlaying(()=>phase==='play'&&!!g&&!['upgrade','ready','over'].includes(g.state)&&!(g.net&&UI.screen()));setPlayer(()=>g&&(g.me||g.player));Bar.setup(()=>phase==='play'?g:null);on('skill',Bar.skill);on('form',Bar.form);
on('pause',()=>{if(phase==='play'&&opts.net){if(UI.screen()==='netmenu'){UI.hide();clearInput();place()}else pause();return}if(phase==='play'&&g.state!=='upgrade')pause();else if(phase==='pause')UI.screen()==='pause'?go.resume():UI.pause(g,go);else UI.back(go)});
on('restart',()=>{if(phase==='play'&&!opts.net&&g.state==='dying'){again=true;return}if(phase==='results'&&UI.screen()==='results'||phase==='play'&&!opts.net&&!tut&&g.state!=='upgrade')go.restart()});
on('blur',()=>{if(phase==='play'&&!opts.net&&g.state==='play')pause()});
on('mute',()=>{const v=store.set;v.mute=!v.mute;save();setVolume({mute:v.mute});UI.toast(v.mute?'Sound off':'Sound on')});on('nav',(d,side)=>{if(!(side&&UI.nudge(d)))UI.moveFocus(d)});on('ok',()=>{if(UI.hushed())return;const a=document.activeElement;if(a&&a!==document.body&&a.click)a.click();else UI.moveFocus(1)});
on('key',(e,code)=>{if(phase!=='play'&&/^Arrow/.test(code)&&UI.arrow(code)){e.preventDefault();return}if(UI.screen()==='upgrade')UI.upgrade.key(code);if((code==='Enter'||code==='Space')&&(document.activeElement===document.body||!document.activeElement)){if(UI.screen()==='home')go.play();else if(UI.screen()==='results'&&code==='Enter'&&!UI.hushed())go.restart()}});
onOther.fn=()=>{const v=store.set;setVolume({music:v.music,sfx:v.sfx,ui:v.ui,mute:v.mute});layout();theme();if(phase==='menu'&&UI.screen()==='home')UI.home(go)};
matchMedia('(orientation:portrait)').addEventListener?.('change',()=>{clearInput();if(touch()&&phase==='play'&&!opts.net&&g.state==='play')pause()}); // the phone was turned
$('#b-pause').onclick=pause;$('#h-wave').onclick=e=>{if(e.target.closest('.hback'))go.played()};crewReady(()=>store.set.crew!==false);UI.setGo(go);addEventListener('pageshow',()=>suspendAudio(document.hidden));document.addEventListener('visibilitychange',()=>{suspendAudio(document.hidden);if(document.hidden&&!(opts&&opts.net))pause();last=performance.now()});
if(matchMedia('(pointer:coarse)').matches)document.documentElement.classList.add('touch');
theme();layout();size();go.home();if(signedIn())sync();else if(store.nick&&!store.acct){const again=n=>store.nick&&!store.acct&&setName(store.nick).catch(e=>{if(!e.status&&n<20)setTimeout(()=>again(n+1),6e3+n*4e3)});again(0)} // the nickname was chosen while the server was out of reach
document.fonts&&document.fonts.ready.then(()=>place());last=performance.now();requestAnimationFrame(loop);{const c=X.duelParam();if(c)UI.duelOpen(c,go);O.setup(UI,go,UI.kit);beHere();const oc=N.codeParam(),fn=N.friendParam();if(oc)O.resume(oc);else if(fn)O.friendOpen(fn);else O.resume();setTimeout(N.wakeHub,1500)}X.loadGhost();
keepCopy(()=>phase==='menu'&&UI.screen()==='home');const late=()=>sendWaiting().then(n=>{if(n&&phase==='menu')UI.toast('Your waiting scores are now in the ranking');if(n)Aw.load().then(l=>setTimeout(()=>Aw.quiet(l,UI.toast),3200)).catch(()=>{})}).catch(()=>{});setTimeout(late,2500);setTimeout(()=>Aw.load().then(l=>Aw.quiet(l,UI.toast)).catch(()=>{}),6000);const dress=()=>wearTitle().catch(()=>{});setTimeout(dress,4000);setInterval(()=>{if(phase==='menu'){dress();Aw.quiet(null,UI.toast)}},6e4);addEventListener('online',late);
try{if(sessionStorage.getItem('moved')==='0'){sessionStorage.removeItem('moved');UI.toast('Your progress could not be brought over. Open the old address again to retry.')}else if(sessionStorage.getItem('moved')){sessionStorage.removeItem('moved');UI.toast('Your progress came with you.')}}catch(e){}
if(location.hostname==='localhost'&&/[?&]test\b/.test(location.search))window.__t={crowd,get g(){return g},get phase(){return phase},get view(){return view},go,UI,store,begin,bot:()=>botInput(g),input,N,O};
