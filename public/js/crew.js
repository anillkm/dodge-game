// The others in an online run: their real skin, colour and trail under every hazard, and the list of what they have at the edge of the screen.
import {find,drawSkin,drawTrail} from './cosmetics.js';
import {prepare,style} from './draw.js';
import {UPGRADES,CURSES} from './content.js';
import {T,lang} from './lang.js';
const REST={beat:0,graze:0,dash:0,mult:.2,enter:0,under:true},H=60;
// Everything about the others is painted into one sheet and copied from there: 4 x 4 fields, the upper half for skins, the lower half for trails, two fields for each place in the room.
// One thing is renewed at a time, in turn: two trails, then a skin. So no single frame takes long. A slow device does it every second frame, because every change costs Safari a whole copy of the sheet.
let sheet=null,C=0,frame=0,at=-9,turn=0,next=0,step=0;const face=new Map(),way=new Map();
const field=(slot,low)=>[(slot&3)*C,((slot>>2&1)+(low?2:0))*C];
function into(slot,low,f){const[x,y]=field(slot,low);sheet.save();sheet.setTransform(1,0,0,1,0,0);sheet.globalAlpha=1;sheet.clearRect(x,y,C,C);sheet.beginPath();sheet.rect(x,y,C,C);sheet.clip();f(x,y);sheet.restore()}
const key=o=>o.skin+o.color+style.fx+style.light,put=(c,slot)=>c.drawImage(sheet.canvas,...field(slot),C,C,-H,-H,H*2,H*2);
const paint=(o,t)=>{into(o.slot,0,(x,y)=>{const k=C/(H*2);sheet.setTransform(k,0,0,k,x+C/2,y+C/2);drawSkin(sheet,o.skin,0,0,o.color,t,0,.92,REST)});face.set(o.slot,key(o))};
const trail=(c,o,t)=>drawTrail(c,o.trail,o.way,o.color,t,g=>{put(g&&g.drawImage?g:c,o.slot)},REST);
const area=o=>{let a=1e9,b=1e9,x=-1e9,y=-1e9;for(let i=0;i<=8;i++){const q=o.way(i/8);if(!q)break;a=Math.min(a,q[0]);b=Math.min(b,q[1]);x=Math.max(x,q[0]);y=Math.max(y,q[1])}const w=Math.max(x-a,y-b)+90;return x<a?null:{x:(a+x-w)/2,y:(b+y-w)/2,w,X:o.x,Y:o.y,k:o.trail+o.color}};
const few=l=>l.length<=3&&!style.low;
export function pictures(l,t){
  frame++;const n=style.low?96:160;if(!sheet||C!==n){C=n;sheet=prepare(Object.assign(document.createElement('canvas'),{width:C*4,height:C*4}).getContext('2d'));face.clear();way.clear();at=-9}
  const due=frame-at>=(style.low?2:1)||frame<at,n2=l.length;for(const o of l)if(face.get(o.slot)!==key(o))paint(o,t);
  let now=null;if(due&&n2){at=frame;if(few(l)||++step%3===0)paint(l[turn++%n2],t);else now=l[next++%n2]}
  if(!few(l))for(const o of l){const w=way.get(o.slot);if(w&&w.k===o.trail+o.color&&now!==o)continue;const b=area(o);if(!b){way.delete(o.slot);continue}into(o.slot,1,(x,y)=>{const k=C/b.w;sheet.setTransform(k,0,0,k,x-b.x*k,y-b.y*k);trail(sheet,o,t)});way.set(o.slot,b)}}
export function figure(c,o){if(!sheet)return;const d=find('skin',o.skin).dir;c.save();c.translate(o.x,o.y);if(d)c.rotate(o.a);put(c,o.slot);c.restore()}
// Trails follow the way each player took. Only the small part of the arena where a trail lies is copied, and it moves along with the player until it is painted again.
export function trails(c,l,t){
  if(few(l)){for(const o of l){c.save();trail(c,o,t);c.restore()}return}
  for(const o of l){const b=way.get(o.slot);if(b)c.drawImage(sheet.canvas,...field(o.slot,1),C,C,b.x+o.x-b.X,b.y+o.y-b.Y,b.w,b.w)}}
// ---------- the list at the edge ----------
// Two pieces: the short line (#crew, only on small screens, a tap opens the rest) and the whole list (#crewx, always there on wide screens). The list never takes a touch.
const NAME=Object.fromEntries([...UPGRADES,...CURSES].map(u=>[u.id,u.name]));let box=null,all=null,was='',open=false;
export function crew(l,hearts){
  if(!box)return;const on=l.length>0&&wanted();if(box.hidden===on){box.hidden=all.hidden=!on;was='';if(!on)open=false}if(!on)return;
  const key=JSON.stringify(l.map(o=>[o.name,hearts?o.hp:0,o.dead,o.ups]))+open+lang();if(key===was)return;was=key;box.replaceChildren();all.replaceChildren();box.setAttribute('aria-expanded',open);box.setAttribute('aria-label',T('The other players'));all.classList.toggle('open',open);
  const e=(k,t)=>{const x=document.createElement('span');x.className=k;if(t)x.textContent=t;return x};
  for(const o of l){const ups=Object.entries(o.ups||{}).filter(([i])=>NAME[i]),n=ups.reduce((a,u)=>a+u[1],0),row=name=>{const r=e('cr'+(o.dead?' out':''));r.style.setProperty('--c',o.color);r.append(e('cn',name),o.dead?e('cx',T('out')):hearts&&o.hp?e('chp','♥'+o.hp):'');return r};
    const a=row(o.short);if(n)a.append(e('cx','+'+n));box.append(a);const b=row(o.name);if(ups.length&&!o.dead)b.append(e('cu',ups.map(([i,k])=>T(NAME[i])+(k>1?' ×'+k:'')).join(', ')));all.append(b)}}
// wanted: does the player want this list? Handed in, because the server loads this file too and must not touch a player's save.
let wanted=()=>true;
export function setup(w=wanted){wanted=w;box=document.querySelector('#crew');all=document.querySelector('#crewx');box.onclick=()=>{open=!open;box.blur()}}
