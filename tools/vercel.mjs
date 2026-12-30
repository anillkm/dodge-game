// Turns the built site into a folder that Vercel publishes as it is (Build Output API). Usage: RELAY_KEY=... node tools/vercel.mjs <built site> <out folder> <esbuild>
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
const[site,out,esbuild]=process.argv.slice(2),O=path.join(out,'.vercel','output'),F=path.join(O,'functions','relay.func');fs.rmSync(O,{recursive:true,force:true});fs.mkdirSync(F,{recursive:true});
fs.cpSync(site,path.join(O,'static'),{recursive:true});for(const f of['_headers','_routes.json','_worker.js'])fs.rmSync(path.join(O,'static',f),{force:true});
const routes=[];let cur=null;for(const l of fs.readFileSync(path.join(site,'_headers'),'utf8').split('\n')){if(/^\S/.test(l)){cur={src:'^'+l.trim().replace(/[.+?()[\]]/g,'\\$&').replace(/\*/g,'.*')+'$',headers:{},continue:true};routes.push(cur)}else if(l.trim()&&cur){const i=l.indexOf(':');cur.headers[l.slice(0,i).trim()]=l.slice(i+1).trim()}}
const overrides={},walk=d=>{for(const e of fs.readdirSync(path.join(O,'static',d),{withFileTypes:true})){const p=path.posix.join(d,e.name);if(e.isDirectory())walk(p);else if(p.endsWith('.html')&&e.name!=='index.html')overrides[p]={path:p.slice(0,-5)}}};walk('');
routes.push({src:'^/(.*/)?index\\.html$',status:308,headers:{Location:'/$1'}},{src:'^/(.+)\\.html$',status:308,headers:{Location:'/$1'}},{src:'^/api/(.*)$',dest:'/relay?__p=$1'},{handle:'filesystem'},{src:'^/.*$',status:404,dest:'/404'});
fs.writeFileSync(path.join(O,'config.json'),JSON.stringify({version:3,routes,overrides},null,1));fs.writeFileSync(path.join(F,'.vc-config.json'),JSON.stringify({runtime:'edge',entrypoint:'index.js'}));
execFileSync(esbuild,[path.resolve(import.meta.dirname,'relay/vercel.js'),'--bundle','--minify','--format=esm','--define:process.env.RELAY_KEY='+JSON.stringify(process.env.RELAY_KEY||''),'--outfile='+path.join(F,'index.js')],{stdio:'ignore'});
console.log(routes.length+' routes, '+Object.keys(overrides).length+' pages');
