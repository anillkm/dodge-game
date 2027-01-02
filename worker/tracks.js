// One way through the Daily Challenge counts once. Its seed is the same for everybody, so runs are told apart by where the dot was, not by what came out.
// Kept: for each day one text with the rough way of every ranked run, a place a second, without any player in it; it is gone after three days.
export const tables=['CREATE TABLE IF NOT EXISTS tracks(day TEXT PRIMARY KEY,v TEXT NOT NULL)'];
export const SAME=24,PART=.85,MAX=15e5; // seconds on the move side by side, their share of the way both lasted, letters a day
const TAG=12,CELL=4; // a cell is 13 steps of the arena wide
// path: what the judge saw, ten places a second, wave by wave. Every wave begins anew, so a wave that ends a moment sooner shifts nothing.
export function track(path){
  const b=atob(path.p);let at=0;const l=[];for(const n of path.w){let s='';for(let i=0;i<n;i+=10){const k=(at+i)*2;s+=String.fromCharCode(48+Math.min(63,b.charCodeAt(k)/CELL|0),48+Math.min(63,b.charCodeAt(k+1)/CELL|0))}at+=n;l.push(s)}return l.join(' ')}
// Standing still says nothing about who played, so only seconds in which the dot went somewhere are compared.
// Somebody who races the ghost of the first place stays near it for a while, so nearly the whole way has to be the same, not a part of it.
export function alike(a,b){
  const A=a.split(' '),B=b.split(' ');let same=0,all=0;for(let w=0;w<A.length&&w<B.length;w++){const x=A[w],y=B[w],n=Math.min(x.length,y.length);
    for(let i=2;i<n;i+=2){const u=x.charCodeAt(i),v=x.charCodeAt(i+1);if(Math.abs(u-x.charCodeAt(i-2))<2&&Math.abs(v-x.charCodeAt(i-1))<2)continue;
      all++;if(Math.abs(u-y.charCodeAt(i))<2&&Math.abs(v-y.charCodeAt(i+1))<2)same++;else if(all>200&&same<all*.5)return false}}return same>=SAME&&same>=all*PART}
// Writes the run down and looks at all that came before it, in one statement, so two copies at the same moment cannot both be first. The same ticket may ask again.
export async function copied(db,day,id,path){
  const t=track(path);if(t.length<SAME*2)return false;const tag=id.slice(0,TAG),r=await db.prepare("INSERT INTO tracks(day,v) VALUES(?1,?2) ON CONFLICT(day) DO UPDATE SET v=CASE WHEN instr(v,?3)>0 THEN v ELSE substr(v||excluded.v,-?4) END RETURNING v").bind(day,'\n'+tag+t,'\n'+tag,MAX).first();
  if(r.v==='\n'+tag+t)await tidy(db,new Date(Date.parse(day)-2*864e5).toISOString().slice(0,10)); // the first run of a day clears the old ones
  for(const l of r.v.split('\n')){if(l.startsWith(tag))break;if(l.length>TAG&&alike(t,l.slice(TAG)))return true}return false}
export const tidy=(db,day)=>db.prepare('DELETE FROM tracks WHERE day<?').bind(day);
