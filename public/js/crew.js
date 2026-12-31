// The others in an online run: their real skin, colour and trail under every hazard, and the list of what they have at the edge of the screen.
import {find,drawSkin,drawTrail} from './cosmetics.js';
import {prepare,style} from './draw.js';
import {UPGRADES,CURSES} from './content.js';
import {store} from './store.js';
import {T,lang} from './lang.js';
const REST={beat:0,graze:0,dash:0,mult:.2,enter:0,under:true},H=60,cv=n=>prepare(Object.assign(document.createElement('canvas'),{width:n,height:n}).getContext('2d'));
// A skin is painted once into a picture of its own and copied from there. The pictures are renewed in turn, one in a frame, so eight players cost no more than one and still move.
const pics=new Map();let turn=0,frame=0;
function paint(p,o,t){const Z=style.low?1:1.6,n=Math.ceil(H*2*Z),c=p.c;if(c.canvas.width!==n)c.canvas.width=c.canvas.height=n;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,n,n);c.setTransform(Z,0,0,Z,n/2,n/2);drawSkin(c,o.skin,0,0,o.color,t,0,.92,REST);p.key=o.skin+o.color+style.fx+style.light}
export function pictures(l,t){
  frame++;let fresh=0;for(const o of l){let p=pics.get(o.slot);if(!p)pics.set(o.slot,p={c:cv(H*2),key:''});if(p.key!==o.skin+o.color+style.fx+style.light){paint(p,o,t);fresh=1}}
  if(!fresh&&l.length&&(!style.low||frame%4===0)){const o=l[turn++%l.length];paint(pics.get(o.slot),o,t)}}
export function figure(c,o){const p=pics.get(o.slot),d=find('skin',o.skin).dir;if(!p)return;c.save();c.translate(o.x,o.y);if(d)c.rotate(o.a);c.drawImage(p.c.canvas,-H,-H,H*2,H*2);c.restore()}
// Trails follow the way each player took. In a crowd they share one smaller sheet that is painted every third frame, on a slow device every sixth.
let sheet=null,at=-9;
const trail=(c,o,t)=>drawTrail(c,o.trail,o.way,o.color,t,g=>{const p=pics.get(o.slot);p&&g&&g.drawImage?g.drawImage(p.c.canvas,-H,-H,H*2,H*2):p&&c.drawImage(p.c.canvas,-H,-H,H*2,H*2)},REST);
export function trails(c,l,t){
  if(l.length<=3&&!style.low){for(const o of l){c.save();trail(c,o,t);c.restore()}return}
  const N=style.low?320:560;if(!sheet||sheet.canvas.width!==N){sheet=cv(N);at=-9}
  if(frame-at>=(style.low?6:3)||frame<at){at=frame;sheet.setTransform(1,0,0,1,0,0);sheet.globalAlpha=1;sheet.clearRect(0,0,N,N);sheet.setTransform(N/800,0,0,N/800,0,0);for(const o of l){sheet.save();trail(sheet,o,t);sheet.restore()}}
  c.drawImage(sheet.canvas,0,0,800,800)}
// ---------- the list at the edge ----------
// Two pieces: the short line (#crew, only on small screens, a tap opens the rest) and the whole list (#crewx, always there on wide screens). The list never takes a touch.
const NAME=Object.fromEntries([...UPGRADES,...CURSES].map(u=>[u.id,u.name]));let box=null,all=null,was='',open=false;
export function crew(l,hearts){
  if(!box)return;const on=l.length>0&&store.set.crew!==false;if(box.hidden===on){box.hidden=all.hidden=!on;was='';if(!on)open=false}if(!on)return;
  const key=JSON.stringify(l.map(o=>[o.name,hearts?o.hp:0,o.dead,o.ups]))+open+lang();if(key===was)return;was=key;box.replaceChildren();all.replaceChildren();box.setAttribute('aria-expanded',open);box.setAttribute('aria-label',T('The other players'));all.classList.toggle('open',open);
  const e=(k,t)=>{const x=document.createElement('span');x.className=k;if(t)x.textContent=t;return x};
  for(const o of l){const ups=Object.entries(o.ups||{}).filter(([i])=>NAME[i]),n=ups.reduce((a,u)=>a+u[1],0),row=name=>{const r=e('cr'+(o.dead?' out':''));r.style.setProperty('--c',o.color);r.append(e('cn',name),o.dead?e('cx',T('out')):hearts&&o.hp?e('chp','♥'+o.hp):'');return r};
    const a=row(o.short);if(n)a.append(e('cx','+'+n));box.append(a);const b=row(o.name);if(ups.length&&!o.dead)b.append(e('cu',ups.map(([i,k])=>T(NAME[i])+(k>1?' ×'+k:'')).join(', ')));all.append(b)}}
export function setup(){box=document.querySelector('#crew');all=document.querySelector('#crewx');box.onclick=()=>{open=!open;box.blur()}}
