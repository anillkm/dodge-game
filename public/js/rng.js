export function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
export function makeRng(seed){
  let a=(typeof seed==='string'?hash(seed):seed)>>>0;
  const f=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.range=(lo,hi)=>lo+f()*(hi-lo);
  f.int=(lo,hi)=>Math.floor(lo+f()*(hi-lo+1));
  f.pick=a=>a[Math.floor(f()*a.length)];
  f.sign=()=>f()<.5?-1:1;
  f.shuffle=arr=>{const b=arr.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(f()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
  return f;
}
