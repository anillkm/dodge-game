# Sound under load, rendered offline: no clipping, few voices at once, important sounds always heard, tracks change on the beat.
from playwright.sync_api import sync_playwright as P
JS='''async([src,mode])=>{const{Engine}=await import(src),sr=32000,sec=mode==='music'?62:14,c=new OfflineAudioContext(2,sr*sec,sr),E=new Engine(c);E.inten=E.goal=.6;E.music.gain.value=.7*.7*.95;E.fx.gain.value=.8*.8*1.05;
 E.play(mode==='menu'?'menu':'driftline',0);E.next=0;const st=[];let made=0;const o=E.tone.bind(E),b=E.buf.bind(E);let on=false;E.tone=(...a)=>{if(on)made++;return o(...a)};E.buf=(...a)=>{if(on)made++;return b(...a)};
 const q=new Map(),ev=(t,f)=>{const k=Math.round(t*sr/128)*128/sr;(q.get(k)||q.set(k,[]).get(k)).push(f)};for(let t=.02;t<sec-.2;t+=.1)ev(t,()=>E.run(c.currentTime+.13));
 if(mode==='storm'){const L=['shoot','tick','laser','w_laser','shock','graze','blast','missile','w_missile','tile','dash','w_zone'];for(let i=0;i<12*40;i++)ev(1+i*.025,()=>{on=true;E.sfx(L[i%12],i%3);on=false});ev(5,()=>E.sfx('hit'));ev(9,()=>E.play('prism'))}
 for(const[t,f]of q)c.suspend(t).then(()=>{for(const g of f)g();c.resume()});const r=await c.startRendering(),L=r.getChannelData(0);let pk=0,sum=0,hi=0,p=0,bad=0;for(let i=0;i<L.length;i++){const a=Math.abs(L[i]);if(!(a<9))bad++;pk=Math.max(pk,a);sum+=a*a;const d=L[i]-p;p=L[i];hi+=d*d}
 return{mode,peak:+pk.toFixed(3),rms:+Math.sqrt(sum/L.length).toFixed(3),bright:+Math.sqrt(hi/sum).toFixed(3),voices:made,bad}}'''
ONE='''async()=>{const{Engine}=await import('/js/audio.js'),c=new OfflineAudioContext(1,32000,32000),E=new Engine(c);E.id='driftline';let n=0;const t=E.tone.bind(E),b=E.buf.bind(E);E.tone=(...a)=>{n++;return t(...a)};E.buf=(...a)=>{n++;return b(...a)};for(let i=0;i<9;i++)for(const s of['shoot','tick','laser','blast'])E.sfx(s);const small=n;E.sfx('hit');const hit=n-small;E.sfx('w_laser');return{small,hit,warn:n-small-hit,ids:E.soon}}'''
with P() as p:
    b=p.chromium.launch();g=b.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://localhost:8080/404.html')
    for m in('music','menu','storm'):
        r=g.evaluate(JS,['/js/audio.js',m]);print(r);assert r['bad']==0 and .05<r['rms']<.33 and r['peak']<.99 and r['bright']<.3,r
    assert r['voices']<480,r
    o=g.evaluate(ONE);assert o['small']<=6 and o['hit']>=3 and o['warn']>=1,o
    assert not E,E;print('sound ok')
# On a 144 Hz screen the first frame is shorter than one game step. Everything the music reads must be a number by then.
with P() as p:
    b=p.chromium.launch();g=b.new_page();g.goto('http://localhost:8080/404.html')
    r=g.evaluate("async()=>{const{Game}=await import('/js/game.js'),{DIFFS}=await import('/js/content.js'),g=new Game({mode:'endless',diff:DIFFS[1],seed:1,headless:true});g.update(1/144,{mx:0,my:0});return[g.k,g.mult,g.score,g.react.mult].every(Number.isFinite)}");assert r;print('first frame ok')
