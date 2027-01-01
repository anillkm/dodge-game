// A stand-in for a WebSocket made of plain HTTPS requests, for networks that block live connections. The room cannot tell the difference.
// Every message has a number and is repeated until the other side has confirmed it, so a dropped request loses nothing.
const b64=u=>{let s='';for(const x of new Uint8Array(u))s+=String.fromCharCode(x);return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,wait=ms=>new Promise(r=>setTimeout(r,ms)),GAP=300;
export class Line{
  constructor(way,path,hello){this.way=way;this.readyState=0;this.poll=true;this.q=[];this.got=0;this.n=0;this.sent=0;this.start(path,hello)}
  async ask(b,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(this.way+'/api/online/poll',{method:'POST',body:JSON.stringify(b),signal:c.signal}),j=await r.json();if(!r.ok||j.relay)throw Object.assign(new Error(j.error||'lost'),{status:j.relay?0:r.status});return j}finally{clearTimeout(t)}}
  async start(open,hello){try{const j=await this.ask({open,hello},9000);if(this.readyState===3)return;this.s=j.s;this.readyState=1;this.onopen&&this.onopen();this.take(j);this.turn()}catch(e){this.end(1006)}}
  take(j){for(const[k,m]of j.m||[])if(k>this.got){this.got=k;if(this.onmessage)this.onmessage({data:typeof m==='string'?m:un64(m.b)});if(this.readyState===3)return}if(j.x)this.end(j.x);this.w=j.w||0}
  send(d){if(this.readyState!==1)return;const live=typeof d!=='string'&&new Uint8Array(d.buffer||d)[0]===1;this.q.push(typeof d==='string'?d:{b:b64(d.buffer||d)});if(!live)this.up();else if(!this.t)this.t=setTimeout(()=>{this.t=0;this.up()},Math.max(0,GAP-(performance.now()-this.sent)))}
  // The same request again until it is through, or until the line counts as broken.
  async sure(b,ms){for(let i=0;;i++)try{const j=await this.ask(b,ms);if(this.readyState===1)this.take(j);return true}catch(e){if(this.readyState!==1)return false;if(e.status||i>3){this.end(1006);return false}await wait([200,600,1200,2000][i]);b.a=this.got;ms=Math.min(ms,6000)}}
  // As much as fits into one request: the server takes no big ones.
  some(){let n=0,k=0;while(k<this.q.length&&k<150&&(n+=typeof this.q[k]==='string'?JSON.stringify(this.q[k]).length:30)<14500||!k)k++;return this.q.splice(0,k)}
  // What the player says: one request at a time, answered at once.
  async up(){if(this.busy||this.readyState!==1)return;this.busy=true;while(this.q.length&&this.readyState===1){this.sent=performance.now();if(!await this.sure({s:this.s,n:++this.n,a:this.got,q:this.some()},6000))break;const w=GAP-(performance.now()-this.sent);if(this.q.length&&w>0&&this.q.every(m=>m.b&&m.b.startsWith('AQ')))await wait(w)}this.busy=false}
  // What the room says: one request that waits until there is something to tell.
  async turn(){while(this.readyState===1){if(!await this.sure({s:this.s,n:0,a:this.got,q:[]},26000))return;if(this.w)await wait(this.w)}}
  end(code){if(this.readyState===3)return;this.readyState=3;clearTimeout(this.t);this.onclose&&this.onclose({code})}
  close(){if(this.readyState===3)return;const live=this.readyState===1;this.readyState=3;clearTimeout(this.t);
    if(live)fetch(this.way+'/api/online/poll',{method:'POST',keepalive:true,body:JSON.stringify({s:this.s,n:this.n+1,a:this.got,q:this.q,bye:1})}).catch(()=>{});this.onclose&&this.onclose({code:1000})}
}
