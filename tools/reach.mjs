// Asks real connections in Turkey (globalping.io, free, no account) whether an address opens. Usage: node tools/reach.mjs host[/path] ...
const API='https://api.globalping.io/v1/measurements',wait=ms=>new Promise(r=>setTimeout(r,ms));
const post=async b=>{for(let i=0;i<4;i++){const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json','user-agent':'echoskim-reach'},body:JSON.stringify(b)});if(r.ok)return(await r.json()).id;const t=await r.text();if(r.status===429){await wait(30000);continue}throw new Error(r.status+' '+t.slice(0,160))}throw new Error('limit')};
const get=async id=>{for(let i=0;i<40;i++){await wait(1500);const j=await(await fetch(API+'/'+id)).json();if(j.status!=='in-progress')return j}return{results:[]}};
// Known addresses that Turkish networks answer with instead of a blocked site.
const BLOCK=/^(195\.175\.254\.2|213\.14\.227\.50|::1|127\.|0\.0\.0\.0|85\.29\.|92\.45\.|95\.0\.)/;
export async function reach(target,n=40){
  const [host,...p]=target.split('/');const id=await post({type:'http',target:host,locations:[{country:'TR',tags:['eyeball-network'],limit:n}],measurementOptions:{protocol:'HTTPS',request:{method:'GET',path:'/'+p.join('/')}}});
  return(await get(id)).results.map(({probe:q,result:r})=>({net:q.network,asn:q.asn,city:q.city,ip:r.resolvedAddress||'',code:r.statusCode||0,server:(r.headers||{}).server||'',err:r.statusCode?'':String(r.rawOutput||'').replace(/\s+/g,' ').slice(0,90),blocked:BLOCK.test(r.resolvedAddress||'')}))}
if(process.argv[1].endsWith('reach.mjs')){
  const nets={};for(const t of process.argv.slice(2)){let l;try{l=await reach(t)}catch(e){console.log('\n## '+t+': '+e.message);continue}
    const ok=l.filter(x=>x.code&&!x.blocked);console.log(`\n## ${t}: ${ok.length}/${l.length} open`);for(const x of l){nets[x.asn]=x.net;if(!x.code||x.blocked)console.log(`   CLOSED AS${x.asn} ${x.net} (${x.city}) ip=${x.ip} code=${x.code} ${x.err}`)}
    console.log('   codes',JSON.stringify(ok.reduce((o,x)=>(o[x.code+' '+x.server]=(o[x.code+' '+x.server]||0)+1,o),{})))}
  console.log('\nnetworks',JSON.stringify(nets))}
