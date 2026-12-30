// Builds the published site: everything the page needs in a few files under an address that is new for every release,
// so a browser can never mix old and new files. Usage: node tools/release.mjs <outDir> <path to esbuild>
import fs from 'node:fs';import path from 'node:path';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';import{SITES,SITE}from'../public/js/config.js';
const[out,esb]=process.argv.slice(2),src='public';fs.rmSync(out,{recursive:true,force:true});fs.cpSync(src,out,{recursive:true});
const h=createHash('sha256');for(const d of['js','css'])for(const f of fs.readdirSync(path.join(src,d)).sort())h.update(fs.readFileSync(path.join(src,d,f)));h.update(fs.readFileSync(path.join(src,'index.html')));h.update(fs.readFileSync('tools/sw.js'));const id=h.digest('hex').slice(0,10),dir=path.join(out,'a',id);fs.mkdirSync(dir,{recursive:true});
for(const[i,o]of[['boot','game'],['numbers','numbers'],['start','start']])execFileSync(esb,[`${src}/js/${i}.js`,'--bundle','--format=iife','--target=safari14,chrome87,firefox85','--supported:destructuring=true','--minify',`--outfile=${dir}/${o}.js`,'--log-level=warning'],{stdio:'inherit'});
execFileSync(esb,[`${src}/css/style.css`,'--target=safari14,chrome87','--minify',`--outfile=${dir}/style.css`,'--bundle','--external:/fonts/*','--log-level=error'],{stdio:'inherit'});
fs.rmSync(path.join(out,'js'),{recursive:true});fs.rmSync(path.join(out,'css'),{recursive:true});
const pages=['index','404','how-to-play','privacy','numbers','tr/how-to-play','tr/privacy'];
for(const p of pages){const f=path.join(out,p+'.html');let s=fs.readFileSync(f,'utf8');s=s.replace(/"\/?css\/style\.css"/g,`"/a/${id}/style.css"`).replace(/<script type="module" src="\/?js\/boot\.js"><\/script>/,`<script src="/a/${id}/game.js"></script>`).replace(/<script src="js\/start\.js">/,`<script src="/a/${id}/start.js">`).replace(/<script type="module" src="\/js\/numbers\.js">/,`<script src="/a/${id}/numbers.js">`);if(/["\/](js|css)\/\w+\./.test(s))throw new Error('Old file address left in '+p);fs.writeFileSync(f,s)}
// The stored copy of the game: everything the start page needs, all from this release.
const core=['/',`/a/${id}/game.js`,`/a/${id}/start.js`,`/a/${id}/style.css`,'/fonts/display.woff','/fonts/text.woff','/favicon.svg','/icon-192.png','/manifest.webmanifest'],on=JSON.parse(fs.readFileSync('tools/offline.json','utf8')).on;for(const f of core.slice(1))if(!fs.existsSync(path.join(out,f)))throw new Error('Missing '+f);
fs.writeFileSync(path.join(out,'sw.js'),on?fs.readFileSync('tools/sw.js','utf8').replace('__ID__',id).replace('__FILES__',JSON.stringify(core)):fs.readFileSync('tools/sw-off.js','utf8'));
// The addresses come from public/js/config.js and nowhere else: links in the pages, what a page may talk to, and the list other copies of the game read.
for(const f of[...pages.map(p=>p+'.html'),'robots.txt','sitemap.xml']){const p=path.join(out,f);fs.writeFileSync(p,fs.readFileSync(p,'utf8').replaceAll('https://echoskim.pages.dev/',SITE))}
{const p=path.join(out,'_headers'),s=fs.readFileSync(p,'utf8'),l=SITES.map(s=>s.url.slice(0,-1)).flatMap(u=>[u,u.replace(/^https/,'wss')]).join(' '),n=s.replace(/connect-src 'self' [^;]*?(https:\/\/accounts)/,`connect-src 'self' ${l} $1`);if(n===s&&!s.includes(l))throw new Error('No connect-src');fs.writeFileSync(p,n)}
fs.writeFileSync(path.join(out,'where.json'),JSON.stringify({echoskim:1,sites:SITES.map(s=>s.url)}));
fs.appendFileSync(path.join(out,'_headers'),`\n/where.json\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-cache\n`);
fs.appendFileSync(path.join(out,'_headers'),`\n/sw.js\n  Cache-Control: no-cache\n`);
fs.appendFileSync(path.join(out,'_headers'),`\n/a/*\n  Cache-Control: public, max-age=31536000, immutable\n`);console.log('release '+id);
