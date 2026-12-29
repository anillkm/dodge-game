// Cursed cards, Absolute Death and Absolute Life, without a browser.
import assert from 'node:assert/strict';import {Game} from '../public/js/game.js';import {CURSES,DIFFS,UPGRADES} from '../public/js/content.js';import {lot} from '../public/js/period.js';import {botInput} from '../public/js/bot.js';import {style} from '../public/js/draw.js';
let n=[0,0],N=2e6;for(let i=0;i<N;i++){const f=lot(i*2654435761>>>0,i*40503>>>0,'endless');if(f&&f.doom){n[0]++;assert.ok(f.doom>=15&&f.doom<=90)}if(f&&f.grace)n[1]++;assert.ok(!f||!f.doom||!f.grace)}
for(const k of n)assert.ok(Math.abs(k/N-.001)<.0001,'1 in 1,000: '+k/N);assert.equal(lot(0,5,'training'),null);assert.ok(lot(0,75,'rush').doom<60);
const mk=(o={})=>new Game({mode:'endless',diff:DIFFS[1],seed:7,cos:{skin:'dot',trail:'none',burst:'pop',color:'#fff',theme:'worlds'},settings:{shake:0},hooks:{upgrade:(l,g)=>{o.see&&o.see(l,g);g.choose(o.pick?o.pick(l):0)}},...o});
const run=(g,s,f)=>{for(let t=0;t<s&&g.state!=='over';t+=1/60){f&&f(g);g.update(1/60,botInput(g))}return g};
// offers: same seed, same cards; about one in five; the first three never change
let off=0,cur=0;const log=s=>{const l=[];run(mk({seed:s,see:x=>l.push(x.map(u=>u.id).join())}),260,g=>g.inv=9);return l};
const a=log(5),b=log(5);assert.deepEqual(a.slice(0,4),b.slice(0,4));for(let s=1;s<=30;s++)for(const l of log(s)){off++;const x=l.split(',');if(x[3]){cur++;assert.ok(CURSES.some(u=>u.id===x[3]))}assert.ok(x.slice(0,3).every(i=>UPGRADES.some(u=>u.id===i)))}
assert.ok(cur/off>.1&&cur/off<.32,'cursed share '+cur+'/'+off);assert.ok(CURSES.length>=8);
for(const u of CURSES){const g=mk({curse:1});run(g,3);g.up[u.id]=1;u.u(g.s,g);run(g,45,x=>x.inv=x.hp<2?9:x.inv);assert.ok(Number.isFinite(g.score)&&g.s.maxHp>=1,u.id)}
{const g=mk();run(g,2);g.s.maxHp=g.hp=3;CURSES.find(u=>u.id==='c_blood').u(g.s,g);g.inv=0;g.hit({});assert.equal(g.hp,1)}
// Absolute Death ends any run and keeps the score, Absolute Life gives every heart back once
for(const fx of[2,1,0]){style.fx=fx;let ov=0;const g=mk({doom:15,hooks:{upgrade:(l,x)=>x.choose(0),over:()=>ov++}});run(g,40,x=>{if(x.t<15)x.inv=9;else x.inv=99});assert.equal(g.state,'over');assert.equal(g.run.fate,'death');assert.ok(g.run.score>0&&ov===1);
  const h=mk({grace:true});run(h,8,x=>x.inv=9);h.hp=1;h.inv=0;h.hit({});assert.equal(h.state,'fate');for(let i=0;i<260&&h.state==='fate';i++)h.update(1/60,{});assert.equal(h.state,'play');assert.equal(h.hp,h.s.maxHp);h.hp=1;h.inv=0;h.hit({});assert.equal(h.state,'dying')}
console.log('cursed cards, absolute death and absolute life ok');
