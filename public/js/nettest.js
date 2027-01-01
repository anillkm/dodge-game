// "Connection test" in Settings: which ways to the server are open here, how quick they are, what can be played right now, and the other addresses.
import {MODES} from './content.js';
import {ways,sites,ping,probe,nameOf,base,line} from './route.js';
import {linkTo} from './move.js';
import {T} from './lang.js';
export function netPage(kit,U,back,go){
  const S={w:ways.map(w=>({w,name:nameOf(w)})),done:false},$=s=>document.querySelector(s),ms=v=>v===undefined?'<span class="hint">Checking</span>':v===null?'<b class="nbad">Closed</b>':`<b class="isn num">${Math.round(v)} ms</b>`;
  const others=sites().filter(u=>u!==location.origin+'/');
  const verdict=()=>{const http=S.w.some(x=>x.http),live=S.w.some(x=>x.live);return{http,live}};
  const draw=()=>{const box=$('#nt');if(!box)return;const v=verdict();
    box.innerHTML=`<p class="onote" role="status">${!S.done?'Testing your connection':v.live?'Everything works on this connection.':v.http?'Everything works. This network blocks live connections, so online play takes a slower way.':'The server cannot be reached. You can still play alone. Scores wait on this device.'}</p>
     <h3>Ways to the server</h3><ul class="list">${S.w.map(x=>`<li class="li"><div class="onm"><span class="onm2"><b data-raw>${kit.esc(x.name)}</b><small>${x.w===base()&&x.http?'In use':''}</small></span></div><div class="ntv"><span>Basic</span> ${ms(x.http)}<span>Live</span> ${ms(x.live)}</div></li>`).join('')}</ul>
     <h3>What you can play now</h3><ul class="list">${[...MODES.map(m=>[m.name,m.id==='training'||v.http?'Yes':['adventure','endless','rush','bossrush'].includes(m.id)?'Yes, the score stays on this device':'Yes, with the last known rules. It does not count']),['Friend challenge',v.http?'Yes':'Needs a connection'],['Online',v.live?'Yes':v.http?'Yes, over the slower way':'Needs a connection']].map(([n,t])=>`<li class="li"><b>${n}</b><span>${S.done||t==='Yes'&&n==='Training'?t:'Checking'}</span></li>`).join('')}</ul>
     ${others.length?`<h3>Other addresses</h3><p class="hint">The same game and the same account. If this address ever stays closed, open one of these. Your progress comes along.</p><ul class="list">${others.map((u,i)=>`<li class="li"><b class="sel" data-raw>${kit.esc(u.replace(/^https?:\/\/|\/$/g,''))}</b><button class="btn osm" data-a="goto:${i}">Open</button></li>`).join('')}</ul>`:''}
     <div class="row" style="margin-top:18px"><button class="btn sun" data-a="copy" ${S.done?'':'disabled'}>Copy the result</button><button class="btn" data-a="again" ${S.done?'':'disabled'}>Test again</button></div><textarea id="ntc" class="sel" readonly hidden rows="6" aria-label="Result"></textarea>`};
  // Nothing in here says who or where the player is.
  const text=()=>['ECHOSKIM '+new Date().toISOString().slice(0,16)+'Z',...S.w.map(x=>`${x.name}: ${x.http?Math.round(x.http)+' ms':'closed'}, live ${x.live?Math.round(x.live)+' ms':'closed'}`),'page: '+location.host,'app: '+((document.querySelector('script[src^="/a/"]')||{src:''}).src.match(/\/a\/(\w+)/)||[0,'dev'])[1]].join('\n');
  const run=async()=>{S.done=false;for(const x of S.w)delete x.http,delete x.live;draw();await Promise.all(S.w.flatMap(x=>[ping(x.w,6000).then(v=>x.http=v,()=>x.http=null).then(draw),probe(x.w,6000).then(v=>x.live=v,()=>x.live=null).then(draw)]));S.done=true;line(true);draw()};
  kit.sheet('net','Connection test','<div id="nt"></div>',{back,again:run,copy:async()=>{try{await navigator.clipboard.writeText(text());U.toast('Copied')}catch(e){const f=$('#ntc');if(!f)return;f.hidden=false;f.value=text();f.select();U.toast('Copy the text in the box')}},
    goto:async i=>{const u=others[+i];try{location.href=await linkTo(u,'')}catch(e){U.toast('Your progress could not be packed. Try again when the server is reachable.')}}},go);run()}
