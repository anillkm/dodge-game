// A small internet for tests: three addresses of the game on this machine.
//   A: the main address, files only.   B: the Deno relay, files and a way through.   C: the server with the data, also the old address.
import {spawn} from 'node:child_process';import path from 'node:path';import {fileURLToPath} from 'node:url';
export async function lab(site,p=8101,deno=process.env.DENO||'deno'){
  const root=path.resolve(import.meta.dirname,'..'),KEY='k'.repeat(40),A=`http://localhost:${p}`,B=`http://localhost:${p+1}`,C=`http://localhost:${p+2}`,kids=[],up=(c,a,e)=>kids.push(spawn(c,a,{cwd:root,env:{...process.env,...e},stdio:['ignore','ignore','inherit']}));
  site=path.resolve(site);up('node',['--no-warnings','tests/serve.mjs'],{ROOT:site,PORT:String(p),NOAPI:'1'});up('node',['--no-warnings','tests/serve.mjs'],{ROOT:site,PORT:String(p+2),RELAY_KEY:KEY,TEST_GOOGLE:'1'});
  up(deno,['run','-A','--quiet','tools/relay/deno.js'],{PORT:String(p+1),UPSTREAM:C,RELAY_KEY:KEY,RELAY_TEST:'1',DENO_NO_UPDATE_CHECK:'1',SITE_DIR:'file://'+site+'/'});
  for(const u of[A+'/where.json',B+'/api/ping',C+'/api/ping'])for(let i=0;;i++){try{if((await fetch(u)).ok)break}catch(e){}if(i>100)throw new Error('no answer from '+u);await new Promise(r=>setTimeout(r,150))}
  return{A,B,C,sites:[{url:A+'/'},{url:B+'/',api:1},{url:C+'/',api:1,old:1}],stop(){for(const k of kids)k.kill('SIGKILL')}}}
