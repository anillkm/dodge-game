// How many people have the game open, how many play online, and the list of open rooms. One object ("crowd") that sleeps between messages.
// Nothing here is a guess: a page is counted while its line answers, a player while their room says so, and one device counts once.
// It must never cost the rooms their share of the free plan. Every request is counted, and near the limit first the counter slows down, then it rests until tomorrow.
const J=JSON.stringify;
export const BUDGET=30000,LEVELS=[.6,1]; // of the 100,000 requests a day that the free plan allows
const DEAD=80e3,ROOM=3e5,PER=8,MAX=60; // a page signs every 45 seconds, a room every two minutes; at most 8 pages behind one address count
export class CrowdCore{
  // io: now, socks() -> [{get,set,send,close,seen}], put(key,value), del(key), wake(ms|null), later(ms,f)
  constructor(io,saved={}){this.io=io;this.rooms=new Map();this.polls=new Map();this.b={day:0,n:0};this.last='';this.saidAt=0;this.listAt=0;
    for(const[k,v]of Object.entries(saved)){if(k==='b')this.b=v;else if(k.startsWith('r:'))this.rooms.set(k.slice(2),v);else if(k.startsWith('p:'))this.polls.set(k.slice(2),v)}}
  spend(n){const d=Math.floor(this.io.now()/864e5);if(this.b.day!==d)this.b={day:d,n:0};this.b.n+=n;return this.level}
  get level(){const q=this.b.day===Math.floor(this.io.now()/864e5)?this.b.n/BUDGET:0;return q>=LEVELS[1]?2:q>=LEVELS[0]?1:0}
  get wait(){return[60,180,3600][this.level]} // seconds until a page without a live line asks again
  count(){
    const now=this.io.now(),ip=new Map(),all=new Set(),on=new Set(),add=(d,w)=>{if(all.has(d))return;const s=ip.get(w)||ip.set(w,new Set()).get(w);if(s.size>=PER)return;s.add(d);all.add(d)};
    for(const s of this.io.socks()){const a=s.get();if(now-Math.max(a.at,s.seen())<DEAD)add(a.d,a.w)}for(const[d,p]of this.polls)if(now-p.at<p.for)add(d,p.w);
    for(const r of this.rooms.values())if(now-r.at<ROOM)for(const d of r.who){on.add(d);all.add(d)}
    return{n:all.size,on:on.size}}
  now(){return{t:'now',...(this.level>1?{n:null,on:null}:this.count())}}
  // The rooms anybody may see. The ones you can enter first, the fuller the better. Never a private one, never more than a name, what is played and who may come in.
  list(){const now=this.io.now(),q=r=>(r.f?0:2)+(r.ph==='lobby'?1:0);return[...this.rooms.values()].filter(r=>r.v!=='private'&&r.p>0&&now-r.at<ROOM).sort((a,b)=>q(b)-q(a)||b.p-a.p||(a.c<b.c?-1:1)).slice(0,MAX).map(({at,who,v,...r})=>r)}
  // ---- telling everybody, never more often than needed ----
  announce(){if(this.t1)return;const gap=[4e3,3e4,6e5][this.level];this.t1=this.io.later(Math.max(300,this.saidAt+gap-this.io.now()),()=>{this.t1=null;const m=J(this.now());if(m===this.last)return;this.last=m;this.saidAt=this.io.now();for(const s of this.io.socks())s.send(m)})}
  show(){if(this.t2)return;const gap=[1500,1e4,6e4][this.level];this.t2=this.io.later(Math.max(200,this.listAt+gap-this.io.now()),()=>{this.t2=null;this.listAt=this.io.now();const m=J({t:'list',l:this.list()});for(const s of this.io.socks())if(s.get().see)s.send(m)})}
  plan(){if(this.io.socks().length||this.polls.size||this.rooms.size){const gap=[35e3,12e4,6e5][this.level],now=this.io.now();if(this.due&&this.due>now)return;this.due=now+gap;this.io.wake(this.due)}}
  tick(){
    this.due=0;this.spend(1);const now=this.io.now();for(const[d,p]of this.polls)if(now-p.at>=p.for){this.polls.delete(d);this.io.del('p:'+d)}
    for(const[c,r]of this.rooms)if(now-r.at>=ROOM){this.rooms.delete(c);this.io.del('r:'+c);this.show()}
    for(const s of this.io.socks())if(now-Math.max(s.get().at,s.seen())>=DEAD*3)s.close(1000);
    this.io.put('b',this.b);this.announce();this.plan()}
  // ---- pages ----
  join(s){if(this.spend(2)>1){s.send(J({t:'rest',w:3600}));s.send(J({t:'now',n:null,on:null}));s.close(4010);return}s.send(J(this.now()));this.announce();this.plan()}
  left(){this.announce()}
  text(s,raw){this.spend(.05);let b;try{b=JSON.parse(raw)}catch(e){return}if(!b||b.t!=='see')return;const a=s.get();s.set({...a,see:b.v?1:0});if(b.v)s.send(J({t:'list',l:this.list()}))}
  here(d,w,b){
    this.spend(2);const now=this.io.now();if(b.bye){if(this.polls.delete(d)){this.io.del('p:'+d);this.announce()}return{}}
    const wait=b.see?[10,30,60][this.level]:this.wait;if(this.level<2){const o={at:now,w,for:Math.min(this.wait,300)*1000+4e4},old=this.polls.get(d);this.polls.set(d,o);if(!old||now-old.kept>3e4){o.kept=now;this.io.put('p:'+d,o)}else o.kept=old.kept;if(!old)this.announce();this.plan()}
    const c=this.now();return{n:c.n,on:c.on,w:wait,...(b.see?{l:this.list()}:{})}}
  // ---- rooms report themselves; nobody else can ----
  room(r){
    this.spend(1);const old=this.rooms.get(r.c);if(r.gone||!r.p){if(!old)return;this.rooms.delete(r.c);this.io.del('r:'+r.c)}else{r.at=this.io.now();this.rooms.set(r.c,r);this.io.put('r:'+r.c,r)}
    this.announce();this.plan();const f=x=>x&&x.v!=='private'?J([x.n,x.ti,x.k,x.m,x.d,x.p,x.cap,x.ph,x.l,x.f]):'';if(f(old)!==f(r.gone||!r.p?null:r))this.show()}
}
// A password is kept only as a salted hash, and only as long as the room lives.
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
export const goodPw=p=>typeof p==='string'&&p.trim().length>=4&&p.length<=20;
export async function seal(pw,salt=hex(crypto.getRandomValues(new Uint8Array(16)))){
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.trim().normalize('NFKC')),'PBKDF2',false,['deriveBits']);return{salt,hash:hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:60000},k,256))}}
export async function fits(pw,o){if(!goodPw(pw)||!o)return false;const{hash}=await seal(pw,o.salt);let d=hash.length^o.hash.length;for(let i=0;i<hash.length;i++)d|=hash.charCodeAt(i)^o.hash.charCodeAt(i);return d===0}
