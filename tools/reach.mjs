// Asks real connections in Turkey (globalping.io, free, no account) whether an address opens. Usage: node tools/reach.mjs [host[/path] ...], or nothing for every address in config.js.
import {SITES} from '../public/js/config.js';
const API='https://api.globalping.io/v1/measurements',wait=ms=>new Promise(r=>setTimeout(r,ms));
const post=async b=>{for(let i=0;i<4;i++){const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json','user-agent':'echoskim-reach'},body:JSON.stringify(b)});if(r.ok)return(await r.json()).id;const t=await r.text();if(r.status===429){await wait(30000);continue}throw new Error(r.status+' '+t.slice(0,160))}throw new Error('limit')};
const get=async id=>{for(let i=0;i<40;i++){await wait(1500);const j=await(await fetch(API+'/'+id)).json();if(j.status!=='in-progress')return j}return{results:[]}};
// Known addresses that Turkish networks answer with instead of a blocked site.
const BLOCK=/^(195\.175\.254\.2|213\.14\.227\.50|::1|127\.|0\.0\.0\.0|85\.29\.|92\.45\.|95\.0\.)/;
export async function reach(target,n=40){
  const [host,...p]=target.split('/');const id=await post({type:'http',target:host,locations:[{country:'TR',tags:['eyeball-network'],limit:n}],measurementOptions:{protocol:'HTTPS',request:{method:'GET',path:'/'+p.join('/')}}});
  return(await get(id)).results.map(({probe:q,result:r})=>({net:q.network,asn:q.asn,city:q.city,ip:r.resolvedAddress||'',code:r.statusCode||0,server:(r.headers||{}).server||'',err:r.statusCode?'':String(r.rawOutput||'').replace(/\s+/g,' ').slice(0,90),blocked:BLOCK.test(r.resolvedAddress||'')}))}
// Does a public name server, asked from Turkey, give the real address?
export async function names(host,resolver,n=8){const id=await post({type:'dns',target:host,locations:[{country:'TR',tags:['eyeball-network'],limit:n}],measurementOptions:{resolver,query:{type:'A'}}});return(await get(id)).results.map(({probe:q,result:r})=>({asn:q.asn,ok:(r.answers||[]).some(a=>a.type==='A'&&!BLOCK.test(a.value))}))}
const NAME={9121:'Türk Telekom',47331:'Türk Telekom',34984:'Superonline (Turkcell)',16135:'Turkcell mobile',12735:'TurkNet',15897:'Vodafone',8386:'Vodafone',15924:'Vodafone',12978:'Millenicom',21245:'Medianova'},who=x=>`${NAME[x.asn]||x.net} AS${x.asn}`;
if(process.argv[1].endsWith('reach.mjs')){
  const own=!process.argv[2],list=own?SITES.map(s=>new URL(s.url).host):process.argv.slice(2),open={},seen={};let blind=0;
  for(const t of list){let l;try{l=await reach(t)}catch(e){blind++;console.log(`\n## ${t}: not measured (${e.message})`);continue}
    if(!l.length){blind++;console.log(`\n## ${t}: not measured (no answer)`);continue}
    const by={};for(const x of l){const k=who(x),ok=x.code>0&&x.code<500&&!x.blocked;(by[k]??=[0,0])[ok?0:1]++;seen[k]=1;if(ok)open[k]=1}
    console.log(`\n## ${t}: open for ${l.filter(x=>x.code&&!x.blocked).length} of ${l.length} connections`);for(const k in by)console.log(`   ${by[k][1]?by[k][0]?'PARTLY':'CLOSED':'open  '} ${k}: ${by[k][0]} open, ${by[k][1]} closed`);for(const x of l)if(!x.code||x.blocked)console.log(`      ${who(x)} in ${x.city}: address ${x.ip||'none'}, code ${x.code}, ${x.err}`);
    for(const d of['8.8.8.8','1.1.1.1','9.9.9.9'])try{const r=await names(t.split('/')[0],d);console.log(`   name server ${d}: right for ${r.filter(x=>x.ok).length} of ${r.length}`)}catch(e){console.log(`   name server ${d}: not measured`)}}
  const none=Object.keys(seen).filter(k=>!open[k]);console.log('\nmeasured networks:',Object.keys(seen).join(', ')||'none');for(const v of['Vodafone','Turkcell mobile'])if(!Object.keys(seen).some(k=>k.startsWith(v)))console.log(`not measured: ${v} (no measuring point there today)`);
  if(none.length)console.log(`::warning::No address opens on: ${none.join(', ')}`);
  if(own&&(blind===list.length||none.length&&SITES.length>1))process.exit(1)} // a failed run sends an e-mail, so somebody knows
