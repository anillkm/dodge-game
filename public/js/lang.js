// Language. Screens are written in English; this file swaps finished text for the Turkish wording in tr.js.
import {TR} from './tr.js';
let cur='en';export const lang=()=>cur;
const exact=new Map(),rules=[];
for(const[k,v]of TR){if(!k.includes('{}'))exact.set(k,v);else rules.push([new RegExp('^'+k.split('{}').map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('(.+?)')+'$'),v,k.length])}
rules.sort((a,b)=>b[2]-a[2]);
const num=s=>/^\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,'.'):/^\d+\.\d+$/.test(s)?s.replace('.',','):s,cache=new Map();
export function translate(s,strict){
  if(exact.has(s))return exact.get(s);if(cache.has(s))return cache.get(s);let o=null;
  if(/^[\d.,:%/+x\s-]*$/.test(s))o=s.replace(/\d{1,3}(,\d{3})+|\d+\.\d+/g,num);
  else for(const[r,v]of rules){const m=s.match(r);if(m){let i=0;o=v.replace(/\{(\d?)\}/g,(_,n)=>translate(m[n?+n:++i]));break}}
  if(o===null){if(strict)return null;o=s}if(cache.size>4000)cache.clear();cache.set(s,o);return o;
}
export const T=s=>cur==='tr'&&s?translate(String(s)):s;
export const fmt=n=>Math.floor(n||0).toLocaleString(cur==='tr'?'tr':'en');
const RAW='[data-raw],script,style,input,textarea';
function node(n){if(n.nodeType===3){const v=n.nodeValue,t=v.trim();if(!t||n.parentElement&&n.parentElement.closest(RAW))return;const o=translate(t.replace(/\s+/g,' '));if(o!==t){const w=v.replace(t,()=>o);if(w!==v)n.nodeValue=w}}
  else if(n.nodeType===1){for(const a of['aria-label','placeholder','title'])if(n.hasAttribute(a)&&!n.hasAttribute('data-raw')){const v=n.getAttribute(a),o=translate(v);if(o!==v)n.setAttribute(a,o)}if(!n.matches(RAW)||n.matches('input'))for(const c of n.childNodes)node(c)}}
const seen=typeof MutationObserver==='undefined'?null:new MutationObserver(l=>{for(const m of l)if(m.type==='childList')for(const n of m.addedNodes)n.isConnected&&node(n);else node(m.target)});
export const pick=v=>v==='en'||v==='tr'?v:(typeof navigator!=='undefined'&&(navigator.languages||[navigator.language||'']).map(x=>x.slice(0,2).toLowerCase()).find(x=>x==='tr'||x==='en'))||'en';
export function setLang(v){cur=pick(v);document.documentElement.lang=cur;seen.disconnect();if(cur==='tr'){node(document.body);seen.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label']})}}
