// Optional Google sign-in and cloud save. The session lives outside the save, so backups never contain it.
import {GOOGLE_CLIENT_ID} from './config.js';
import {store,save,replace,refresh,onSave,grant,catchUp} from './store.js';
import {DEF,priceOf} from './defaults.js';
import {clean,merge,counters,isFresh} from './save.js';
import {call} from './leaderboard.js';
import {MAKER} from './titles.js';
import {lang} from './lang.js';
const K='echoskim.google';let G=null,kept=null;try{kept=localStorage.getItem(K);G=JSON.parse(kept)}catch(e){}
const keep=()=>{const t=G?JSON.stringify(G):null;try{t?localStorage.setItem(K,t):localStorage.removeItem(K);kept=t}catch(e){}};
const access=(on,mk)=>{if(G){on?G.all=1:delete G.all;on&&mk?G.maker=1:delete G.maker}grant.on=!!(G&&G.s&&G.all);grant.maker=grant.on&&!!G.maker};access(G&&G.all,G&&G.maker);
export const signedIn=()=>!!(G&&G.s);export const state={busy:false,error:'',at:0,changed:null};
const identity=r=>{if(r.id){store.acct={id:r.id,s:G.s};store.nick=r.name}else if(!store.acct||store.acct.s)store.acct=null};
const body=()=>{const{acct,alt,nick,set,...o}=store;return{...o,v:1}};
let timer=0,running=null;
// Another tab may have signed in, signed out or saved to the account meanwhile. Only one tab talks to the account at a time.
function pull(){let t;try{t=localStorage.getItem(K)}catch(e){return}if(t===kept)return;try{G=JSON.parse(t)}catch(e){G=null}kept=t;access(G&&G.all,G&&G.maker)}
// A tab that the phone put to sleep may hold the lock, so the wait is short.
function alone(f){if(typeof navigator==='undefined'||!navigator.locks)return f();const c=new AbortController,t=setTimeout(()=>c.abort(),8000);let on=false;return navigator.locks.request('echoskim-account',{signal:c.signal},()=>{on=true;clearTimeout(t);return f()}).catch(()=>{clearTimeout(t);if(!on)return f()})}
const cloud=j=>clean(j,DEF),mine=()=>{catchUp();return JSON.parse(JSON.stringify(store))};
async function push(){
  for(let i=0;i<4;i++){const snap=counters(store),mt=store.mt,r=await call('/api/account/save',{auth:{s:G.s},rev:G.rev,save:body()});if(!G)return;
    if(!r.conflict){G.rev=r.rev;G.base=snap;G.dirty=store.mt!==mt;keep();state.at=Date.now();state.error='';return}
    const m=merge(cloud(r.save||{}),mine(),priceOf,G.base);G.rev=r.rev;replace(m);refresh();save(true);if(state.changed)state.changed()}
}
export function sync(){ // one at a time
  if(!signedIn())return Promise.resolve();if(running)return running;clearTimeout(timer);
  return running=alone(async()=>{try{pull();if(!signedIn())return;catchUp();const r=await call('/api/account/load',{auth:{s:G.s},rev:G.rev});if(!G)return;identity(r);if(grant.on!==!!r.all||grant.maker!==!!r.maker){access(r.all,r.maker);refresh();save(true);if(state.changed)state.changed()}
      if(!r.same&&r.save){const c=cloud(r.save);G.rev=r.rev;if(G.dirty)replace(merge(c,mine(),priceOf,G.base));else{catchUp();const{acct,alt,nick,set}=store;replace({...c,acct,alt,nick,set});G.base=counters(store)}refresh();save(true);if(state.changed)state.changed()}else if(!r.same)G.rev=r.rev||0;
      if(grant.maker&&!G.made){G.made=1;store.title=MAKER;save()} // the maker's title is put on once, and can be changed after that
      if(G.dirty||!G.base)await push();keep();state.at=Date.now();state.error=''}
    catch(e){if(e.status===401){G={last:{uid:G.uid,base:G.base}};access();keep();refresh();save(true);if(store.acct&&store.acct.s){store.acct=null;save(true)}if(state.changed)state.changed()}else state.error=e.message}}).finally(()=>{running=null});
}
onSave.fn=()=>{pull();if(!signedIn())return;if(!G.dirty){G.dirty=true;keep()}clearTimeout(timer);timer=setTimeout(sync,4000)};
if(typeof document!=='undefined'){addEventListener('storage',e=>{if(e.key===K)pull()});document.addEventListener('visibilitychange',()=>{if(signedIn()&&(document.hidden?G.dirty:Date.now()-state.at>6e4))sync()})}
let gis=null;const loadGis=()=>gis||(gis=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client?hl='+lang();s.onload=ok;s.onerror=()=>{gis=null;no(new Error('Google sign-in did not load. A content blocker may be stopping it.'))};document.head.append(s);setTimeout(()=>{if(!window.google){s.remove();s.onerror()}},12000)}));
// Draws Google's own button into el. done(conflict) runs after a successful sign-in.
export async function button(el,done,fail){
  try{const[{nonce}]=await Promise.all([call('/api/nonce',{}),loadGis()]);if(!el.isConnected)return;
    google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,nonce,ux_mode:'popup',auto_select:false,itp_support:true,callback:async r=>{try{done(await finish(r.credential,nonce))}catch(e){fail(e.message)}}});
    el.textContent='';google.accounts.id.renderButton(el,{type:'standard',theme:'filled_blue',size:'large',text:'signin_with',shape:'rectangular',width:280,locale:lang()})}
  catch(e){fail(e.message)}
}
export async function finish(credential,nonce){
  const r=await call('/api/google',{credential,nonce,auth:store.acct&&store.acct.key?store.acct:undefined}),last=G&&G.last&&G.last.uid===r.uid?G.last.base:null,dev=store.acct;
  G={s:r.s,uid:r.uid,rev:r.rev,base:null,dirty:true};access(r.all);keep();if(r.save)replace(isFresh(store)?{...cloud(r.save),set:store.set,moved:store.moved,alt:store.alt}:merge(cloud(r.save),mine(),priceOf,last));
  if(r.conflict){state.device=dev;store.acct={id:r.id,s:G.s};store.nick=r.name}else identity(r);
  refresh();save(true);if(state.changed)state.changed();sync();return r.conflict;
}
export async function choose(w){const r=await call('/api/account/choose',{auth:{s:G.s},device:state.device,keep:w});identity(r);state.device=null;save()}
const guest=()=>{const set=store.set;G=null;access();keep();replace({set,moved:store.moved});refresh();save(true);if(state.changed)state.changed()};
export async function signOut(){clearTimeout(timer);if(running)await running;if(G.dirty){await sync();if(G&&G.dirty)throw new Error(state.error||'Your latest progress is not saved yet. Try again in a moment.')}if(G&&G.s)await call('/api/account/out',{auth:{s:G.s}}).catch(()=>{});guest()}
export async function download(){const d=signedIn()?await call('/api/account/data',{auth:{s:G.s}}):{nickname:store.nick||null,progress:body()},a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...d,settingsOnThisDevice:store.set},null,1)],{type:'application/json'}));a.download='echoskim-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}
export async function remove(){if(signedIn())await call('/api/account/delete',{auth:{s:G.s},sure:'delete'});else if(store.acct)await call('/api/forget',{auth:store.acct});guest()}
