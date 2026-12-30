// A small stand-in for Durable Objects and their sleeping WebSockets, for tests and the local server.
export function fakeDO(classes){
  const D={broken:false,delay:null,req:(u,h)=>({url:u,method:'GET',headers:new Headers(h)})};const jobs=new Set(),later=f=>{const p=new Promise(r=>{const go=()=>{jobs.delete(p);try{f()}catch(e){console.error(e)}r()};const ms=D.delay?D.delay():0;ms?setTimeout(go,ms):queueMicrotask(go)});jobs.add(p)};
  D.idle=async()=>{for(let i=0;i<6;i++){await Promise.all([...jobs]);await new Promise(r=>setImmediate(r))}};
  class Sock{constructor(){this.readyState=1;this.l={message:[],close:[]};this.q=[]}accept(){this.on=1;for(const d of this.q.splice(0))this.fire('message',{data:d})}addEventListener(t,f){this.l[t]?.push(f)}fire(t,e){for(const f of this.l[t])f(e)}
    send(d){if(this.readyState!==1)throw new Error('closed');if(typeof d!=='string'){const u=new Uint8Array(d.buffer||d,d.byteOffset||0,d.byteLength);d=u.slice().buffer}const o=this.peer;later(()=>{if(o.owner)return o.owner.msg(o,d);o.on?o.fire('message',{data:d}):o.q.push(d)})}
    close(c=1000,r=''){if(this.readyState===3)return;this.readyState=3;const o=this.peer;later(()=>{if(o.readyState===3)return;o.readyState=3;o.owner?o.owner.bye(o,c,r):o.fire('close',{code:c,reason:r})})}
    serializeAttachment(a){const s=JSON.stringify(a);if(s.length>2048)throw new Error('attachment too large');this.a=s}deserializeAttachment(){return this.a?JSON.parse(this.a):null}}
  globalThis.WebSocketPair=class{constructor(){const a=new Sock(),b=new Sock();a.peer=b;b.peer=a;this[0]=a;this[1]=b}};globalThis.WebSocketRequestResponsePair=class{constructor(a,b){this.a=a;this.b=b}};
  const Real=globalThis.Response;if(!Real.fake){globalThis.Response=class extends Real{constructor(b,o={}){if(o.status===101){super(null,{headers:o.headers});Object.defineProperty(this,'status',{value:101});this.webSocket=o.webSocket}else super(b,o)}static json(o,i){return new Response(JSON.stringify(o),i)}};globalThis.Response.fake=1}
  D.ns=name=>{const all=new Map();return{idFromName:n=>n,get:n=>({fetch:async(u,i)=>{
    if(D.broken)throw new Error('Exceeded allowed volume of requests in Durable Objects free tier.');let o=all.get(n);
    if(!o){let auto=null,ready=null,al=null;const socks=[],kv=new Map();const ctx={blockConcurrencyWhile:f=>ready=f(),acceptWebSocket:(w,tags=[])=>{w.tags=tags;w.owner=own;socks.push(w)},getWebSockets:t=>socks.filter(w=>!t||w.tags.includes(t)),setWebSocketAutoResponse:p=>auto=p,storage:{get:async k=>kv.has(k)?JSON.parse(kv.get(k)):undefined,put:async(k,v)=>{kv.set(k,JSON.stringify(v))},deleteAll:async()=>{kv.clear()},setAlarm:async t=>{clearTimeout(al);al=setTimeout(()=>o.alarm&&o.alarm(),Math.max(0,t-Date.now()));al.unref&&al.unref()},deleteAlarm:async()=>clearTimeout(al)}};
      const own={msg:(w,d)=>auto&&d===auto.a?w.send(auto.b):o.webSocketMessage(w,d),bye:(w,c,r)=>{o.webSocketClose(w,c,r,true);const i=socks.indexOf(w);if(i>=0)socks.splice(i,1)}};o=new classes[name](ctx,{});all.set(n,o);await ready}
    const r=typeof u==='string'?new Request(u,i):{url:u.url,method:u.method,headers:u.headers,json:()=>u.json()};return o.fetch(r)}})}};
  return D}
