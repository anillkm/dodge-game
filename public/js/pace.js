// The record line: this run against your best one, at the same second. A best run leaves its score every five seconds on this device, nothing else.
// It only reads the score. The run, its record of steps and the server know nothing about it.
import {store,bestKey} from './store.js';
const KEY='echoskim.pace',CAP=240,A=Array.isArray;export const STEP=5,FULL=.25;
const load=()=>{try{const o=JSON.parse(localStorage.getItem(KEY));return o&&typeof o==='object'&&!A(o)?o:{}}catch(e){return{}}};
let key='',world=0,own=[],best=null,sec=-1,now=null;
// A curve belongs to one record: if that changed on another device, or the run began in another world, there is nothing to compare.
export function begin(k,w=0){key=k;world=w;own=[];sec=-1;now=null;const c=load()[k];best=c&&c.f>0&&c.f===store.best[k]&&c.w===w&&A(c.s)&&c.s.length&&c.s.every(Number.isFinite)?c.s:null}
export function at(t){if(!best||t<STEP||t>best.length*STEP)return null;const i=Math.floor(t/STEP),a=best[i-1],b=i<best.length?best[i]:a;return a+(b-a)*(t/STEP-i)}
// Every picture. {d: points ahead, p: -1..1 how far the bar goes} or null when there is nothing to compare.
export function look(t,score){
  if(own.length<CAP&&t>=(own.length+1)*STEP)own.push(Math.floor(score));
  const s=Math.floor(t);if(s!==sec){sec=s;const r=store.set.pace?at(t):null;now=r===null?null:{d:Math.round(score-r),p:Math.max(-1,Math.min(1,(score-r)/Math.max(1,r*FULL)))}}return now}
export function end(score,pb){if(!pb||!key)return;const o=load();if(own.length)o[key]={f:score,w:world,s:own};else delete o[key];
  for(const k of Object.keys(o))if(/^(daily|event):/.test(k)&&k!==key&&k!==bestKey('daily','')&&k!==bestKey('event',''))delete o[k]; // days and weeks that are over
  try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
