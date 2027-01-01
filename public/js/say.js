// Short messages in online rooms. Only numbers travel, and only people who are not playing see the button or a message.
import {store} from './store.js';
import {T} from './lang.js';
import {net,pals,send,nameOf} from './net.js';
import {sfx} from './audio.js';
export const SAYS=['Hello',"I'm ready",'Good luck','One minute','So close','That was good','Congrats','One more',...[0x1F44B,0x1F44D,0x1F44F,0x1F389,0x1F525,0x1F604,0x1F62E,0x1F49B].map(c=>String.fromCodePoint(c))];
const STAY=4e3,GAP=2100,SPAN=20500,MOST=5,$=s=>document.querySelector(s),on=()=>store.set.say!==false;
let list=[],sent=[],panel=null,tick=0;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
// What a page puts beside its own button, and where the messages appear.
export const button=()=>on()?'<button type="button" class="btn sayb" data-say="open" aria-label="Messages" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg></button>':'';
export const strip=()=>on()?'<div class="says" data-raw role="log"></div>':'';
const wait=()=>{const n=Date.now();sent=sent.filter(t=>n-t<SPAN);return sent.length>=MOST?sent[0]+SPAN-n:sent.length?Math.max(0,sent[sent.length-1]+GAP-n):0};
export function paint(){
  const n=Date.now(),l=list=list.filter(m=>n-m.at<STAY),w=$('#wsay'),side=w&&seat(w);
  for(const e of document.querySelectorAll('.says')){const k=w&&w.contains(e)&&side||e.clientWidth<340?1:e.clientWidth<640?2:3,q=l.slice(-k),id=q.map(m=>m.id).join();if(e.dataset.id===id)continue;e.dataset.id=id;
    e.replaceChildren(...q.map(m=>{const s=el('span');s.style.setProperty('--c',m.col);s.append(el('b','',m.name),el(m.n>7?'em':'i','',T(SAYS[m.n])));return s}));const h=e.parentElement;h&&h.classList.toggle('told',!!q.length)}
  const b=opener();if(panel&&!b)close();if(b){b.setAttribute('aria-expanded',!!panel);b.classList.toggle('late',wait()>0)}if(panel&&b)fit(b);
  clearTimeout(tick);if(l.length||panel||sent.length&&wait()>0)tick=setTimeout(paint,panel?150:250)}
const opener=()=>[...document.querySelectorAll('.sayb')].filter(b=>b.getClientRects().length).pop();
// Under the arena on a phone held upright, in the free column beside it otherwise.
function seat(w){const r=$('#slot-play').getBoundingClientRect(),side=innerWidth-r.right>90||innerHeight-r.bottom<120,s=w.querySelector('.says').style;w.classList.toggle('side',side);s.left=side?r.right+8+'px':'8px';s.top=side?'':r.bottom+14+'px';return side}
// The list stands over the button and never on it. Where there is little height it goes beside it, along the bottom.
function fit(b){const r=b.getBoundingClientRect(),s=panel.style,low=innerHeight<480&&!!b.closest('#wsay'),W=low?r.left-16:Math.min(430,innerWidth-16),x=low?r.left-8-W:b.closest('#wsay')?r.right-W:r.left;
  panel.classList.toggle('wide',W>=420&&low||innerHeight<400);s.width=W+'px';s.left=Math.max(8,Math.min(innerWidth-8-W,x))+'px';s.bottom=(low?8:innerHeight-r.top+8)+'px';s.maxHeight=(low?innerHeight-16:r.top-16)+'px'}
function open(){const b=opener();if(!b||!net.room)return;panel=el('div');panel.id='sayp';panel.dataset.raw='';panel.setAttribute('role','group');panel.setAttribute('aria-label',T('Messages'));
  SAYS.forEach((t,i)=>{const e=el('button',i>7?'em':'',T(t));e.type='button';e.dataset.say=i;panel.append(e)});
  for(const k of['pointerdown','pointermove'])panel.addEventListener(k,e=>e.stopPropagation()); // no touch on it steers or dashes
  document.body.append(panel);fit(b);paint()}
export function close(){if(panel){panel.remove();panel=null}const b=opener();b&&b.setAttribute('aria-expanded',false)}
// A message from the room. Somebody you blocked while you were both here is left out as well.
export function hear(m){const p=net.room&&net.room.pl.find(q=>q.slot===m.slot);if(!p||!on()||!Number.isInteger(m.n)||!SAYS[m.n]||document.body.classList.contains('playing')&&!document.body.classList.contains('watching'))return;
  if(pals.list&&!p.guest&&pals.list.blocked.some(f=>f.name===p.name.replace(/ \(\d\)$/,'')))return;
  list=[...list.filter(x=>x.slot!==m.slot),{slot:m.slot,n:m.n,name:nameOf(p),col:/^#[0-9a-f]{6}$/i.test(p.look.color)?p.look.color:'#ffe14d',at:Date.now(),id:Math.random()}].slice(-3);paint()}
// For those who are out and watch the rest.
export function watch(yes){let w=$('#wsay');if(!yes||!on()){if(w)w.remove();if(!yes)close();return}if(!w){w=el('div');w.id='wsay';w.innerHTML=strip()+button();document.body.append(w)}paint()}
export const quiet=()=>{list=[];close();const w=$('#wsay');if(w)w.remove()};
addEventListener('resize',()=>{if(panel||$('#wsay'))requestAnimationFrame(paint)});
addEventListener('pointerdown',e=>{if(panel&&!(e.target.closest&&e.target.closest('#sayp,.sayb')))close()},true);
addEventListener('keydown',e=>{if(panel&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();const b=opener();close();b&&b.focus({preventScroll:true})}},true);
addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-say]');if(!b)return;const k=b.dataset.say;
  if(k==='open'){panel?close():open();sfx('ui');if(document.body.classList.contains('watching'))b.blur();return}
  close();if(!net.room)return;if(wait()>0){sfx('denied');return}sent.push(Date.now());send({t:'say',n:+k});sfx('ui');paint()});
