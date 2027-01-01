import {store} from './store.js';
import {S} from './hazards.js';
// One small object the game reads every frame, fed by keyboard, mouse, touch or gamepad.
// Held keys live in `held` with the time they went down, so the newest of two opposite keys wins
// and a key that is still down keeps working after a pause, an upgrade screen or a restart.
export const input={mx:0,my:0,focus:false,dash:false,target:null,onDash:null,mirror:false,joy:null,source:'keys'};
// fresh: pressed since the last picture. late: already let go, but no picture has seen them yet.
const held=new Map(),fresh=new Set(),late=new Set(),handlers={},now=()=>performance.now();
let view=null,tid=null,lx=0,ly=0,mouse=null,capture=null,dashAt=-1e9,rmb=false;
export const setView=v=>view=v,on=(n,f)=>handlers[n]=f,captureKey=f=>capture=f;
const alt={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',focus:'ShiftRight',dash:'KeyX'};
const BUFFER=170; // ms a dash press stays valid while the dash is still recharging
// The second set of keys gives way to anything the player has put on them.
const own=c=>Object.values(store.set.keys).includes(c),spare=a=>own(alt[a])?null:alt[a];
const down=a=>Math.max(held.get(store.set.keys[a])??-1,held.get(spare(a))??-1);
export let playing=()=>false;export const setPlaying=f=>playing=f;
export let player=()=>null;export const setPlayer=f=>player=f;
const press=()=>{input.dash=true;dashAt=now()};
// Some tablet keyboards report no physical code, so fall back to the character.
const codeOf=e=>{if(e.code&&e.code!=='Unidentified')return e.code;const k=e.key||'';if(/^[a-z]$/i.test(k))return'Key'+k.toUpperCase();if(/^\d$/.test(k))return'Digit'+k;return{' ':'Space',Shift:'ShiftLeft',Esc:'Escape'}[k]||k};
addEventListener('keydown',e=>{
  const code=codeOf(e);
  if(capture){e.preventDefault();const f=capture;capture=null;f(code);return}
  if(e.target.matches&&e.target.matches('input[type=text],textarea'))return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const k=store.set.keys,live=playing();if(live&&(/^Arrow|^Space$/.test(code)||Object.values(k).includes(code)))e.preventDefault();
  late.delete(code);if(!held.has(code)){held.set(code,now());if(live)fresh.add(code)} // auto-repeat also lands here, which restores a key lost to a focus change
  if(e.repeat)return;
  if(live&&input.boss){const n=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(n&&!own(code)){handlers.skill(n[1]-1);return}if((code==='KeyQ'||code==='KeyE')&&!own(code)){handlers.form(code==='KeyQ'?-1:1);return}}
  if(live){input.source='keys';if(tid===null)input.target=null;if(code===k.dash||code===spare('dash'))press()}
  if(code===k.pause||code==='KeyP'&&live&&!Object.values(k).includes(code))handlers.pause&&handlers.pause();if(code===k.restart)handlers.restart&&handlers.restart();if(code==='KeyM'&&!Object.values(k).includes(code))handlers.mute&&handlers.mute();handlers.key&&handlers.key(e,code);
});
const drop=()=>{held.clear();fresh.clear();late.clear()};
// A tap so short that it began and ended between two pictures still moves the dot for one.
addEventListener('keyup',e=>{const c=codeOf(e);if(fresh.has(c)&&playing())late.add(c);else held.delete(c);if(e.key==='Meta'||e.key==='Control'||e.key==='Alt')drop()});
const lost=()=>{drop();fingers.clear();release();rmb=false;handlers.blur&&handlers.blur()};addEventListener('blur',lost);addEventListener('pagehide',lost);document.addEventListener('visibilitychange',()=>{if(document.hidden)lost()});addEventListener('gamepaddisconnected',()=>{if(input.source==='pad'){prev=[];handlers.blur&&handlers.blur()}});
const SOFT=[.5,90];let begun=0; // soft start: from half speed to full in 90 ms, only from a standstill
const axis=(neg,pos)=>{const a=down(neg),b=down(pos);return a<0&&b<0?0:a>b?-1:1};
export function poll(){
  let mx=axis('left','right'),my=axis('up','down'),focus=down('focus')>=0||rmb&&store.set.mouse;
  if(!mx&&!my)begun=0;else if(store.set.soft){begun||=Math.max(1,now()-20,...['up','down','left','right'].map(down));const f=SOFT[0]+(1-SOFT[0])*(now()-begun)/SOFT[1];if(f<1){const l=Math.hypot(mx,my);mx*=f/l;my*=f/l}}
  const p=pad();if(p&&(p.x||p.y||p.focus)){if(!mx&&!my){mx=p.x;my=p.y}focus=focus||p.focus;if(p.x||p.y)input.source='pad'}
  if(mx||my||tid===null){input.mx=mx;input.my=my}if(mx||my){if(tid===null||!store.set.drag)input.target=null}input.focus=focus;
  if(tid!==null&&!store.set.drag&&input.joy&&!mx&&!my){const j=input.joy;input.mx=j.mx;input.my=j.my}
  if(store.set.mouse&&mouse&&playing()&&!mx&&!my&&tid===null&&input.source==='mouse')input.target=input.mirror?{x:S-mouse.x,y:S-mouse.y}:mouse;
  if(input.dash&&now()-dashAt>BUFFER)input.dash=false;
  fresh.clear();for(const c of late)held.delete(c);late.clear();
}
addEventListener('wheel',e=>{if(input.boss&&playing()&&Math.abs(e.deltaY)>3&&now()-wheelAt>160){wheelAt=now();handlers.form(e.deltaY>0?1:-1)}},{passive:true});let wheelAt=0;
const cv=document.getElementById('cv'),clampT=t=>({x:Math.min(S-14,Math.max(14,t.x)),y:Math.min(S-14,Math.max(14,t.y))});
input.onDash=p=>{if(input.target&&input.source!=='mouse')input.target={x:p.x,y:p.y}};
const isTouch=e=>e.pointerType!=='mouse';
function stick(x,y){ // floating joystick: the base follows once the thumb goes past the rim
  const j=input.joy,s=store.set,R=s.joy;let dx=x-j.bx,dy=y-j.by,d=Math.hypot(dx,dy);const dz=s.dead*R,full=Math.max(dz+6,R*.68/s.jsens),L=Math.min(R,full*1.12); // a short leash: turning back answers at once
  if(d>L){j.bx=x-dx/d*L;j.by=y-dy/d*L;dx=x-j.bx;dy=y-j.by;d=L}
  j.x=x;j.y=y;const m=d<=dz?0:Math.min(1,.2+.8*(d-dz)/(full-dz));j.mx=d?dx/d*m:0;j.my=d?dy/d*m:0;
}
const fingers=new Map(); // every finger on the arena, so another one can take over the steering
let downAt=0;
function steer(id,x,y){tid=id;lx=x;ly=y;const p=player();if(store.set.drag){if(p)input.target={x:p.x,y:p.y}}else{input.joy={bx:x,by:y,x,y,mx:0,my:0};input.target=null}}
function release(){tid=null;input.target=null;input.joy=null}
addEventListener('pointerdown',e=>{
  if(isTouch(e))document.documentElement.classList.add('touch');
  if(!playing())return;const btn=e.target.closest&&e.target.closest('button');if(btn&&btn.id!=='b-dash')return;
  if(!isTouch(e)){if(store.set.mouse){input.source='mouse';if(e.button===0)press();if(e.button===2)rmb=true}return}
  e.preventDefault();input.source='touch';if(btn){press();return}
  // One thumb landing as two touches is not a dash.
  const twin=tid!==null&&(now()-downAt<70||Math.hypot(e.clientX-lx,e.clientY-ly)<34);fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(tid===null){downAt=now();steer(e.pointerId,e.clientX,e.clientY)}else if(!twin)press();
},{passive:false});
addEventListener('pointermove',e=>{
  if(!view)return;if(!isTouch(e)){mouse=clampT({x:(e.clientX-view.x)/view.k,y:(e.clientY-view.y)/view.k});if(e.movementX||e.movementY)input.source='mouse';return}
  // A thumb that stayed down through an upgrade or a pause keeps steering.
  if(tid===null&&playing()&&!(e.target.closest&&e.target.closest('button'))){fingers.set(e.pointerId,[e.clientX,e.clientY]);steer(e.pointerId,e.clientX,e.clientY)}
  if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);if(e.pointerId!==tid||!playing())return;if(!store.set.drag){if(input.joy)stick(e.clientX,e.clientY);return}
  const s=store.set.sens/view.k*(input.mirror?-1:1),p=player();if(!input.target&&p)input.target={x:p.x,y:p.y};if(input.target)input.target=clampT({x:input.target.x+(e.clientX-lx)*s,y:input.target.y+(e.clientY-ly)*s});lx=e.clientX;ly=e.clientY;
});
const up=e=>{fingers.delete(e.pointerId);if(e.pointerId===tid){release();const n=fingers.entries().next().value;if(n&&playing())steer(n[0],...n[1])}if(e.button===2)rmb=false};addEventListener('pointerup',up);addEventListener('pointercancel',up);
// ---------- gamepad ----------
let prev=[];function pad(){
  if(!navigator.getGamepads)return null;let g=null;for(const q of navigator.getGamepads())if(q&&q.connected&&q.axes.length>1&&(!g||q.mapping==='standard'&&g.mapping!=='standard'||q.mapping===g.mapping&&q.timestamp>g.timestamp))g=q;if(!g)return null;
  const b=i=>!!(g.buttons[i]&&g.buttons[i].pressed),hit=i=>b(i)&&!prev[i];let x=g.axes[0],y=g.axes[1],d=Math.hypot(x,y);const dz=.16;if(d<dz)x=y=0;else{const m=Math.min(1,.12+.88*(d-dz)/(.88-dz));x=x/d*m;y=y/d*m}
  if(b(14))x=-1;if(b(15))x=1;if(b(12))y=-1;if(b(13))y=1;
  if(playing()&&input.boss){for(let i=0;i<4;i++)if(hit(i))handlers.skill(i);if(hit(4))handlers.form(-1);if(hit(5))handlers.form(1);if(hit(7)||hit(6))press()}else if(playing()){if(hit(0)||hit(5)||hit(7))press()}else{const v=hit(12)||y<-.6&&!(prev.y<-.6)?-1:hit(13)||y>.6&&!(prev.y>.6)?1:0,h=hit(14)||x<-.6&&!(prev.x<-.6)?-1:hit(15)||x>.6&&!(prev.x>.6)?1:0;if(v||h)handlers.nav&&handlers.nav(v||h,!v);if(hit(0))handlers.ok&&handlers.ok();if(hit(1))handlers.pause&&handlers.pause()}
  if(hit(9))handlers.pause&&handlers.pause();prev=g.buttons.map(q=>q.pressed);prev.x=x;prev.y=y;return{x,y,focus:!input.boss&&(b(4)||b(6))};
}
export const pollMenu=()=>{pad()};
export const clearInput=()=>{fingers.clear();release();input.dash=false;rmb=false;for(const c of late)held.delete(c);late.clear();fresh.clear()}; // keys that are physically down stay down
// ---------- keep the page itself still while playing ----------
// Between two waves, in the pause and in the countdown too: only a card that is longer than the screen scrolls, inside itself.
const nailed=t=>{if(playing())return true;if(!document.body.classList.contains('playing'))return false;const b=t.closest&&t.closest('.over,.sheet');return!b||b.scrollHeight<=b.clientHeight+1};
addEventListener('touchmove',e=>{if(e.cancelable&&nailed(e.target))e.preventDefault()},{passive:false});for(const n of['gesturestart','gesturechange','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
addEventListener('contextmenu',e=>{if(playing()||e.target===cv)e.preventDefault()});document.addEventListener('selectstart',e=>{if(!(e.target.closest&&e.target.closest('input,textarea,.sel')))e.preventDefault()});
