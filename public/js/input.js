import {store} from './store.js';
import {S} from './hazards.js';
// One small object the game reads every frame, fed by keyboard, mouse, touch or gamepad.
// Held keys live in `held` with the time they went down, so the newest of two opposite keys wins
// and a key that is still down keeps working after a pause, an upgrade screen or a restart.
export const input={mx:0,my:0,focus:false,dash:false,target:null,onDash:null,mirror:false,joy:null,source:'keys',frozen:false}; // frozen: the game holds its breath for a moment after a hit
// fresh: pressed since the last picture. late: already let go, but no picture has seen them yet.
const held=new Map(),fresh=new Set(),late=new Set(),handlers={},now=()=>performance.now();
let view=null,tid=null,lx=0,ly=0,mouse=null,capture=null,dashAt=-1e9,seen=true,polled=0,rmb=false,lastT=0,pressed=-1e9;
const stamp=()=>lastT=Math.max(now(),lastT+.001); // never twice the same, so the newest key is always known
export const sincePress=()=>now()-pressed; // how long ago the player last tapped or pressed a button in a run
export const setView=v=>view=v,on=(n,f)=>handlers[n]=f,captureKey=f=>capture=f;
const alt={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',focus:'ShiftRight',dash:'KeyX'};
const BUFFER=170; // ms a dash press stays valid while the dash is still recharging
// The second set of keys gives way to anything the player has put on them.
const own=c=>Object.values(store.set.keys).includes(c),spare=a=>own(alt[a])?null:alt[a];
const MOVES=['up','down','left','right','focus','dash'],gameKey=c=>MOVES.some(a=>c===store.set.keys[a]||c===spare(a));
// Keys that would scroll, leave the page or open a search of the browser in the middle of a run.
const STRAY=/^(Arrow\w+|Space|Tab|Enter|Backspace|Slash|Quote|PageUp|PageDown|Home|End)$/,tipOpen=()=>{const t=document.getElementById('tip');return!!t&&!t.hidden};
const down=a=>Math.max(held.get(store.set.keys[a])??-1,held.get(spare(a))??-1);
export let playing=()=>false;export const setPlaying=f=>playing=f;
export let player=()=>null;export const setPlayer=f=>player=f;
const press=()=>{input.dash=true;seen=false;dashAt=pressed=now()};
// Some tablet keyboards report no physical code, so fall back to the character.
const codeOf=e=>{if(e.code&&e.code!=='Unidentified')return e.code;const k=e.key||'';if(/^[a-z]$/i.test(k))return'Key'+k.toUpperCase();if(/^\d$/.test(k))return'Digit'+k;return{' ':'Space',Shift:'ShiftLeft',Esc:'Escape'}[k]||k};
addEventListener('keydown',e=>{
  const code=codeOf(e);
  if(capture){e.preventDefault();const f=capture;capture=null;f(code);return}
  if(e.target.matches&&e.target.matches('input[type=text],textarea'))return;
  const k=store.set.keys,live=playing();if(live&&e.key==='Alt')e.preventDefault(); // alone it opens the menu of some browsers, and that takes the next keys
  if(e.metaKey||(e.ctrlKey||e.altKey)&&!(live&&gameKey(code)))return; // a little finger on Ctrl must not stop the steering
  if(live&&(Object.values(k).includes(code)||STRAY.test(code)&&!(/^(Tab|Enter)$/.test(code)&&tipOpen())))e.preventDefault();
  if(late.delete(code))held.delete(code);if(!held.has(code)){held.set(code,stamp());if(live)fresh.add(code)} // auto-repeat also lands here, which restores a key lost to a focus change
  if(e.repeat)return;
  if(live&&input.boss){const n=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(n&&!own(code)){handlers.skill(n[1]-1);return}if((code==='KeyQ'||code==='KeyE')&&!own(code)){handlers.form(code==='KeyQ'?-1:1);return}}
  if(live){input.source='keys';trip=0;if(tid===null)input.target=null;if(code===k.dash||code===spare('dash'))press()}
  if(code===k.pause||code==='Escape'&&!own(code)||code==='KeyP'&&live&&!Object.values(k).includes(code))handlers.pause&&handlers.pause();if(code===k.restart)handlers.restart&&handlers.restart();if(code==='KeyM'&&!Object.values(k).includes(code))handlers.mute&&handlers.mute();handlers.key&&handlers.key(e,code);
});
const drop=()=>{held.clear();fresh.clear();late.clear()};
// A tap so short that it began and ended between two pictures still moves the dot for one.
addEventListener('keyup',e=>{const c=codeOf(e);if(fresh.has(c)&&playing())late.add(c);else held.delete(c);if(e.key==='Alt'&&playing())e.preventDefault();
  if(e.key==='Meta')drop(); // a Mac keeps quiet about keys let go while Cmd is down
  if(e.key==='Shift'&&!e.shiftKey){held.delete('ShiftLeft');held.delete('ShiftRight')}}); // Windows reports only one of two Shift keys
const lost=()=>{drop();fingers.clear();release();rmb=false;btns=0;handlers.blur&&handlers.blur()};addEventListener('blur',lost);addEventListener('pagehide',lost);document.addEventListener('visibilitychange',()=>{if(document.hidden)lost()});addEventListener('gamepaddisconnected',e=>{const i=e.gamepad?e.gamepad.index:padId;pads.delete(i);if(input.source==='pad'&&i===padId)handlers.blur&&handlers.blur()});
const SOFT=[.5,90];let begun=0; // soft start: from half speed to full in 90 ms, only from a standstill
const axis=(neg,pos)=>{const a=down(neg),b=down(pos);return a<0&&b<0?0:a>b?-1:1};
export function poll(){
  const t=now();if(input.frozen)dashAt=Math.min(t,dashAt+t-polled);polled=t; // a moment that stands still does not use up the press
  let mx=axis('left','right'),my=axis('up','down'),focus=down('focus')>=0||rmb&&store.set.mouse;
  if(!mx&&!my)begun=0;else if(store.set.soft){begun||=Math.max(1,now()-20,...['up','down','left','right'].map(down));const f=SOFT[0]+(1-SOFT[0])*(now()-begun)/SOFT[1];if(f<1){const l=Math.hypot(mx,my);mx*=f/l;my*=f/l}}
  const p=pad();if(p&&(tid!==null||input.source==='mouse'&&store.set.mouse)&&Math.hypot(p.x,p.y)<.4)p.x=p.y=0; // a worn stick does not fight a thumb or a mouse
  if(p&&(p.x||p.y||p.focus)){if(!mx&&!my){mx=p.x;my=p.y}focus=focus||p.focus;if(p.x||p.y)input.source='pad'}
  if(mx||my||tid===null){input.mx=mx;input.my=my}if(mx||my){if(tid===null||!store.set.drag)input.target=null}input.focus=focus;
  if(tid!==null&&!store.set.drag&&input.joy&&!mx&&!my){const j=input.joy;input.mx=j.mx;input.my=j.my}
  if(store.set.mouse&&mouse&&playing()&&!mx&&!my&&tid===null&&input.source==='mouse')input.target=input.mirror?{x:S-mouse.x,y:S-mouse.y}:mouse;
  if(input.dash&&seen&&t-dashAt>BUFFER)input.dash=false;seen=true; // however slow the device, one picture sees every press
  if(input.frozen)return;fresh.clear();for(const c of late)held.delete(c);late.clear();
}
addEventListener('wheel',e=>{if(input.boss&&playing()&&Math.abs(e.deltaY)>3&&now()-wheelAt>160){wheelAt=now();handlers.form(e.deltaY>0?1:-1)}},{passive:true});let wheelAt=0;
const cv=document.getElementById('cv'),clampT=t=>({x:Math.min(S-14,Math.max(14,t.x)),y:Math.min(S-14,Math.max(14,t.y))});
input.onDash=p=>{if(input.target&&input.source!=='mouse')input.target={x:p.x,y:p.y}};
const isTouch=e=>e.pointerType!=='mouse';
// From the edge of the dead zone the strength grows from nothing, quickly at first, to full.
const grow=(d,dz,full)=>{const q=Math.min(1,Math.max(0,(d-dz)/(full-dz)));return 1-Math.pow(1-q,1.6)};
function stick(x,y){ // floating joystick: the base follows once the thumb goes past the rim
  const j=input.joy,s=store.set,R=s.joy;let dx=x-j.bx,dy=y-j.by,d=Math.hypot(dx,dy);const dz=s.dead*R,full=Math.max(dz+6,R*.68/s.jsens),L=Math.min(R,full*1.12); // a short leash: turning back answers at once
  if(d>L){j.bx=x-dx/d*L;j.by=y-dy/d*L;dx=x-j.bx;dy=y-j.by;d=L}
  j.x=x;j.y=y;const m=grow(d,dz,full);if(m)moved=true;j.mx=d?dx/d*m:0;j.my=d?dy/d*m:0;
}
const fingers=new Map(); // every finger on the arena: where it is and where it came down
let downAt=0,moved=false,kind='',btns=0,trip=0,tripAt=0;
const dashSide=x=>x>innerWidth/2!==store.set.lefty,onButton=e=>e.target.closest&&e.target.closest('button');
function steer(id,x,y,type){tid=id;lx=x;ly=y;moved=false;downAt=now();kind=type;const p=player();if(store.set.drag){if(p)input.target={x:p.x,y:p.y}}else{input.joy={bx:x,by:y,x,y,mx:0,my:0};input.target=null}}
function release(){tid=null;input.target=null;input.joy=null}
// A second mouse button that goes down while the first is held arrives as a movement. True when the left one has just gone down.
const buttons=e=>{const was=btns,d=e.type==='pointerdown';btns=e.buttons;rmb=!!(btns&2)||d&&e.button===2;return d&&e.button===0||!!(btns&1)&&!(was&1)};
const click=()=>{input.source='mouse';press()};
addEventListener('pointerdown',e=>{
  if(isTouch(e))document.documentElement.classList.add('touch');const left=!isTouch(e)&&buttons(e);
  if(!playing())return;const btn=onButton(e);if(btn&&btn.id!=='b-dash')return;
  if(!isTouch(e)){if(store.set.mouse){input.source='mouse';if(left)press()}return}
  e.preventDefault();pressed=now();if(tid!==null&&kind==='pen'&&e.pointerType==='touch')return; // the hand that holds the pen
  if(e.isPrimary&&tid!==null&&kind===e.pointerType){fingers.clear();release()} // the only finger on the glass: the end of the last one never arrived
  input.source='touch';if(btn){press();return}
  const x=e.clientX,y=e.clientY,f=fingers.get(tid);fingers.set(e.pointerId,[x,y,x,y]);if(tid===null||!f){steer(e.pointerId,x,y,e.pointerType);return}
  // One thumb landing as two touches, or the side of a hand, is not a dash.
  const near=Math.hypot(x-f[0],y-f[1]);if(near<34||near<110&&now()-downAt<70||Math.max(e.width||0,e.height||0)>100)return;
  // Both thumbs at once, and the one for the dash came first: the other one steers.
  if(!moved&&dashSide(f[0])&&!dashSide(x)){const old=now()-downAt>BUFFER;steer(e.pointerId,x,y,e.pointerType);if(old)return}
  press();
},{passive:false});
addEventListener('pointermove',e=>{
  if(!isTouch(e)){const left=buttons(e);if(!view)return;mouse=clampT({x:(e.clientX-view.x)/view.k,y:(e.clientY-view.y)/view.k});
    // Playing with keys or a gamepad, a nudge of the table must not hand the dot to the cursor.
    const t=now();if(t-tripAt>250)trip=0;tripAt=t;trip+=Math.hypot(e.movementX||0,e.movementY||0);if(trip>24)input.source='mouse';if(left&&store.set.mouse&&playing()&&!onButton(e))click();return}
  if(!view||e.pointerType==='pen'&&!e.buttons)return; // a pen in the air is not a touch
  const x=e.clientX,y=e.clientY,f=fingers.get(e.pointerId);if(f){f[0]=x;f[1]=y}
  // A thumb that stayed down through an upgrade or a pause keeps steering. A finger that came down for a dash takes over only once it really moves.
  if(tid===null&&playing()&&!onButton(e)&&(!f||Math.hypot(x-f[2],y-f[3])>12)){fingers.set(e.pointerId,f||[x,y,x,y]);steer(e.pointerId,...f?[f[2],f[3]]:[x,y],e.pointerType)}
  if(e.pointerId!==tid||!playing())return;if(!store.set.drag){if(input.joy)stick(x,y);return}
  const s=store.set.sens/view.k*(input.mirror?-1:1),p=player();if(!input.target&&p)input.target={x:p.x,y:p.y};if(input.target)input.target=clampT({x:input.target.x+(x-lx)*s,y:input.target.y+(y-ly)*s});lx=x;ly=y;if(f&&Math.hypot(x-f[2],y-f[3])>8)moved=true;
});
const up=e=>{if(!isTouch(e)){buttons(e);return}const f=fingers.get(e.pointerId);fingers.delete(e.pointerId);if(e.pointerId!==tid)return;release();for(const q of fingers.values()){q[2]=q[0];q[3]=q[1]}
  if(store.set.tap&&f&&e.type==='pointerup'&&playing()&&!fingers.size&&!moved&&now()-downAt<200&&Math.hypot(f[0]-f[2],f[1]-f[3])<12)press()};addEventListener('pointerup',up);addEventListener('pointercancel',up); // tap: playing with one thumb
for(const n of['touchend','touchcancel'])addEventListener(n,e=>{if(tid!==null&&kind==='touch'&&e.touches&&!e.touches.length){fingers.clear();release()}},{passive:true}); // no finger left on the glass
// ---------- gamepad ----------
// Every pad is read in every picture, one of them plays. Another one takes over when somebody really uses it, so a pad on the shelf with a worn stick does not get in the way.
let pads=new Map(),padId=null,rep=null;
const HAT=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
function read(g,was){
  const b=g.buttons.map((q,i)=>(i===6||i===7)&&typeof q.value==='number'&&g.mapping==='standard'?q.value>(was.b[i]?.2:.35):!!q.pressed);
  // Without the usual layout the cross is often one axis that tells eight directions.
  let dx=(b[15]?1:0)-(b[14]?1:0),dy=(b[13]?1:0)-(b[12]?1:0);if(g.mapping!=='standard'&&g.axes.length>9&&!dx&&!dy){const q=(g.axes[9]+1)*3.5,i=Math.round(q);if(HAT[i]&&Math.abs(q-i)<.15)[dx,dy]=HAT[i]}
  const x=g.axes[0]||0,y=g.axes[1]||0,d=Math.hypot(x,y),dir=(v,w)=>Math.abs(v)>(w===Math.sign(v)?.4:.6)?Math.sign(v):0;
  return{b,was,dx,dy,x,y,d,nx:dx||dir(x,was.nx),ny:dy||dir(y,was.ny),std:g.mapping==='standard',used:d>.6||!!dx||!!dy||b.some((v,i)=>v&&!was.b[i]),idle:d<.35&&!dx&&!dy&&!b.some(Boolean)}}
function pad(){
  if(!navigator.getGamepads)return null;const all=new Map(),l=navigator.getGamepads();for(let i=0;i<l.length;i++){const q=l[i];if(q&&q.connected&&q.axes.length>1)all.set(i,read(q,pads.get(i)||{b:[],nx:0,ny:0}))}pads=all;
  let g=all.get(padId);for(const[i,q]of all)if(q!==g&&(!g||g.idle&&q.used||!g.used&&q.std&&!g.std)){g=q;padId=i}if(!g){rep=null;return null}
  const b=i=>!!g.b[i],hit=i=>b(i)&&!g.was.b[i];let x=0,y=0;if(g.dx||g.dy){x=g.dx;y=g.dy}else{const m=grow(g.d,store.set.pdead,.88);if(m){x=g.x/g.d*m;y=g.y/g.d*m}}
  if(playing()){rep=null;if(input.boss){for(let i=0;i<4;i++)if(hit(i))handlers.skill(i);if(hit(4))handlers.form(-1);if(hit(5))handlers.form(1);if(hit(7)||hit(6))press()}else if(hit(0)||hit(5)||hit(7))press()}
  else{const t=now(),v=g.ny&&g.ny!==g.was.ny?g.ny:0,h=g.nx&&g.nx!==g.was.nx?g.nx:0,go=(v,h)=>handlers.nav&&handlers.nav(v||h,!v);
    if(v||h){rep={v,h:v?0:h,at:t+420};go(v,h)}else if(rep&&(rep.v?g.ny===rep.v:g.nx===rep.h)){if(t>=rep.at){rep.at=t+110;go(rep.v,rep.h)}}else rep=null; // a direction that is held walks on
    if(hit(0))handlers.ok&&handlers.ok();if(hit(1))handlers.pause&&handlers.pause()}
  if(hit(9))handlers.pause&&handlers.pause();return{x,y,focus:!input.boss&&(b(4)||b(6))};
}
export const pollMenu=()=>{pad()};
export const clearInput=()=>{fingers.clear();release();input.dash=false;rmb=false;for(const c of late)held.delete(c);late.clear();fresh.clear()}; // keys that are physically down stay down
// ---------- keep the page itself still while playing ----------
// Between two waves, in the pause and in the countdown too: only a card that is longer than the screen scrolls, inside itself.
const nailed=t=>{if(playing())return true;if(!document.body.classList.contains('playing'))return false;const b=t.closest&&t.closest('.over,.sheet');return!b||b.scrollHeight<=b.clientHeight+1};
addEventListener('touchmove',e=>{if(e.cancelable&&nailed(e.target))e.preventDefault()},{passive:false});for(const n of['gesturestart','gesturechange','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
addEventListener('wheel',e=>{if(e.ctrlKey&&playing())e.preventDefault()},{passive:false}); // zooming the page is for the menus
addEventListener('contextmenu',e=>{if(playing()||e.target===cv)e.preventDefault()});document.addEventListener('selectstart',e=>{if(!(e.target.closest&&e.target.closest('input,textarea,.sel')))e.preventDefault()});
