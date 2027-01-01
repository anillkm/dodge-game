// Signs that a program steered a run, read from the same replay that checks the score. A sign is only a note for a person to look at:
// it changes no score, bans nobody, is never shown in the game, and is gone after thirty days. What was measured: node tests/marks.mjs table
export const KEEP=30,MARKS={ // from: the value a sign needs; n: how many cases there have to be before it says anything
  angle:{from:.97,n:150},  // share of steering that uses the same few slanted directions; keys (eight directions) are left out
  flip:{from:.08,n:120},   // share of turns with keys or a stick that are taken back within 34 thousandths of a second
  beat:{from:.55,n:120},   // how well the turns fit one fixed clock, 0 to 1
  frame:{from:.9995,n:5400}, // share of pictures of exactly the same length
  dash:{from:.45,n:10},    // how alike the gaps to the nearest danger are at every dash, 0 to 1
};
export const tables=['CREATE TABLE IF NOT EXISTS marks(pid TEXT NOT NULL,kind TEXT NOT NULL,day TEXT NOT NULL,val REAL NOT NULL,PRIMARY KEY(pid,kind,day)) WITHOUT ROWID','CREATE INDEX IF NOT EXISTS marks_day ON marks(day)'];
// Looks on while the game is played again. seen(r) comes before each picture; what it returns to the game is nothing.
export function watch(g){
  const turns=[],gaps=[],dts=new Map(),dirs=new Map();let t=0,n=0,slant=0,last='',lastAt=-1,before='',flips=0,dash=false;
  return{seen(r){
    const p=g.player;dts.set(r.dt,(dts.get(r.dt)||0)+1);n++;
    let x=r.mx,y=r.my;if(r.target){x=Math.round(r.target.x-p.x);y=Math.round(r.target.y-p.y);if(Math.abs(x)+Math.abs(y)<6)x=y=0}
    const k=r.target?(x||y?'f'+Math.round(Math.atan2(y,x)*8/Math.PI):''):x+','+y,S=r.target?x+','+y:k;
    if(k!==last){if(!r.target&&k===before&&t-lastAt<=.034)flips++;before=last;last=k;lastAt=t;turns.push(t);const slanted=x&&y&&Math.abs(Math.abs(x)-Math.abs(y))>(r.target?3:.03);if(slanted){slant++;dirs.set(S,(dirs.get(S)||0)+1)}}
    if(r.dash&&!dash&&g.dashes>0&&g.state==='play'){let m=200;for(const h of[...g.hazards,...g.echoes,...(g.boss?[g.boss]:[])]){const q=h.dist(p.x,p.y,0);if(q<m)m=q}if(m<200)gaps.push(Math.max(0,m))}dash=r.dash;t+=r.dt},
  // kind: [value, how many cases]
  end(){const o={},N=turns.length,top=(m,c)=>[...m.values()].sort((a,b)=>b-a).slice(0,c).reduce((a,b)=>a+b,0);
    o.angle=[slant?top(dirs,16)/slant:0,slant];o.flip=[N?flips/N:0,N];o.frame=[n?top(dts,1)/n:0,n];
    let R=0;const mid=n?t/n:0;if(N>=MARKS.beat.n){const l=turns.slice(0,120);for(let P=Math.max(.06,mid*2.6);P<.4;P*=1.0015){let a=0,b=0;for(const x of l){const w=(x-l[0])/P*Math.PI*2;a+=Math.cos(w);b+=Math.sin(w)}R=Math.max(R,Math.hypot(a,b)/l.length)}}o.beat=[R,N];
    const mid2=l=>[...l].sort((a,b)=>a-b)[l.length>>1]||0,m=mid2(gaps),off=mid2(gaps.map(x=>Math.abs(x-m)));o.dash=[gaps.length?1/(1+off/6):0,gaps.length];
    return Object.fromEntries(Object.entries(o).map(([k,[v,c]])=>[k,[Math.round(v*1e4)/1e4,c]]))}}}
export const found=o=>Object.entries(MARKS).filter(([k,m])=>o&&o[k]&&o[k][1]>=m.n&&o[k][0]>=m.from).map(([k])=>[k,o[k][0]]);
// The highest value of a day is kept, one row for each kind of sign.
export async function note(db,pid,o,day){const l=found(o);if(l.length)await db.batch([...l.map(([k,v])=>db.prepare('INSERT INTO marks(pid,kind,day,val) VALUES(?,?,?,?) ON CONFLICT(pid,kind,day) DO UPDATE SET val=MAX(val,excluded.val)').bind(pid,k,day,v)),db.prepare('DELETE FROM marks WHERE day<?').bind(new Date(Date.parse(day)-KEEP*864e5).toISOString().slice(0,10))])}
