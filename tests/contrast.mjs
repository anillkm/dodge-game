// Fails if any skin, trail or aura hides a hazard or could pass for one, on any theme. New items are included on their own.
// Usage: PW=<package.json next to playwright> node tests/contrast.mjs <address of the source files> [parts]
import fs from 'node:fs';import {createRequire} from 'node:module';
const {chromium}=createRequire(process.env.PW)('playwright'),src=fs.readFileSync(new URL('./contrast.page.js',import.meta.url),'utf8').split('\n').slice(2).join('\n'),parts=+process.argv[3]||3,b=await chromium.launch();
const one=async part=>{const p=await b.newPage();await p.goto(process.argv[2]+'404.html');return p.evaluate(`(${src.trim().replace(/;$/,'')})({parts:${parts},part:${part}${process.argv[4]||''}})`)};
const r=await Promise.all([...Array(parts).keys()].map(one)),bad=r.flatMap(x=>x.bad);await b.close();
console.log(`${r.reduce((n,x)=>n+x.n,0)} combinations measured, ${bad.length} unclear`);if(bad.length){console.log(bad.slice(0,30).join('\n'));process.exit(1)}
