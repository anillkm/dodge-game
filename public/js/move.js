// Takes everything this browser keeps for the game to another of its addresses. A browser gives every address a drawer of its own, so a plain link would lose it.
// The packet is locked here. The server only holds it, for ten minutes and one pick-up; the key travels in the part of the link that is never sent.
import {KEY} from './defaults.js';
import {ask} from './route.js';
const SKIP=['echoskim.seat','echoskim.path','echoskim.sites','echoskim.moved'],hex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const mine=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if((k.startsWith('echoskim.')||k==='decree')&&!SKIP.includes(k))o[k]=localStorage.getItem(k)}return o};
// The link that carries it, or the plain address when there is nothing to carry. Fails if the packet could not be left on the server.
export async function linkTo(site,search=location.search){
  const o=mine(),to=site+search;let j=null;try{j=JSON.parse(o[KEY])}catch(e){}if(!j||j.v!==1)return to;
  if(!j.lid){j.lid=hex(12);localStorage.setItem(KEY,o[KEY]=JSON.stringify(j))}
  const id=hex(16),raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);
  const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(o)))),all=new Uint8Array(12+c.length);all.set(iv);all.set(c,12);
  const{r}=await ask('/api/move',{id,data:b64(all)});if(!r.ok)throw new Error('refused');return to+'#m='+id+'.'+b64(raw)}
export async function pickUp(id,key){
  const{r,j}=await ask('/api/move/take',{id});if(!r.ok)throw new Error(j.error||'gone');const u=un64(j.data),k=await crypto.subtle.importKey('raw',un64(key),'AES-GCM',false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},k,u.subarray(12))))}
