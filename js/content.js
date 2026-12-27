// Worlds, difficulties, modes, events and upgrades.
export const WORLDS=[
 {id:'driftline',name:'Driftline',tag:'Clean air, clean lines',rule:'Every Perfect graze recharges your dash.',bg:'#0f1236',bg2:'#26318f',accent:'#5ce1ff',hz:'#ff3d6e',safe:'#7dffb2',sig:['lanes','fan'],bpm:122,root:45,prog:[0,5,3,-2],boss:'prism'},
 {id:'cinder',name:'Cinder Works',tag:'The floor is running hot',rule:'Stand still too long and the floor erupts under you.',bg:'#220d1c',bg2:'#7a2a22',accent:'#ffb04d',hz:'#ff4b3a',safe:'#ffe27a',sig:['meteors','blasts'],bpm:128,root:43,prog:[0,-2,-4,1],boss:'forge'},
 {id:'glasswater',name:'Glasswater',tag:'Pretty. Slippery.',rule:'The surface is ice. You keep sliding after you let go.',bg:'#0a1d33',bg2:'#166a85',accent:'#a5f3ff',hz:'#ff5b8d',safe:'#c9ffef',sig:['shards','shock'],ice:true,bpm:116,root:48,prog:[0,7,5,3],boss:'warden'},
 {id:'undertow',name:'Undertow',tag:'Everything falls inward',rule:'A wandering well pulls you in. Fight it or ride it.',bg:'#190d38',bg2:'#4f2299',accent:'#d09bff',hz:'#ff477e',safe:'#8dffd0',sig:['orbits','spiral'],well:true,bpm:132,root:41,prog:[0,3,-2,5],boss:'abyss'},
 {id:'hall',name:'Hall of Echoes',tag:'You are not alone in here',rule:'Two Echoes follow you, and they rarely sleep.',bg:'#1c0c2c',bg2:'#751f66',accent:'#ff8ae2',hz:'#ff3f55',safe:'#b9ff8a',sig:['mirror','sweep'],twin:true,bpm:138,root:40,prog:[0,1,5,-2],boss:'mirror'},
];
export const DIFFS=[
 {id:'calm',name:'Calm',blurb:'Long warnings, 5 hearts',warn:1.3,spd:.82,dens:-.5,lead:0,hp:5,mul:.6},
 {id:'standard',name:'Standard',blurb:'The intended ride, 3 hearts',warn:1,spd:1,dens:0,lead:0,hp:3,mul:1},
 {id:'sharp',name:'Sharp',blurb:'Quicker tells, shots lead you',warn:.88,spd:1.1,dens:.8,lead:.12,hp:3,mul:1.5},
 {id:'brutal',name:'Brutal',blurb:'Overlapping attacks, 2 hearts',warn:.78,spd:1.2,dens:1.7,lead:.2,hp:2,mul:2.2},
 {id:'hairline',name:'Hairline',blurb:'One heart. No excuses.',warn:.7,spd:1.28,dens:2.5,lead:.26,hp:1,mul:3.2},
];
export const MODES=[
 {id:'adventure',name:'Adventure',blurb:'Five worlds, five bosses, one build.'},
 {id:'endless',name:'Endless',blurb:'Worlds keep turning until you drop.'},
 {id:'rush',name:'60-Second Rush',blurb:'One minute. Biggest score wins.'},
 {id:'bossrush',name:'Boss Rush',blurb:'All five bosses, back to back.'},
 {id:'daily',name:'Daily Challenge',blurb:'Same seed for everyone, new every day.'},
 {id:'training',name:'Training',blurb:'Pick a hazard. Practice without dying.'},
];
export const EVENTS={
 blackout:{name:'Blackout',hint:'Only the glow around you stays on',dur:9},
 zerog:{name:'Zero Gravity',hint:'You drift. Steer early',dur:9},
 storm:{name:'Bullet Storm',hint:'Slow rain from every side',dur:8},
 slowmo:{name:'Slow Motion',hint:'Hazards crawl, points double',dur:7},
 swarm:{name:'Echo Swarm',hint:'Three of your pasts at once',dur:8},
};
export const TAGS={dash:'Blur',edge:'Knife Dancer',echo:'Duet',guard:'Phoenix',flux:'Tempo'};
export const SETS={
 dash:'Every second dash costs nothing.',edge:'Perfect grazes score double.',echo:'Your Echo wipes out every hazard it touches.',guard:'Once per run, come back with one heart.',flux:'After a hit, time slows for two seconds.'};
