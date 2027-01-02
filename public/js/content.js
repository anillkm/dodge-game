// Worlds, difficulties, modes, events and upgrades.
// Balance knobs. Read numbers.html, change a value a little, run "npm test", publish.
export const TUNE={
 shock:{speed:.93,gap:1.12}, // shockwaves ended a third of all runs, twice as many as anything else
 hairline:{climb:.42,gap:4.3}, // extra density per wave, and the pause between overlapping attacks
 ramp:.7, // share of a hard difficulty's extra density in wave 1. It reaches all of it in wave 4
 // Two of three Hairline runs ended in wave 1, and nine of ten Hairline boss rushes at the first boss. Both now build up.
 open:[.62,.76,.88,1],bosses:[.5,.64,.78,.9,1],first:.45, // first: how much gentler the very first boss of a run is
};
export const WORLDS=[
 {id:'driftline',name:'Driftline',tag:'Clean air, clean lines',rule:'Every Perfect graze recharges your dash.',bg:'#0f1236',bg2:'#26318f',accent:'#5ce1ff',hz:'#ff3d6e',safe:'#7dffb2',sig:['lanes','fan'],boss:'prism'},
 {id:'cinder',name:'Cinder Works',tag:'The floor is running hot',rule:'Stand still too long and the floor erupts under you.',bg:'#220d1c',bg2:'#7a2a22',accent:'#ffb04d',hz:'#ff4b3a',safe:'#ffe27a',sig:['meteors','blasts'],boss:'forge'},
 {id:'glasswater',name:'Glasswater',tag:'Pretty. Slippery.',rule:'The surface is ice. You keep sliding after you let go.',bg:'#0a1d33',bg2:'#166a85',accent:'#a5f3ff',hz:'#ff5b8d',safe:'#c9ffef',sig:['shards','shock'],ice:true,boss:'warden'},
 {id:'undertow',name:'Undertow',tag:'Everything falls inward',rule:'A wandering well pulls you in. Fight it or ride it.',bg:'#190d38',bg2:'#4f2299',accent:'#d09bff',hz:'#ff477e',safe:'#8dffd0',sig:['orbits','spiral'],well:true,boss:'abyss'},
 {id:'hall',name:'Hall of Echoes',tag:'You are not alone in here',rule:'Two Echoes follow you, and they rarely sleep.',bg:'#1c0c2c',bg2:'#751f66',accent:'#ff8ae2',hz:'#ff3f55',safe:'#b9ff8a',sig:['mirror','sweep'],twin:true,boss:'mirror'},
];
export const DIFFS=[
 {id:'calm',name:'Calm',blurb:'Slow, with long warnings. 5 hearts',warn:1.38,spd:.78,dens:-.8,lead:0,hp:5,mul:.6},
 {id:'standard',name:'Standard',blurb:'The normal game. 3 hearts',warn:1,spd:1,dens:0,lead:0,hp:3,mul:1},
 {id:'sharp',name:'Sharp',blurb:'Faster, and shots aim ahead of you. 3 hearts',warn:.85,spd:1.14,dens:1.4,lead:.12,hp:3,mul:1.5},
 {id:'brutal',name:'Brutal',blurb:'Attacks overlap. 2 hearts',warn:.78,spd:1.2,dens:1.7,lead:.2,hp:2,mul:2.2},
 {id:'hairline',name:'Hairline',blurb:'One heart. One mistake ends the run',warn:.7,spd:1.28,dens:3.4,lead:.26,hp:1,mul:3.2},
];
export const MODES=[
 {id:'adventure',name:'Adventure',blurb:'Five worlds, a boss at the end of each'},
 {id:'endless',name:'Endless',blurb:'The waves never stop. See how far you get'},
 {id:'rush',name:'60-Second Rush',blurb:'Score as much as you can in one minute'},
 {id:'bossrush',name:'Boss Rush',blurb:'Fight all five bosses in a row'},
 {id:'daily',name:'Daily Challenge',blurb:'The same run for everyone, new every day'},
 {id:'event',name:'Weekly Event',blurb:'A special rule and a reward, new every week'},
 {id:'rival',name:'Rival Boss',blurb:'One boss, one pool of health, everyone against it'},
 {id:'training',name:'Training',blurb:'Practice one hazard. You cannot lose'},
];
// Only with other people, so it is not on the main menu.
export const ONLINE=[...MODES,{id:'asboss',name:'Be the Boss',blurb:'One of you is the boss for 60 seconds. The others bring it down or stay alive'},{id:'bond',name:'The Bond',blurb:'Two players, one bond, one core. Keep it safe and lift each other up'}];
export const TAGS={dash:'Blur',edge:'Knife Dancer',echo:'Duet',guard:'Phoenix',flux:'Tempo',beat:'Metronome',risk:'High Roller'};
export const SETS={
 dash:'Every second dash costs nothing.',edge:'Perfect grazes score 60% more.',echo:'Your Echo wipes out every hazard it touches.',guard:'Once per run, come back with one heart.',flux:'After a hit, time slows for two seconds.',beat:'Every 16th beat clears the bullets around you.',risk:'Challenges pay double.'};
