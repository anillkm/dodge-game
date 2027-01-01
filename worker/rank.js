// The place in a ranking, for the price of a few hundred rows at most, however many players there are.
// Near the top it is counted exactly. Far down it comes from a short list of every fiftieth score, made anew a few times a day.
export const EXACT=300,STEP=50,FRESH=4*36e5;
const kept=new Map(); // the lists this copy of the server has read lately
// t: {from, where, v: score column, at: time column, pid}; args belong to where; key names the ranking.
export async function rank(db,t,args,key,score,at){
  const now=Date.now(),live=`${t.where} AND ${t.pid} NOT IN (SELECT id FROM players WHERE banned=1)`;
  const n=(await db.prepare(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM ${t.from} WHERE ${live} AND ${t.v}>? LIMIT ${EXACT+1})`).bind(...args,score).first()).n;
  if(n<=EXACT){const same=(await db.prepare(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM ${t.from} WHERE ${live} AND ${t.v}=? AND ${t.at}<? LIMIT ${EXACT+1})`).bind(...args,score,at).first()).n;return{rank:n+same+1}}
  let l=kept.get(key);if(!l||now-l.at>6e5){const r=await db.prepare('SELECT v,at FROM rungs WHERE k=?').bind(key).first();l=r&&now-r.at<FRESH?{at:now,v:JSON.parse(r.v)}:null;
    if(!l){const all=(await db.prepare(`SELECT v FROM (SELECT ${t.v} AS v,ROW_NUMBER() OVER (ORDER BY ${t.v} DESC) AS i FROM ${t.from} WHERE ${t.where}) WHERE i%${STEP}=0 ORDER BY v DESC LIMIT 2000`).bind(...args).all()).results.map(x=>x.v);l={at:now,v:all};
      await db.prepare('INSERT INTO rungs(k,v,at) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v,at=excluded.at').bind(key,JSON.stringify(all),now).run();if(Math.random()<.05)await db.prepare('DELETE FROM rungs WHERE at<?').bind(now-3*864e5).run()}
    if(kept.size>200)kept.clear();kept.set(key,l)}
  let a=0,b=l.v.length;while(a<b){const m=(a+b)>>1;if(l.v[m]>score)a=m+1;else b=m} // a = how many of the listed scores are better
  const hi=a?l.v[a-1]:score,lo=a<l.v.length?l.v[a]:0,part=hi>lo?Math.min(1,Math.max(0,(hi-score)/(hi-lo))):0;
  return{rank:Math.max(EXACT+1,Math.round(a*STEP+part*STEP)),near:1}}
// The next place above, when it is close. r: the places of this player in `periods`. Only a score that stands there as the best of that period counts.
export const NEAR=.05;
export async function nextUp(db,board,periods,r,s){
  for(let i=periods.length-1;i>=0;i--){const q=r[i];if(!q||q.near||q.score!==s||q.rank<2)continue;
    const a=await db.prepare('SELECT b.score,COUNT(*) AS n FROM best b WHERE b.board=? AND b.period=? AND b.score>=? AND NOT(b.score=? AND b.at>=?) AND b.pid NOT IN (SELECT id FROM players WHERE banned=1) GROUP BY b.score ORDER BY b.score ASC LIMIT 1').bind(board,periods[i],s,s,q.at).first();
    const gap=a?a.score-s+1:0;if(gap>0&&gap<=s*NEAR)return{p:['day','week','all'][i],rank:Math.max(1,q.rank-a.n),gap}}
  return null}
