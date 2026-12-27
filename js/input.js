import {store} from './store.js';
import {S} from './hazards.js';
// One small object the game reads each frame, fed by keyboard, mouse or touch.
export const input={mx:0,my:0,focus:false,dash:false,target:null,onDash:null};
const down=new Set(),handlers={};let view=null,tid=null,lx=0,ly=0,mouse=null,capture=null;
export const setView=v=>view=v;export const on=(n,f)=>handlers[n]=f;export const captureKey=f=>capture=f;
const alt={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',focus:'ShiftRight',dash:'KeyX'};
const is=a=>down.has(store.set.keys[a])||down.has(alt[a]);
export let playing=()=>false;export const setPlaying=f=>playing=f;
export let player=()=>null;export const setPlayer=f=>player=f;
addEventListener('keydown',e=>{
  if(capture){e.preventDefault();const f=capture;capture=null;f(e.code);return}
  if(/INPUT|TEXTAREA/.test(e.target.tagName)&&e.target.type==='text')return;
  const k=store.set.keys;if(playing()&&(/^Arrow|^Space$/.test(e.code)||Object.values(k).includes(e.code)))e.preventDefault();if(e.repeat)return;
  down.add(e.code);if(playing()){if(e.code===k.dash||e.code===alt.dash)input.dash=true;input.target=null}
  if(e.code===k.pause||e.code==='KeyP'&&playing())handlers.pause&&handlers.pause();if(e.code===k.restart)handlers.restart&&handlers.restart();handlers.key&&handlers.key(e);
});
addEventListener('keyup',e=>down.delete(e.code));addEventListener('blur',()=>{down.clear();tid=null;handlers.blur&&handlers.blur()});
export function poll(){input.mx=(is('right')?1:0)-(is('left')?1:0);input.my=(is('down')?1:0)-(is('up')?1:0);input.focus=is('focus');
  if(store.set.mouse&&mouse&&playing()&&!input.mx&&!input.my&&tid===null)input.target=mouse}
const cv=document.getElementById('cv'),clampT=t=>({x:Math.min(S-12,Math.max(12,t.x)),y:Math.min(S-12,Math.max(12,t.y))});
input.onDash=p=>{if(input.target&&!store.set.mouse)input.target={x:p.x,y:p.y}};
const isTouch=e=>e.pointerType!=='mouse';
addEventListener('pointerdown',e=>{
  if(isTouch(e))document.documentElement.classList.add('touch');
  if(!playing())return;const btn=e.target.closest&&e.target.closest('button');if(btn&&btn.id!=='b-dash')return;
  if(!isTouch(e)){if(store.set.mouse&&e.button===0)input.dash=true;return}
  e.preventDefault();if(e.target.closest('#b-dash')){input.dash=true;return}
  if(tid===null){tid=e.pointerId;lx=e.clientX;ly=e.clientY;const p=player();if(p)input.target={x:p.x,y:p.y}}else input.dash=true;
},{passive:false});
addEventListener('pointermove',e=>{
  if(!view)return;if(!isTouch(e)){mouse=clampT({x:(e.clientX-view.x)/view.k,y:(e.clientY-view.y)/view.k});return}
  if(e.pointerId!==tid||!playing())return;const s=store.set.sens/view.k,p=player();if(!input.target&&p)input.target={x:p.x,y:p.y};
  if(input.target)input.target=clampT({x:input.target.x+(e.clientX-lx)*s,y:input.target.y+(e.clientY-ly)*s});lx=e.clientX;ly=e.clientY;
});
const up=e=>{if(e.pointerId===tid){tid=null;input.target=null}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
export const clearInput=()=>{down.clear();tid=null;input.target=null;input.dash=false};
addEventListener('contextmenu',e=>{if(playing())e.preventDefault()});
