// The tape of a run: every picture's length, the steering and the cards, in two or three bytes a picture. It holds nothing but the play itself.
// The game rounds what it gets to what the tape can hold BEFORE it uses it, so playing the tape again gives the same run to the last point.
const U=6000,BE=1024; // a picture's length in 1/6000 s, the music's beat in 1/1024
const LIM=3e6; // bytes: more than two hours of play
export class Tape{
  constructor(){this.b=new Uint8Array(1<<14);this.n=0;this.carry=0;this.dt=-1;this.mx=this.my=0;this.tx=this.ty=-1;this.beat=0;this.full=false;this.back=false}
  put(v){if(this.n===this.b.length){if(this.n>=LIM){this.full=true;return}const b=new Uint8Array(this.n*2);b.set(this.b);this.b=b}this.b[this.n++]=v}
  num(v){while(v>127){this.put(v&127|128);v=Math.floor(v/128)}this.put(v)}
  int(v){this.num(v<0?-v*2-1:v*2)}
  // What the player did in this picture, rounded. beat: where the music is, or null.
  frame(dt,i,beat){
    const back=!!i.onDash&&i.source!=='mouse';if(back!==this.back){this.back=back;this.event(4,back?1:0)}const q=dt*U+this.carry,d=Math.max(0,Math.round(q));this.carry=q-d;let f=(i.dash?1:0)|(i.focus?2:0);const r={dt:d/U,mx:0,my:0,focus:!!i.focus,dash:!!i.dash,target:null,onDash:null,beat:null};if(back)r.onDash=p=>{if(r.target)r.target={x:p.x,y:p.y};i.onDash(p)};
    const mx=Math.round(Math.max(-1,Math.min(1,i.mx||0))*120),my=Math.round(Math.max(-1,Math.min(1,i.my||0))*120),T=i.target,tx=T?Math.round(Math.max(-500,Math.min(1300,T.x))*8)+4000:0,ty=T?Math.round(Math.max(-500,Math.min(1300,T.y))*8)+4000:0;
    const mv=mx!==this.mx||my!==this.my,tg=!!T&&(tx!==this.tx||ty!==this.ty),bq=beat==null?null:Math.round(beat*BE);if(mv)f|=4;if(T)f|=8;if(tg)f|=16;if(bq!==null)f|=32;if(d!==this.dt)f|=64;
    this.put(f);if(d!==this.dt){this.num(d);this.dt=d}if(mv){this.put(mx+128);this.put(my+128);this.mx=mx;this.my=my}if(tg){this.num(tx);this.num(ty);this.tx=tx;this.ty=ty}if(bq!==null){this.int(bq-this.beat);this.beat=bq;r.beat=bq/BE}
    r.mx=mx/120;r.my=my/120;if(T)r.target={x:(tx-4000)/8,y:(ty-4000)/8};return r}
  // Something that is no picture: 0 a card, 1 the hour of death, 2 a second life, 4 a dash lets go of the finger's target.
  event(k,v=0){this.put(128|k);this.num(v)}
  bytes(){return this.b.slice(0,this.n)}
}
// The tape of an online round. The attacks follow the clock of the room there, so it also holds how many steps every picture made, and when a message of the room arrived (which one, never what it said: the room knows that).
// 5 steps of the pictures that follow, plus one (0: the round has not begun), 6 steps the last picture really made, 7 damage done together, by its tick, 8 the next attack is called, by its number, 9 an attack of the boss, by its number, 10 where the boss stands, 11 where the partner of the bond was: ticks since the last one, then the place in 1/80.
export class NetTape extends Tape{
  constructor(){super();this.st=-1;this.bx=this.by=0}
  // raw: how long the last picture took. n: see 5. boss: [x, y] in eighths, or null.
  pic(raw,i,n,boss){if(n!==this.st){this.event(5,n);this.st=n}if(boss){const z=v=>v<0?-v*2-1:v*2,x=z(boss[0]-this.bx),y=z(boss[1]-this.by);this.event(10,x<64&&y<64?x*64+y:4096+x*16384+y);this.bx=boss[0];this.by=boss[1]}return this.frame(Math.min(raw,.25),i,null)}
}
export const spot=(v,at)=>{const u=z=>z%2?-(z+1)/2:z/2,w=v<4096?[v>>6,v&63]:[Math.floor((v-4096)/16384),(v-4096)%16384];return[at[0]+u(w[0]),at[1]+u(w[1])]};
export const place=(d,x,y)=>(d*65536+x)*65536+y,unplace=v=>[Math.floor(v/4294967296),Math.floor(v/65536)%65536,v%65536];
// Reads a tape: calls frame(r) and event(k,v) in order. Throws on anything that no tape looks like. top: the highest event this kind of tape may hold.
export function read(b,frame,event,top=2){
  let p=0,dt=-1,mx=0,my=0,tx=0,ty=0,beat=0,back=false;const get=()=>{if(p>=b.length)throw new Error('tape');return b[p++]},num=()=>{let v=0,m=1,x;do{x=get();v+=(x&127)*m;m*=128;if(m>4398046511104)throw new Error('tape')}while(x>127);return v};
  while(p<b.length){const f=get();if(f&128){const k=f&127,v=num();if(k===4)back=v===1;else if(k>top||k===3)throw new Error('tape');else if(event(k,v)===false)return;continue}
    if(f&64)dt=num();if(dt<0||dt>100000)throw new Error('tape');if(f&4){mx=get()-128;my=get()-128;if(Math.abs(mx)>120||Math.abs(my)>120)throw new Error('tape')}if(f&16){tx=num();ty=num();if(tx>14400||ty>14400)throw new Error('tape')}let q=null;if(f&32){const v=num();beat+=v%2?-(v+1)/2:v/2;q=beat/BE}
    const r={dt:dt/U,mx:mx/120,my:my/120,focus:!!(f&2),dash:!!(f&1),target:f&8?{x:(tx-4000)/8,y:(ty-4000)/8}:null,onDash:null,beat:q};if(back)r.onDash=p=>{if(r.target)r.target={x:p.x,y:p.y}};if(frame(r)===false)return}
}
const through=async(b,S)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
// For the way to the server: packed where the browser can, as text. The first letter says which.
export async function pack(b){let k='r',z=b;try{if(typeof CompressionStream==='function'){z=await through(b,new CompressionStream('deflate-raw'));k='d'}}catch(e){z=b;k='r'}let s='';for(let i=0;i<z.length;i+=8192)s+=String.fromCharCode.apply(null,z.subarray(i,i+8192));return k+btoa(s)}
export async function unpack(s){if(typeof s!=='string'||!/^[rd][A-Za-z0-9+/]+=*$/.test(s))throw new Error('tape');const z=Uint8Array.from(atob(s.slice(1)),c=>c.charCodeAt(0));if(s[0]==='r')return z;
  const r=new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),l=[];let n=0;for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>LIM){await r.cancel();throw new Error('tape')}l.push(value)}const o=new Uint8Array(n);n=0;for(const x of l){o.set(x,n);n+=x.length}return o}