// u(s) mutates run stats. max = how many times it can be taken.
export const UPGRADES=[
 {id:'fuse',tag:'dash',name:'Quick Fuse',desc:'Dash recharges 18% faster',max:3,u:s=>s.dashCd*=.82},
 {id:'stride',tag:'dash',name:'Long Stride',desc:'Dash goes 25% further',max:2,u:s=>s.dashLen*=1.25},
 {id:'shockstep',tag:'dash',name:'Shockstep',desc:'Landing a dash clears nearby bullets',max:3,u:s=>s.dashClear+=s.dashClear?35:85},
 {id:'charge',tag:'dash',name:'Second Wind',desc:'+1 dash charge',max:2,u:s=>s.charges++},
 {id:'bounty',tag:'dash',name:'Phase Bounty',desc:'Dashing through danger pays double',max:2,u:s=>s.phaseMul++},
 {id:'eyes',tag:'edge',name:'Wide Eyes',desc:'Graze range +7%',max:3,u:s=>s.graze+=2.4},
 {id:'razor',tag:'edge',name:'Razor Taste',desc:'Perfect window +30%',max:2,u:s=>s.perfect+=2.7},
 {id:'momentum',tag:'edge',name:'Momentum',desc:'Multiplier grows 20% faster',max:3,u:s=>s.gain+=.2},
 {id:'slip',tag:'edge',name:'Slipstream',desc:'Grazing speeds you up for a second',max:2,u:s=>s.slip+=.12},
 {id:'static',tag:'edge',name:'Static Charge',desc:'Every 10 grazes release a clearing pulse, every 7 with two',max:2,u:s=>s.static=s.static?7:10},
 {id:'memory',tag:'echo',name:'Fond Memory',desc:'Echo grazes pay 45% more',max:3,u:s=>s.echoMul+=.45},
 {id:'distant',tag:'echo',name:'Distant Past',desc:'Your Echo lags 0.7 s further behind',max:2,u:s=>s.echoDelay+=.7},
 {id:'kindred',tag:'echo',name:'Kindred',desc:'First Echo touch each wave is harmless',max:1,u:s=>s.kindred=1},
 {id:'resonance',tag:'echo',name:'Resonance',desc:'Echo grazes recharge your dash',max:1,u:s=>s.resonance=1},
 {id:'lull',tag:'echo',name:'Lullaby',desc:'Echo visits are 25% shorter',max:2,u:s=>s.echoDur*=.75},
 {id:'heart',tag:'guard',name:'Extra Heart',desc:'+1 maximum heart, and fill it',max:2,u:(s,g)=>{s.maxHp++;g.heal(1)}},
 {id:'patch',tag:'guard',name:'Patch Kit',desc:'Heal one heart every 3 waves',max:1,u:(s,g)=>{s.patch=3;g.heal(1)}},
 {id:'after',tag:'guard',name:'Afterimage',desc:'Safe for 0.8 s longer after a hit',max:2,u:s=>s.inv+=.8},
 {id:'soft',tag:'guard',name:'Soft Landing',desc:'Hits cost less of your multiplier',max:2,u:s=>s.loss*=.7},
 {id:'bubble',tag:'guard',name:'Bubble',desc:'A shield blocks one hit every 50 s, every 35 s with two',max:2,u:s=>s.bubble=s.bubble?35:50},
 {id:'print',tag:'flux',name:'Small Print',desc:'Hitbox 9% smaller',max:2,u:s=>s.hit-=.63},
 {id:'fleet',tag:'flux',name:'Fleet',desc:'Move 8% faster',max:3,u:s=>s.speed*=1.08},
 {id:'bullet',tag:'flux',name:'Held Breath',desc:'Perfect grazes slow time briefly',max:2,u:s=>s.breath+=.35},
 {id:'bloom',tag:'flux',name:'Slow Bloom',desc:'Hazards move 4% slower',max:3,u:s=>s.haz-=.04},
 {id:'over',tag:'flux',name:'Overtime',desc:'All points +10%',max:3,u:s=>s.score+=.1},
 {id:'finish',tag:'flux',name:'Big Finish',desc:'Wave clear bonus +60%',max:2,u:s=>s.finish+=.6},
 {id:'chain',tag:'edge',name:'Hot Streak',desc:'Three Perfects in a row refill every dash',max:1,u:s=>s.chain=1},
 {id:'twin',tag:'echo',name:'Twinsong',desc:'One more Echo, and Echo grazes pay 80% more',max:1,u:s=>{s.twin=1;s.echoMul+=.8}},
 {id:'mend',tag:'guard',name:'Silver Lining',desc:'Surviving a challenge heals one heart',max:1,u:s=>s.mend=1},
 {id:'onbeat',tag:'beat',name:'In the Pocket',desc:'Grazes on the beat pay 40% more',max:3,u:s=>s.onbeat+=.4},
 {id:'kickb',tag:'beat',name:'Downbeat Dash',desc:'Dashing on the beat refunds half the recharge',max:2,u:s=>s.kickb+=.5},
 {id:'cres',tag:'beat',name:'Crescendo',desc:'Your multiplier holds 2 s longer',max:2,u:s=>s.idle+=2},
 {id:'back',tag:'beat',name:'Backbeat',desc:'48 beats without a hit: multiplier +0.5. 32 beats with two',max:2,u:s=>s.back=s.back?32:48},
 {id:'bassl',tag:'beat',name:'Bass Boost',desc:'Clearing pulses reach 40% further',max:2,u:s=>s.pulse+=.4},
 {id:'greed',tag:'risk',name:'Greed',desc:'All points +18%, hazards 6% faster',max:3,u:s=>{s.score+=.18;s.haz+=.06}},
 {id:'glass',tag:'risk',name:'Glass Heart',desc:'Multiplier grows 50% faster, one heart less',max:1,ok:g=>g.s.maxHp>1,u:(s,g)=>{s.gain*=1.5;s.maxHp--;g.hp=Math.min(g.hp,s.maxHp)}},
 {id:'dare',tag:'risk',name:'Dare Me',desc:'Challenge bonuses +50%',max:2,u:s=>s.dare+=.5},
 {id:'edgew',tag:'risk',name:'Last Breath',desc:'Points +50% while you have one heart',max:1,ok:g=>g.s.maxHp>1,u:s=>s.edgew=1},
 {id:'dd',tag:'risk',name:'Double Down',desc:'Waves without a hit pay 60% more clear bonus',max:2,u:s=>s.dd+=.6},
];
// Cursed cards: far stronger than an upgrade, and the price is real. One of each per run.
export const CURSES=[
 {id:'c_pact',name:'Echo Pact',desc:'Double score, but your Echo never leaves',mul:2,u:s=>{s.score*=2;s.stay=1}},
 {id:'c_glass',name:'Glass Crown',desc:'2.2 times the score, but you are left with one heart',mul:2.2,ok:g=>g.s.maxHp>1,u:(s,g)=>{s.score*=2.2;s.maxHp=1;g.hp=1}},
 {id:'c_wrong',name:'Wrong Way Round',desc:'Triple score, but your controls stay reversed',mul:3,ok:g=>!g.perm.has('mirror'),u:(s,g)=>{s.score*=3;g.perm.add('mirror')}},
 {id:'c_night',name:'Tunnel Vision',desc:'Grazes pay double, but the arena stays dark',mul:2,ok:g=>!g.perm.has('dark'),u:(s,g)=>{s.grazeMul*=2;g.perm.add('dark')}},
 {id:'c_restless',name:'Restless',desc:'Two more dashes, but every dash costs half a point of multiplier',mul:1,u:s=>{s.charges+=2;s.dashTax=.5}},
 {id:'c_heavy',name:'Heavy Heart',desc:'Two more hearts, but your hitbox grows by 40%',mul:1,u:(s,g)=>{s.maxHp+=2;s.hit*=1.4;g.heal(2)}},
 {id:'c_ice',name:'Thin Ice',desc:'Your multiplier grows twice as fast, but any hit resets it',mul:1.5,u:s=>{s.gain*=2;s.reset=1}},
 {id:'c_debt',name:'Borrowed Time',desc:'Your dash recharges three times as fast, but hazards move 12% faster',mul:1,u:s=>{s.dashCd*=.34;s.haz+=.12}},
 {id:'c_blood',name:'Blood Price',desc:'Every wave without a hit heals a heart, but a hit costs two',mul:1,ok:g=>g.s.maxHp>1,u:s=>{s.cleanHeal=1;s.toll=2}},
 {id:'c_needle',name:'Eye of the Needle',desc:'Perfect grazes clear the bullets around you, but you graze at half the range',mul:1,u:s=>{s.needle=1;s.graze=Math.max(s.perfect+6,s.graze*.55)}},
];
export const baseStats=hp=>({maxHp:hp,speed:330,hit:7,dashCd:1.7,dashLen:1,dashClear:0,charges:1,phaseMul:1,graze:34,perfect:9,gain:1,slip:0,static:0,echoMul:1,echoDelay:2.6,echoDur:1,kindred:0,resonance:0,patch:0,inv:1.5,loss:.5,bubble:0,breath:0,haz:1,score:1,finish:1,chain:0,twin:0,mend:0,onbeat:0,kickb:0,idle:5,back:0,pulse:1,dare:0,edgew:0,dd:0,stay:0,grazeMul:1,dashTax:0,reset:0,cleanHeal:0,toll:1,needle:0});
// Weekly events rotate, so every reward comes back.
export const WEEKLY=[
 {id:'overdrive',name:'Overdrive Week',rule:'Everything moves faster, music included.',mods:['overdrive'],goal:15000,reward:['skin','racer']},
 {id:'mirror',name:'Mirror Week',rule:'Your controls are flipped all run long.',mods:['mirror'],goal:9000,reward:['trail','reflect']},
 {id:'giant',name:'Big Week',rule:'Every bullet, missile and comet is huge.',mods:['giant'],goal:12000,reward:['skin','titan']},
 {id:'drift',name:'Zero-G Week',rule:'You drift. Nothing stops when you do.',mods:['zerog'],goal:12000,reward:['trail','orbiters']},
 {id:'dark',name:'Lights Out Week',rule:'Only the glow around you stays on.',mods:['dark'],goal:12000,reward:['skin','lantern']},
 {id:'swarm',name:'Reunion Week',rule:'Three Echoes, all the time.',mods:['swarm'],goal:14000,reward:['burst','crowd']},
 {id:'wind',name:'Storm Week',rule:'A strong wind keeps changing direction.',mods:['wind'],goal:12000,reward:['trail','gust']},
 {id:'still',name:'Stopwatch Week',rule:'Time moves when you move.',mods:['still'],goal:12000,reward:['burst','clock']},
];
export const DECREES={
 dark:{name:'Dark Arena',rule:'Only the glow around you stays on.'},
 overdrive:{name:'Fast Bullets',rule:'Everything moves faster, music included.'},
 swarm:{name:'Three Echoes',rule:'Three Echoes, all the time.'},
 mirror:{name:'Reversed Controls',rule:'Your controls are flipped all run long.'},
 giant:{name:'Giant Bullets',rule:'Every bullet, missile and comet is huge.'},
 zerog:{name:'No Brakes',rule:'You drift. Nothing stops when you do.'},
 wind:{name:'Storm Wind',rule:'A strong wind keeps changing direction.'},
 still:{name:'Stopped Clock',rule:'Time moves when you move.'},
 slowmo:{name:'Half Speed',rule:'Everything runs in slow motion.'},
};
