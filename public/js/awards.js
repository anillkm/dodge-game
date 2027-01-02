// The one list of awards, shared by the page and the server. The server counts from runs it has played again and from rounds a room vouches for; nothing here is taken from what a page says.
// What an award pays is part of the rules of old saves as well (save.js works the coins out from it), so a pay or an id that is out there never changes, and a goal may only become smaller.
export const LEVEL=['Easy','Medium','Hard','Very hard','Nearly impossible'],PAY=[50,120,300,800,2500],OLD_PAY=30;
// A mark in store.ach that the device set by itself since the server pays. Marks from before are dates, so they are smaller, and those were paid at once.
export const UNPAID=9e12;
/* Counters. Plain names add up, m_ keeps the highest, l_ and n_ belong together: n_x only grows when l_x does (different days, different weeks). A * at the end counts how many names begin like that. */
// Awards from before: id, level, place, counter, goal. Their names stand in store.js.
const OLD=[['first',0,'all','runs',1],['graze100',0,'all','grazes',100],['phase25',0,'all','phase',25],['mult5',0,'all','m_mult',5],['graze1000',1,'all','grazes',1000],['perfect500',1,'all','perfect',500],['echo250',1,'all','echo',250],['phase100',1,'all','phase',100],['mult10',1,'all','m_mult',10],['clean50',1,'all','clean',50],['set3',1,'all','m_sets',3],
 ['bossForge',1,'all','boss_forge',3],['bossWarden',1,'all','boss_warden',1],['bossAbyss',1,'all','boss_abyss',1],['bossMirror',1,'all','boss_mirror',1],['run250',2,'all','m_grazes',250],['end500k',3,'all','m_best',500000],
 ['world2',0,'adventure','boss_forge',1],['adv',2,'adventure','m_adv',1],['advSharp',2,'adventure','m_adv',3],['wave10',1,'endless','m_end',10],['wave25',2,'endless','m_end',25],['hairline10',2,'endless','m_hair',10],['wave40',3,'endless','m_end',40],
 ['rush40k',2,'rush','m_rush',40000],['rushAll',2,'bossrush','m_br',1],['daily3',0,'daily','n_day',3],['week1',0,'event','n_ev',1],['week8',2,'event','n_ev',8],['champ1',2,'endless','m_champ',1],['season30',2,'season','seasons',1]];
