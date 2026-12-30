// Real browsers play together on a real address: open a room, join with the code, ready, start, play until the results.
// Usage: PW=<package.json next to playwright> node tests/online.real.mjs <url> [pairs, as chromium+webkit,...] [duel|group] [friends]
import{createRequire}from'node:module';const pw=createRequire(process.env.PW||import.meta.url)('playwright');const[url,pairs='chromium+webkit,firefox+chromium,webkit+firefox',kind='group',friends]=process.argv.slice(2),B=url.replace(/\/$/,'');let bad=0;
const open={};const dev=async(eng,lang='tr-TR')=>{const b=open[eng]||=await pw[eng].launch(),c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,locale:lang}),p=await c.newPage();p.log=[];p.eng=eng;p.on('pageerror',e=>p.log.push('ERR '+e.message));p.on('console',m=>/error|warning/.test(m.type())&&p.log.push(m.text().slice(0,240)));p.on('websocket',w=>{w.on('socketerror',e=>p.log.push('WS '+e));w.on('close',()=>p.log.push('WS closed'))});p.setDefaultTimeout(25000);await p.goto(B+'/');await p.waitForSelector('.home .play');return p};
const say=async p=>p.eng+': '+(await p.innerText('#ui').catch(()=>'')).replace(/\s+/g,' ').slice(0,260)+' | '+p.log.slice(-6).join(' ; ');
async function match(a,b){ // both are in the lobby. Hairline: one heart, so a round without a player moving ends by itself
  await a.selectOption('[data-k=mode]','endless');await a.waitForTimeout(500);await a.selectOption('[data-k=diff]','hairline');await a.waitForTimeout(700);await b.click('[data-a=ready]');await a.click('[data-a=start]:not([disabled])');
  for(const p of[a,b])await p.waitForFunction(()=>document.body.classList.contains('playing'));await a.waitForTimeout(6000);console.log('  answer time',await a.innerText('#h-net'),'|',await b.innerText('#h-net'));for(const p of[a,b])await p.waitForSelector('.ores',{timeout:240000});
  const r=await a.$$eval('.ores tr',l=>l.slice(1).map(x=>[...x.cells].map(c=>c.innerText.trim())));if(r.length!==2||r[0][0]!=='1')throw new Error('results '+JSON.stringify(r));console.log('  results',JSON.stringify(r))}
for(const x of pairs.split(',')){const[e1,e2]=x.split('+');let a,b;try{
  a=await dev(e1);b=await dev(e2,'en-US');await a.click('[data-a=online]');await a.click(`[data-a="new:${kind}"]`);await a.waitForSelector('.ocode b');const code=(await a.innerText('.ocode b')).trim();
  await b.click('[data-a=online]');await b.fill('#oc',code.toLowerCase());await b.click('#oj button');await b.waitForSelector('.ocode b');await match(a,b);
  await a.click('[data-a=again]');await b.click('[data-a=again]');await a.waitForSelector('[data-a=start]:not([disabled])');
  if(a.log.concat(b.log).some(l=>l.startsWith('ERR')))throw new Error('page error');console.log('ok',x)}
 catch(e){bad++;console.log('FAIL',x,e.message.split('\n')[0]);for(const p of[a,b])if(p)console.log('   ',await say(p))}
 for(const p of[a,b])if(p)await p.context().close()}
if(friends){const n=()=>'zz'+Math.random().toString(36).slice(2,9);let a,b;const N=[n(),n()];const forget=p=>p.evaluate(async()=>{const s=JSON.parse(localStorage.getItem('echoskim.v1')||'{}');if(s.acct)return(await fetch('/api/forget',{method:'POST',body:JSON.stringify({auth:s.acct})})).status});
 try{a=await dev('chromium');b=await dev('webkit','en-US');for(const[p,m]of[[a,N[0]],[b,N[1]]]){await p.click('[data-a=online]');await p.click('[data-a=friends]');await p.fill('#nm',m);await p.click('#nf [type=submit]');await p.waitForSelector('#ff')}
  await a.fill('#fn',N[1]);await a.click('#ff [type=submit]');await a.waitForTimeout(1500);await b.click('[data-a=back]');await b.click('[data-a=friends]');await b.click('[data-a^="yes:"]');await a.waitForSelector('.isn');await b.waitForSelector('.isn');
  await a.click('[data-a^="play:duel"]');await a.waitForSelector('.ocode b');await b.click('#ask .sun');await b.waitForSelector('.ocode b');await match(a,b);console.log('ok friends and invitation')}
 catch(e){bad++;console.log('FAIL friends',e.message.split('\n')[0]);for(const p of[a,b])if(p)console.log('   ',await say(p))}
 for(const p of[a,b])if(p)console.log('  nickname deleted',await forget(p).catch(e=>e.message))}
for(const b of Object.values(open))await b.close();process.exit(bad?1:0);
