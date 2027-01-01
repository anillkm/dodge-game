// The numbers of "Be the Boss", shared by the page and the room. Nothing here needs a browser, so the server decides by the same table the players see.
// Ticks are 1/120 s from the start of the round.
export const HUNT='asboss',END=7200,START=288; // one minute. Nobody can hurt or be hurt by the boss in the first 2.4 seconds
export const LEAD=24,CHARGE=84;                // an attack is announced, the boss glows and its name shows, and only then does it begin
export const IDLE=168;                         // a boss that does nothing for this long after an attack attacks by itself
export const BACK=1e4;                         // how long the round waits for a boss who lost the connection
export const HEARTS=3,PACE=135,EDGE=136;       // the boss is slow and stays away from the walls, so nobody can be pinned in a corner
export const THROUGH=4;                        // a dash through the boss itself. Near misses and dashes through attacks hurt it as they hurt every boss
// More than any player can deal: the room takes no more than this per second and at once, never more than six tenths of a boss at once, and with two or more against it never the whole boss from one player.
// Measured with very good players (tests/hunt.sim.mjs): at most 31 at once, 66 in ten seconds, 82 in twenty, 123 in a round; 92 of 100 parts of a boss for two players, 43 for four.
export const RATE=2.5,BURST=42,shareOf=n=>n<2?9:n<3?.9:n<5?.7:.5;
// [name, seconds until it can be used again, seconds until the next attack may begin]
export const FORMS=[
 {id:'prism',pace:0.59,skin:1,name:'PRISM',skills:[['Fan',13,3],['Triple beam',12,3],['Spinning arms',18,7.5],['Turning beams',13,4]]},
 {id:'forge',pace:1.17,skin:1,name:'FORGE',skills:[['Hammer',16,6.5],['Meteors',15,5.5],['Moving walls',16,5.5],['Blast field',14,4]]},
 {id:'warden',pace:0.78,skin:1,name:'WARDEN',skills:[['Ice shards',16,6],['Closing ice',17,7],['Shock rings',16,5.5],['Crossfire',13,3.5]]},
 {id:'abyss',pace:0.67,skin:1,name:'ABYSS',skills:[['Moons',17,7],['Twin waves',15,5],['Hunters',15,5],['Deep spinner',19,8]]},
 {id:'mirror',pace:0.83,skin:1,name:'MIRROR',skills:[['Mirrored shots',17,6.5],['Sweeping beams',12,3],['Two walls',16,6.5],['Floor tiles',15,5]]},
 {id:'korvax',pace:0.6,skin:0.72,name:'KORVAX',skills:[['Crown',14,4],['Verdict',14,4.5],['Star',12,3],['Lanes',13,3.5]]},
 {id:'nocturn',pace:0.55,skin:0.7,name:'NOCTURN',skills:[['Dark spiral',13,3.5],['Night hunt',12,3],['Orbits',12,3],['Ring burst',11,2.6]]},
 {id:'obelus',pace:0.655,skin:1,name:'OBELUS',skills:[['Ice stream',13,3.5],['Quake',17,6.5],['Blasts',14,4],['Triple spiral',14,4.5]]},
 {id:'vespera',pace:0.77,skin:1,name:'VESPERA',skills:[['Echoed fans',14,4],['Curved rain',16,5.5],['Shock and fire',17,6.5],['Long spiral',15,5.5]]},
];
export const SKILLS=FORMS.flatMap((f,i)=>f.skills.map(([name,cool,busy],j)=>({k:i*4+j,form:i,name,cool:Math.round(cool*f.pace*10)/10,busy:Math.max(2,Math.round(busy*f.pace*10)/10)})));
// Health and strength by the number of players against the boss. Found by letting bots play, see tests/hunt.sim.mjs.
// The players win when the minute is over. The boss is the underdog on purpose: a quick and sure one still wins about one or two rounds in ten against ordinary players, with 2 to 8 people.
// pace: how long the attacks of a form take and rest, so that no form is the strong one. skin: how much of a player's damage reaches the boss in it.
export const POWER={hp:[0,42,92,170,229,286,343,406],k:[0,2.2,2.4,2.7,2.8,2.9,3,3.1],rest:[0,1.8,1.85,1.85,1.8,1.8,1.75,1.7]};
export const power=n=>{const i=Math.max(1,Math.min(7,n));return{hp:POWER.hp[i],k:POWER.k[i],rest:POWER.rest[i]}};
// How long an attack keeps the boss busy and how long it cannot be used again, in ticks. rest makes both longer, a little less so for bigger groups.
export const busyOf=(s,rest=1)=>Math.round(s.busy*rest*120),coolOf=(s,rest=1)=>Math.round(s.cool*rest*120);
// What the end of a round is called.
export const verdict=(won,rows)=>{const b=rows.find(x=>x.boss)||{};return won!=='run'?'Nobody is left':b.left?'The boss has left':b.hp>0?'Time is up':'The boss is down'};
// Whose turn it is. In turn: whoever was the boss least often, then whoever waited longest. Volunteers: the same among those who want to. Never the same person twice in a row while somebody else can.
export function nextBoss(l,turn='order',was={},last=null){
  if(!l.length)return null;const low=Math.min(...l.map(p=>was[p.id]?was[p.id][0]:0)),n=p=>was[p.id]?was[p.id][0]:low,at=p=>was[p.id]?was[p.id][1]:0;
  const by=l=>l.slice().sort((a,b)=>n(a)-n(b)||at(a)-at(b)||a.slot-b.slot)[0],other=l.filter(p=>p.id!==last),vol=turn==='free'?l.filter(p=>p.vol):[],free=vol.filter(p=>p.id!==last);
  return(free.length?by(free):vol.length?by(vol):by(other.length?other:l)).id}
