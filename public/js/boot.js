// Runs before the game: brings progress over from the old address, once per old save.
import {KEY,DEF,priceOf} from './defaults.js';
import {clean,merge,isFresh} from './save.js';
if(/\.github\.io$/.test(location.hostname)){location.replace('https://echoskim.pages.dev/')}
// Some browsers never finish unpacking, so nothing here may hold up the game.
const inTime=p=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),2500))]);
async function bring(){
const m=location.hash.match(/^#move=([dr])\.([\w-]+)$/);
if(m){
  history.replaceState(null,'',location.pathname+location.search);
  try{
    const bin=Uint8Array.from(atob(m[2].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    const txt=m[1]==='r'?new TextDecoder().decode(bin):await inTime(new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
    if(txt.length<2e6){
      const j=JSON.parse(txt);if(j&&j.v===1&&j.lid){
        const old=clean(j,DEF);let raw=null;try{raw=JSON.parse(localStorage.getItem(KEY))}catch(e){}const cur=clean(raw||{},DEF),tr=/^tr/i.test(navigator.language||'');
        const trusted=/^https:\/\/[\w-]+\.github\.io\//.test(document.referrer)||location.hostname==='localhost'||!document.referrer&&isFresh(cur);
        if(!cur.moved.includes(old.lid)&&!isFresh(old)|| !cur.moved.includes(old.lid)&&old.acct&&!cur.acct){
          if(trusted||confirm(tr?'Eski adresteki ilerlemen buraya eklensin mi?':'Bring your progress over from the old address?')){
            const next=raw&&!isFresh(cur)?merge(old,cur,priceOf):{...old,...(cur.acct&&!old.acct?{acct:cur.acct,nick:cur.nick}:cur.acct&&old.acct&&cur.acct.id!==old.acct.id?{alt:[{nick:cur.nick,acct:cur.acct}]}:{})};
            next.moved=[...new Set([...cur.moved,old.lid])];localStorage.setItem(KEY,JSON.stringify(next));sessionStorage.setItem('moved','1');
          }
        }
      }
    }
  }catch(e){console.warn('Transfer failed',e.message)}
}
}
const start=()=>import('./main.js').then(()=>{window.__up=1}).catch(e=>window.__fail?window.__fail(e):console.error(e));
bring().then(start,start);
