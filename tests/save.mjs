import assert from 'node:assert/strict';import {clean,merge,counters} from '../public/js/save.js';import {DEF,priceOf} from '../public/js/defaults.js';
const mk=o=>clean({...JSON.parse(JSON.stringify(DEF)),...o},DEF),st=(coinsTotal,runs,extra={})=>({coinsTotal,runs,...extra});
// two devices that never met: everything adds up, shared purchases are paid once
let a=mk({lid:'aa',xp:1000,coins:500,stats:st(620,10,{bestAny:900,grazes:50}),own:['skin:delta'],best:{'endless:calm':900}}),b=mk({lid:'bb',xp:300,coins:80,stats:st(200,4,{bestAny:1200,grazes:5}),own:['skin:delta'],best:{'endless:calm':1200},mt:5});
let m=merge(a,b,priceOf);assert.equal(m.xp,1300);assert.equal(m.stats.runs,14);assert.equal(m.stats.bestAny,1200);assert.equal(m.coins,820-120);assert.equal(m.best['endless:calm'],1200);
// merging the same save again changes nothing
let again=merge(m,{...b,lids:[...b.lids]},priceOf);assert.equal(again.xp,1300);assert.equal(again.stats.runs,14);assert.equal(again.coins,700);
// two devices that both played after the last sync: both gains survive
const base=counters(m),p={...JSON.parse(JSON.stringify(m)),xp:1500,mt:9},q={...JSON.parse(JSON.stringify(m)),xp:1350};p.stats.runs=16;p.stats.coinsTotal=920;p.coins=800;q.stats.runs=15;q.stats.coinsTotal=850;q.coins=30;q.own=[...q.own,'skin:ufo','trail:line2','burst:implode','color:tang','color:bubble'];q.paid={'skin:ufo':350,'burst:implode':150};
const z=merge(p,q,priceOf,base);assert.equal(z.xp,1550);assert.equal(z.stats.runs,17);assert.ok(z.own.includes('skin:ufo'));assert.equal(z.coins,Math.max(0,950-120-350-150-160));
// hostile input
const h=clean({v:1,xp:'9e99',coins:-5,own:['<img>','skin:cat',{}],set:{keys:{up:'"><script>'},music:'x',mute:1},stats:{__proto__:{x:1},'a<b':3,runs:NaN},acct:{id:'<',key:'k'},boards:{x:[{name:'<b>'.repeat(20),score:'1e3'}]},eq:{skin:'a"b'}},DEF);
assert.equal(h.xp,1e10);assert.equal(h.coins,0);assert.deepEqual(h.own,['skin:cat']);assert.equal(h.set.keys.up,'KeyW');assert.equal(h.set.music,.7);assert.equal(h.acct,null);assert.equal(h.eq.skin,'spark');assert.equal(h.stats.runs,0);assert.equal(h.boards.x[0].name.length,20);
console.log('save checks ok');
