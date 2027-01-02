// The seasons: what they are called, what lies on their track and what finishing one gives. Four take turns for ever, so nobody has to start one by hand.
// Shared by the page and the server. Looks and titles only: nothing here makes the game easier.
import {seasonNo} from './period.js';
export const TIER_XP=700,TIERS=30,TITLE_AT=15,FIRST=495; // FIRST: the season that began on 14 December 2026 is Season 1
export const SEASONS=[
 {id:0,name:'After Party',about:'Music down, lights still on.',hex:'#ff6bff',pool:1,title:'z0',skin:'encore'},
 {id:1,name:'Rooftop Radio',about:'High above the city, tuned to your Echo.',hex:'#39ff9c',pool:0,title:'z1',skin:'antenna'},
 {id:2,name:'Low Tide',about:'The water leaves. What it hid stays.',hex:'#2fe6c8',pool:2,title:'z2',skin:'lighthouse'},
 {id:3,name:'First Frost',about:'The grid freezes over, line by line.',hex:'#a8d8ff',pool:3,title:'z3',skin:'snowowl'},
];
// Every fifth tier. The number of a pool is what the items name in `how`.
export const POOL=[
 [['skin','kite'],['trail','notes'],['skin','vinyl'],['color','neon'],['skin','dice'],['burst','scratch']],
 [['skin','cassette'],['trail','confetti'],['skin','saturn'],['color','plasma'],['skin','gem'],['burst','sparkler']],
 [['skin','paperboat'],['trail','foam'],['skin','buoy'],['color','seaglass'],['skin','shell'],['burst','tidepool']],
 [['skin','snowglobe'],['trail','breath'],['skin','icicle'],['color','glacier'],['skin','mitten'],['burst','firstsnow']],
];
const turn=n=>(((n-FIRST)%SEASONS.length)+SEASONS.length)%SEASONS.length;
export const theme=(n=seasonNo())=>SEASONS[turn(n)],number=n=>n-FIRST+1,tierOf=xp=>Math.min(TIERS,Math.floor(xp/TIER_XP));
export const tierReward=(t,n=seasonNo())=>t%5===0?{item:POOL[theme(n).pool][t/5-1]}:{coins:30+t*3};
// In how many seasons does this one (or the one with this pool) come round? 0 = now.
export const until=(ok,n=seasonNo())=>{for(let i=0;i<SEASONS.length;i++)if(ok(theme(n+i)))return i;return 0};
// What a run is worth. The save counts it as XP, the server counts the same for the season ranking.
export const soft=score=>score>30000?30000+Math.pow(score-30000,.82):score;
export const runPoints=r=>Math.min(4000,Math.max(0,Math.round(soft(+r.score||0)/30+(+r.waves||0)*18+(+r.time||0)*.5)));
// Season XP of a run, for the track on the page and for what the server counts.
export const runXp=r=>Math.round(soft(+r.score||0)/30+(+r.waves||0)*18+(+r.bosses||0)*80+(+r.challenges||0)*25+(+r.time||0)*.5);
// A round with other people: the time the room saw you alive, and a bonus for the winners.
export const roundPoints=(secs,won)=>Math.round(Math.min(600,Math.max(0,secs))*2)+(won?40:0);
