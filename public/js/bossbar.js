// The boss's attacks on the screen: the form, four buttons, and on each how long it still rests. Every input ends here: finger, mouse, keys and gamepad.
import {FORMS,SKILLS} from './hunt.js';
import {T} from './lang.js';
let box=null,name=null,btn=[],get=()=>null,was={};
const set=(k,v,f)=>{if(was[k]!==v){was[k]=v;f(v)}};
export function setup(game){
  get=game;box=document.querySelector('#skills');name=box.querySelector('.skf b');btn=[...box.querySelectorAll('[data-s]')];
  const tap=f=>e=>{e.preventDefault();const g=get();if(g&&g.me)f(g,e.currentTarget)};for(const b of btn)b.addEventListener('pointerdown',tap((g,b)=>g.press(+b.dataset.s)));for(const b of box.querySelectorAll('[data-f]'))b.addEventListener('pointerdown',tap((g,b)=>g.turn(+b.dataset.f)));
  // A screen reader or a switch presses without a pointer.
  box.addEventListener('click',e=>{if(e.detail)return;const g=get(),b=e.target.closest('button');if(g&&g.me&&b)b.dataset.s?g.press(+b.dataset.s):g.turn(+b.dataset.f)})}
export const skill=i=>{const g=get();if(g&&g.me)g.press(i)},form=d=>{const g=get();if(g&&g.me)g.turn(d)};
export function draw(g){
  const on=!!(g&&g.me);set('on',on,()=>{box.hidden=!on;document.body.classList.toggle('ruler',on)});if(!on){was={on};return}
  const f=g.form;set('f',f+T('Dash'),()=>{name.textContent=FORMS[f].name;btn.forEach((b,i)=>b.children[1].textContent=T(FORMS[f].skills[i][0]))});
  const free=Math.max(0,g.free-g.tick);btn.forEach((b,i)=>{const s=SKILLS[f*4+i],own=g.ready(s.k),left=Math.max(own,free),k=g.want===s.k?'next':left<=0&&g.tick>0?'on':'';
    set('c'+i,k,()=>b.className=k);set('t'+i,own>free?Math.ceil(own/120):0,v=>b.children[2].textContent=v||'');set('p'+i,Math.round(100-100*Math.min(1,left/((own>free?s.cool*(g.hunt.rest||1):Math.max(1,g.busy||4))*120))),v=>b.style.setProperty('--c',v+'%'))})}