// u(s) mutates run stats. max = how many times it can be taken.
export const UPGRADES=[
 {id:'fuse',tag:'dash',name:'Quick Fuse',desc:'Dash recharges 18% faster',max:3,u:s=>s.dashCd*=.82},
 {id:'stride',tag:'dash',name:'Long Stride',desc:'Dash goes 25% further',max:2,u:s=>s.dashLen*=1.25},
 {id:'shockstep',tag:'dash',name:'Shockstep',desc:'Landing a dash clears nearby bullets',max:3,u:s=>s.dashClear+=s.dashClear?35:85},
 {id:'charge',tag:'dash',name:'Second Wind',desc:'+1 dash charge',max:2,u:s=>s.charges++},
 {id:'bounty',tag:'dash',name:'Phase Bounty',desc:'Dashing through danger pays double',max:2,u:s=>s.phaseMul++},
 {id:'eyes',tag:'edge',name:'Wide Eyes',desc:'Graze range +20%',max:3,u:s=>s.graze*=1.2},
 {id:'razor',tag:'edge',name:'Razor Taste',desc:'Perfect window +35%',max:2,u:s=>s.perfect*=1.35},
 {id:'momentum',tag:'edge',name:'Momentum',desc:'Multiplier grows 25% faster',max:3,u:s=>s.gain*=1.25},
 {id:'slip',tag:'edge',name:'Slipstream',desc:'Grazing speeds you up for a second',max:2,u:s=>s.slip+=.16},
 {id:'static',tag:'edge',name:'Static Charge',desc:'Every 12 grazes release a clearing pulse',max:2,u:s=>s.static=s.static?8:12},
 {id:'memory',tag:'echo',name:'Fond Memory',desc:'Echo grazes pay 60% more',max:3,u:s=>s.echoMul+=.6},
 {id:'distant',tag:'echo',name:'Distant Past',desc:'Your Echo lags 0.7 s further behind',max:2,u:s=>s.echoDelay+=.7},
 {id:'kindred',tag:'echo',name:'Kindred',desc:'First Echo touch each wave is harmless',max:1,u:s=>s.kindred=1},
 {id:'resonance',tag:'echo',name:'Resonance',desc:'Echo grazes recharge your dash',max:1,u:s=>s.resonance=1},
 {id:'lull',tag:'echo',name:'Lullaby',desc:'Echo visits are 25% shorter',max:2,u:s=>s.echoDur*=.75},
 {id:'heart',tag:'guard',name:'Extra Heart',desc:'+1 maximum heart, and fill it',max:3,u:(s,g)=>{s.maxHp++;g.heal(1)}},
 {id:'patch',tag:'guard',name:'Patch Kit',desc:'Heal one heart every 3 waves',max:1,u:(s,g)=>{s.patch=3;g.heal(1)}},
 {id:'after',tag:'guard',name:'Afterimage',desc:'Safe for 0.8 s longer after a hit',max:2,u:s=>s.inv+=.8},
 {id:'soft',tag:'guard',name:'Soft Landing',desc:'Hits cost less of your multiplier',max:2,u:s=>s.loss*=.7},
 {id:'bubble',tag:'guard',name:'Bubble',desc:'A shield blocks one hit every 40 s',max:2,u:s=>s.bubble=s.bubble?25:40},
 {id:'print',tag:'flux',name:'Small Print',desc:'Hitbox 12% smaller',max:2,u:s=>s.hit*=.88},
 {id:'fleet',tag:'flux',name:'Fleet',desc:'Move 8% faster',max:3,u:s=>s.speed*=1.08},
 {id:'bullet',tag:'flux',name:'Held Breath',desc:'Perfect grazes slow time briefly',max:2,u:s=>s.breath+=.35},
 {id:'bloom',tag:'flux',name:'Slow Bloom',desc:'Hazards move 5% slower',max:3,u:s=>s.haz*=.95},
 {id:'over',tag:'flux',name:'Overtime',desc:'All points +15%',max:3,u:s=>s.score*=1.15},
 {id:'finish',tag:'flux',name:'Big Finish',desc:'Wave clear bonus doubled',max:2,u:s=>s.finish*=2},
];
export const baseStats=hp=>({maxHp:hp,speed:330,hit:7,dashCd:1.7,dashLen:1,dashClear:0,charges:1,phaseMul:1,graze:34,perfect:9,gain:1,slip:0,static:0,echoMul:1,echoDelay:2.6,echoDur:1,kindred:0,resonance:0,patch:0,inv:1.5,loss:.5,bubble:0,breath:0,haz:1,score:1,finish:1});
