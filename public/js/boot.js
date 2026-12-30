// Runs before the game: brings progress over from the old address, once per old save.
import {KEY,DEF,priceOf} from './defaults.js';
import {clean,merge,isFresh} from './save.js';
import {SITES,SITE,MOVED} from './config.js';
import {installed} from './app.js';
import {linkTo,pickUp} from './move.js';
const tr=/^tr/i.test(navigator.language||''),OURS=[/^https:\/\/[\w-]+\.github\.io\//,/^http:\/\/localhost(:\d+)?\//],known=u=>SITES.some(s=>u.startsWith(s.url))||OURS[0].test(u)||location.hostname==='localhost'&&OURS[1].test(u);
// Some browsers never finish unpacking, so nothing here may hold up the game.
const inTime=p=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),2500))]);
// Adds a save from another address to the one here. The better of both stays, nothing is overwritten by less.
// Someone else's link must not slip a save in unasked, so only our own addresses and empty devices skip the question.
function add(j,again){
  const old=clean(j,DEF);let raw=null;try{raw=JSON.parse(localStorage.getItem(KEY))}catch(e){}const cur=clean(raw||{},DEF);
  if(isFresh(old)&&!(old.acct&&!cur.acct)||cur.moved.includes(old.lid)&&!again)return false;
  if(!(known(document.referrer)||!document.referrer&&isFresh(cur))&&!confirm(tr?'Diğer adresteki ilerlemen buraya eklensin mi?':'Bring your progress over from the other address?'))return false;
  const next=raw&&!isFresh(cur)?merge(old,cur,priceOf):{...old,...(cur.acct&&!old.acct?{acct:cur.acct,nick:cur.nick}:cur.acct&&old.acct&&cur.acct.id!==old.acct.id?{alt:[{nick:cur.nick,acct:cur.acct}]}:{})};
  next.moved=[...new Set([...cur.moved,old.lid])];localStorage.setItem(KEY,JSON.stringify(next));sessionStorage.setItem('moved','1');return true}
// Everything else the browser keeps: it only fills gaps. Runs that wait for a connection are put together.
function rest(o){for(const k in o){if(k===KEY||!/^(echoskim\.[a-z]+|decree)$/.test(k)||typeof o[k]!=='string')continue;const here=localStorage.getItem(k);if(here===null)localStorage.setItem(k,o[k]);else if(k==='echoskim.waiting')try{localStorage.setItem(k,JSON.stringify([...JSON.parse(here),...JSON.parse(o[k])].slice(-12)))}catch(e){}}}
// This address sends its players on, and their progress with them. An installed app stays: it opens from its own copy and finds the server another way.
async function leave(){
  const me=SITES.find(s=>s.url===location.origin+'/');if(!MOVED||!me||!me.old||installed()||/[?&]stay\b/.test(location.search)||location.hash)return false;
  for(const s of SITES.filter(s=>!s.old))try{
    const c=new AbortController(),t=setTimeout(()=>c.abort(),3000);try{if((await(await fetch(s.url+'where.json',{signal:c.signal,cache:'no-store'})).json()).echoskim!==1)continue}finally{clearTimeout(t)}
    location.replace(await linkTo(s.url));return true}catch(e){}
  return false}
async function bring(){
const c=location.hash.match(/^#m=([a-f0-9]{32})\.([\w-]{43})$/);
if(c){
  history.replaceState(null,'',location.pathname+location.search);
  try{const o=await Promise.race([pickUp(c[1],c[2]),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),15000))]),j=JSON.parse(o[KEY]);if(j&&j.v===1&&add(j,true))rest(o)}catch(e){sessionStorage.setItem('moved','0');console.warn('Transfer failed',e.message)}
}
const m=location.hash.match(/^#move=([dr])\.([\w-]+)$/);
if(m){
  history.replaceState(null,'',location.pathname+location.search);
  try{
    const bin=Uint8Array.from(atob(m[2].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    const txt=m[1]==='r'?new TextDecoder().decode(bin):await inTime(new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
    if(txt.length<2e6){
      const j=JSON.parse(txt);if(j&&j.v===1&&j.lid){
        add(j);
      }
    }
  }catch(e){console.warn('Transfer failed',e.message)}
}
}
const start=()=>import('./main.js').then(()=>{window.__up=1}).catch(e=>window.__fail?window.__fail(e):console.error(e));
leave().then(gone=>{if(gone){window.__up=1;return}return bring().then(start,start)},()=>bring().then(start,start));
