// Short messages in a room: a number from a fixed list, passed on and forgotten. Nobody can write a text of their own.
export const KINDS=16,GAP=2e3,SPAN=2e4,MOST=5;
const own=(o,k)=>Object.hasOwn(o,k);
// Whoever is still playing a round neither sends nor gets one.
const free=(s,id)=>s.phase!=='play'||!s.m.ids.includes(id)||own(s.m.out,id);
export function tell(core,id,n){
  const s=core.s,p=s.pl[id],mem=core.mem[id],now=core.io.now();if(typeof n!=='number'||!Number.isInteger(n)||n<0||n>=KINDS||!free(s,id))return false;
  const l=(mem.said||[]).filter(t=>now-t<SPAN);if(l.length>=MOST||l.length&&now-l[l.length-1]<GAP)return false;mem.said=[...l,now];
  const d=JSON.stringify({t:'say',slot:p.slot,n});for(const q of core.list())if(q.on&&free(s,q.id)&&!(p.nb||[]).includes(q.acc))core.io.send(q.id,d);return true}
