// Cloudflare refuses a worker that draws random numbers, sets timers or asks the network while it is being loaded. Node would not mind, so this test does.
import assert from 'node:assert/strict';
const bad=[],ban=(o,k,n=k)=>{const f=o[k];Object.defineProperty(o,k,{configurable:true,writable:true,value:function(...a){const s=new Error().stack.split('\n').slice(2).find(l=>/\/(worker|public)\//.test(l));if(s)bad.push(n+s.trim().replace(/^at/,'').replace(/file:\/\/.*\/(worker|public)\//,'$1/'));return f.apply(this,a)}})};
ban(globalThis,'setTimeout');ban(globalThis,'setInterval');ban(globalThis,'fetch');ban(Math,'random','Math.random');
const C=Object.getPrototypeOf(crypto);ban(C,'getRandomValues');ban(C,'randomUUID');for(const k of['digest','importKey','sign','generateKey','encrypt'])ban(Object.getPrototypeOf(crypto.subtle),k,'subtle.'+k);
for(const f of['index.js','rooms.js']){const m=await import('../worker/'+f);if(f==='rooms.js')for(const[k,v]of Object.entries(m))assert.ok(typeof v==='function'||v&&typeof v.fetch==='function',`${f} gives out ${k}, which Cloudflare refuses`)}
assert.deepEqual(bad,[],'not allowed while loading');console.log('the worker loads without side effects');