// New ones: id, level, place, counter, goal, name, what to do, title, hint. One with a hint is hidden until it is earned.
const NEW=[['tour',1,'all','m_k_*',7,'Well Travelled','Finish a run in each of the seven modes you play alone'],
 ['grounded',1,'all','m_nodash',5,'Feet on the Ground','Clear the first 5 waves of a run without a dash'],
 ['pure10',2,'all','m_pure',10,'Nothing Happened','Clear the first 10 waves of a run without a hit'],
 ['blood',2,'all','m_curse',10,'Signed in Blood','Clear 10 waves in a run with 3 cursed cards'],
 ['still',1,'all','m_still',10,'Statue','Stay alive for the first 10 seconds without moving',,'Some of the best moves are none at all.'],
 ['edge',2,'all','m_edge',5,'One Heart Is Plenty','Clear 5 waves in one run with a single heart left','w_edge','It gets quiet when almost nothing is left.'],
 ['twins',1,'all','m_pal',1,'Mirror Writing','Finish with a five-digit score or more that reads the same backwards',,'Read your score from both ends.'],
 ['advStart',2,'adventure','m_adv0',1,'Every Step of It','Finish Adventure in one run from the first world'],
 ['advHair',4,'adventure','m_adv',5,'Across the Wire','Finish Adventure on Hairline','w_wire'],
 ['advPure',4,'adventure','m_advp',1,'Untouched by the Road','Finish Adventure from the first world without a hit','w_road'],
 ['hair25',4,'endless','m_hair',25,'The Thin Line','Reach wave 25 in Endless on Hairline','w_line'],
 ['rushPure',1,'rush','m_rushp',2,'Clean Minute','Finish 60-Second Rush without a hit on Standard or harder'],
 ['rushHair',3,'rush','m_rushp',5,'Sixty on the Edge','Finish 60-Second Rush without a hit on Hairline'],
 ['brPure',3,'bossrush','m_brp',2,'No Introductions','Finish Boss Rush without a hit on Standard or harder','w_giants'],
 ['brHair',4,'bossrush','m_br',5,'Five Giants, One Heart','Finish Boss Rush on Hairline','w_heart'],
 ['brWalk',3,'bossrush','m_brn',1,'No Hurry','Finish Boss Rush without a single dash',,'Giants are slow. You could be, too.'],
 ['daily10w',1,'daily','m_daily',10,'Good Day','Reach wave 10 in the Daily Challenge'],
 ['laws',2,'daily','m_law_*',9,'The Nine Laws','Reach wave 5 in the Daily Challenge under each of the nine rules','w_laws'],
 ['ev2x',2,'event','m_evx',2,'Twice the Price','Score double the goal of a weekly event'],
 ['rvDent',1,'rival','m_rd',120,'Serious Dent','Deal 120 damage to the Rival Boss in one run'],
 ['rvFell',1,'rival','m_rfell',1,'Pallbearer','Help bring down the Rival Boss'],
 ['rvLast',3,'rival','m_rlast',1,'The Last Word','Land the last hit on the Rival Boss','w_last','Somebody has to be the last one to knock.'],
 ['onFirst',0,'online','on',1,'Not Alone','Finish an online round'],
 ['onWin',1,'online','onwin',1,'Last One Standing','Win an online round'],
 ['onFour',2,'online','m_onwin',4,'Out of Four','Win an online round with at least 4 players'],
 ['onEight',3,'online','m_onwin',8,'Full House','Win an online round with 8 players','w_house','It works best when every chair is taken.'],
 ['hbRun',1,'asboss','hbrun',1,'Dethroned','Bring down a boss that a player controls'],
 ['hbWin',1,'asboss','hbwin',1,'Long Live the Boss','Win a round as the boss'],
 ['bond3',1,'bond','m_bond',180,'Tied Together','Survive 3 minutes in The Bond'],
 ['bond8',3,'bond','m_bond',480,'Inseparable','Survive 8 minutes in The Bond','w_bond'],
 ['bondRev',2,'bond','m_rev',3,'Come Back Here','Bring your partner back 3 times in one round of The Bond'],
 ['season3',3,'season','seasons',3,'Three Encores','Reach tier 30 in 3 seasons','w_encore'],
 ['wall',3,'all','awards',45,'The Whole Wall','Earn 45 other awards','w_wall']];
export const AWARDS=[...OLD.map(([id,level,mode,key,goal])=>({id,level,mode,key,goal,pay:OLD_PAY,old:true})),...NEW.map(([id,level,mode,key,goal,name,desc,title,hint])=>({id,level,mode,key,goal,name,desc,title,hint,pay:PAY[level]}))];
export const AW=Object.fromEntries(AWARDS.map(a=>[a.id,a])),OF_TITLE=Object.fromEntries(AWARDS.filter(a=>a.title).map(a=>[a.title,a.id]));
// How far the counters are. c: what the server holds for a player.
export const have=(a,c)=>{if(!a.key.endsWith('*'))return+c[a.key]||0;const s=a.key.slice(0,-1);let n=0;for(const k in c)if(k.startsWith(s))n++;return n};
export function reached(c){const l=AWARDS.filter(a=>a.key!=='awards'&&have(a,c)>=a.goal).map(a=>a.id);if(l.length>=AW.wall.goal)l.push('wall');return l}
// Coins a save holds because of awards: worked out from the set of awards, so two copies that come together never pay one twice. An old award that was paid before the server took over pays nothing again.
export const awardPay=s=>{let n=0;for(const id in s.aw){const a=Object.hasOwn(AW,id)&&AW[id];if(a&&!(a.old&&s.ach[id]>0&&s.ach[id]<UNPAID))n+=a.pay}return n};
