// Gives the account's workers.dev address a neutral name. Never prints the old one. If no new name is free the old one is put back.
const B=`https://api.cloudflare.com/client/v4/accounts/${process.env.A}/workers`,call=async(p,o={})=>{const r=await fetch(B+p,{...o,headers:{authorization:'Bearer '+process.env.T,'content-type':'application/json'}});const j=await r.json().catch(()=>({}));return{ok:r.ok&&j.success!==false,res:j.result,codes:(j.errors||[]).map(e=>e.code).join()||String(r.status)}},put=n=>call('/subdomain',{method:'PUT',body:JSON.stringify({subdomain:n})});
const NEW=['echoskim','echoskimgame'],g=await call('/subdomain');if(!g.ok){console.log('cannot read the name',g.codes);process.exit(1)}const old=g.res.subdomain;if(NEW.includes(old)){console.log('already '+old);process.exit(0)}
const s=await call('/scripts');let other=0;for(const x of s.res||[]){const d=await call(`/scripts/${encodeURIComponent(x.id)}/subdomain`);if(d.res&&d.res.enabled&&!x.id.startsWith('echoskim'))other++}console.log(`${(s.res||[]).length} workers, other sites on workers.dev: ${other}`);
const now=async()=>((await call('/subdomain')).res||{}).subdomain;
const pick=async()=>{for(const n of NEW){const r=await put(n);console.log('asking for',n,r.ok?'ok':'refused '+r.codes);if(r.ok&&await now()===n)return n}return null};
let n=await pick();
if(!n&&await now()===old&&process.env.SWAP){const d=await call('/subdomain',{method:'DELETE'});console.log('old name released',d.ok?'ok':'refused '+d.codes);if(d.ok){n=await pick();if(!n){const b=await put(old);console.log('old name put back',b.ok?'ok':'FAILED '+b.codes)}}}
console.log('name is now',n||(await now()===old?'the old one':'unknown'));process.exit(n?0:1);
