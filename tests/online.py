"""Real pages playing together. Needs the test server on 8080. Usage: python3 tests/online.py [shots folder] [quick]"""
import asyncio,sys,random
from playwright.async_api import async_playwright
B='http://localhost:8080/';U=B+'index.html?test';OUT=sys.argv[1] if len(sys.argv)>1 else None;Q='quick' in sys.argv;errs=[]
# How often the own character stood still although a key was held, and how far two screens disagree about the same attacks.
LOG="()=>{const g=__t.g;window.__log=[];const f=g.add.bind(g);g.add=h=>{__log.push([g.tick,h.kind]);return f(h)};g.s.maxHp=g.hp=99}"
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']);n=str(random.randint(1000,9999))
        async def dev(name=None,w=390,h=844,url=U,lang='en'):
            c=await b.new_context(viewport={'width':w,'height':h},has_touch=w<700,is_mobile=w<700,locale='tr-TR' if lang=='tr' else 'en-US');p=await c.new_page();p.on('pageerror',lambda e:errs.append(str(e)+(e.stack or '')[:300]))
            await p.add_init_script("{const W=WebSocket;window.__ws=[];window.WebSocket=class extends W{constructor(...a){if(window.__block)a[0]=a[0].replace(/api.*/,'api/online/none');super(...a);__ws.push(this)}};let h=false;Object.defineProperty(document,'hidden',{get:()=>h});window.__bg=v=>{h=v;if(v)setTimeout(()=>__ws.forEach(w=>w.close(3001)),50);document.dispatchEvent(new Event('visibilitychange'))}}if(!localStorage.getItem('t0')){localStorage.setItem('t0',1);localStorage.setItem('echoskim.v1',JSON.stringify({}))}");await p.goto(url);await p.wait_for_function('window.__t')
            await p.evaluate("async n=>{const s=__t.store;s.tut=true;s.asked=99;s.set.mute=true;if(n){const L=await import('/js/leaderboard.js');await L.setName(n)}}",name);return p
        async def shot(p,k):
            if OUT:await p.wait_for_timeout(250);await p.screenshot(path=f'{OUT}/{k}.png')
        async def lag(ms,late=0,broken=0):
            p=await b.new_page();await p.goto(f'{B}test/lag?ms={ms}&late={late}&broken={broken}');await p.close()
        a=await dev('Ada'+n);await shot(a,'home');await a.click('[data-a=online]');await a.wait_for_selector('.onl');await shot(a,'online')
        await a.evaluate("()=>{__t.store.mode='endless';__t.store.diff='sharp'}");await a.click('[data-a="new:duel"]');await a.click('[data-a="vis:private"]');await a.click('#onew [type=submit]');await a.wait_for_selector('.ocode');code=await a.inner_text('.ocode b');print('room',code)
        g=await dev(None,1366,768,U+'&o='+code);await g.wait_for_selector('.ocode');assert 'o=' not in g.url;await a.wait_for_selector('text=Guest');await a.wait_for_selector('text=1 of 2 are ready');await a.click('[data-a=start]');await a.wait_for_selector('text=Not everyone is ready yet');await shot(g,'lobby-guest')
        await g.click('[data-a=ready]');await a.wait_for_selector('[data-a=start]:not([disabled])');await shot(a,'lobby')
        c=await dev(None,390,844,U+'&o='+code);await c.wait_for_selector('text=This room is full');assert await c.is_visible('[data-a=retry]');await c.fill('#oc','zzzzzz');await c.click('#oj button');await c.wait_for_selector('text=no longer exists');await c.fill('#oc','abc');await c.click('#oj button');await c.wait_for_selector('text=A room code has 6 characters');await c.close()
        # an open menu, a tap and the scroll position survive messages from the room
        await a.evaluate("()=>{window.__s=document.querySelector('[data-k=mode]');__s.focus();document.querySelector('.sheet').scrollTop=60}");y=await a.evaluate("document.querySelector('.sheet').scrollTop");await g.click('[data-a=ready]');await a.wait_for_selector('text=Not ready');assert await a.evaluate("y=>document.activeElement===__s&&__s.isConnected&&document.querySelector('.sheet').scrollTop===y",y);await g.click('[data-a=ready]');await a.wait_for_function("!document.querySelector('[data-p=list]').innerText.includes('Not ready')")
        await a.evaluate("()=>{window.__b=document.querySelector('[data-a=start]');__b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}");await g.click('[data-a=ready]');await a.wait_for_timeout(400);assert await a.evaluate('__b.isConnected'),'nothing moves under a finger';await a.evaluate("()=>dispatchEvent(new PointerEvent('pointerup'))");await a.wait_for_selector('text=Not ready');await g.click('[data-a=ready]')
        async def play(ps,ms,late,secs,mode='endless'):
            await lag(ms,late);await ps[0].evaluate("m=>__t.N.send({t:'set',mode:m,diff:'sharp'})",mode);await ps[0].wait_for_timeout(300+ms*2)
            for p in ps[1:]:await p.evaluate("()=>__t.N.send({t:'ready',v:true})")
            await ps[0].wait_for_timeout(300+ms*2);await ps[0].evaluate("()=>__t.N.send({t:'start'})")
            for p in ps:await p.wait_for_function("__t.phase==='play'&&__t.g.net",timeout=15000);await p.evaluate(LOG)
            await ps[0].wait_for_function('__t.g.tick>120',timeout=20000)
            # own character: a key press moves it in the very next frames, whatever the delay is
            lagf=await ps[0].evaluate("()=>new Promise(r=>{const g=__t.g;g.player.x=200;g.player.vx=0;let i=0;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',key:'d'}));const x=g.player.x,f=()=>{i++;if(g.player.x>x+.5||i>60){dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD',key:'d'}));r(i)}else requestAnimationFrame(f)};requestAnimationFrame(f)})")
            await ps[0].wait_for_timeout(int(secs*1000));T=[await p.evaluate("[__t.g.tick,performance.now(),__t.N.net.ms,__t.g.net.others(__t.g.tick).length,__t.g.debt]") for p in ps];L=[await p.evaluate('__log') for p in ps];m=min(len(x) for x in(L[0],L[-1]))
            d=[abs(x[0]-y[0]) for x,y in zip(L[0][:m],L[-1][:m])];k=[x[1]==y[1] for x,y in zip(L[0][:m],L[-1][:m])]
            print(f'{len(ps)} players, {ms} ms: own move after {lagf} frames, {m} attacks compared, largest gap {max(d or [0])} ticks, shown {T[0][2]} ms, others seen {[t[3] for t in T]}')
            assert lagf<=3,lagf;assert m>0 and all(k),L;assert max(d)<=4,d;assert abs(T[0][2]-ms)<40;assert all(t[3]==len(ps)-1 for t in T)
        async def end(ps):
            for p in ps[:0:-1]:await p.evaluate('()=>{const g=__t.g;g.lose()}');await p.wait_for_timeout(250)
        for ms in([150] if Q else[50,150,300]):
            await play([a,g],ms,.05,6);
            if ms==150:await shot(a,'duel');await shot(g,'duel-wide')
            await end([a,g])
            for p in(a,g):await p.wait_for_selector('.ores',timeout=8000)
            assert 'You win' in await a.inner_text('.card h2') and 'They win' in await g.inner_text('.card h2')
            if ms==150:await shot(a,'result')
            await g.click('[data-a=again]');await a.click('[data-a=again]');await a.wait_for_selector('.ocode');await g.wait_for_selector('.ocode')
        assert await a.evaluate("!__t.store.best['endless:sharp']&&__t.store.stats.runs>0&&__t.store.coins>=0"),'counts as a run, not as a best score'
        # leaving in the middle: the other one wins
        await lag(40);await play([a,g],50,0,2);await g.keyboard.press('Escape');await g.wait_for_selector('[data-a=q]');t=await g.evaluate('__t.g.tick');await g.wait_for_timeout(300);assert await g.evaluate('__t.g.tick')>t+20,'no pause';await g.click('[data-a=q]');await a.wait_for_selector('.ores');assert await a.evaluate("document.querySelector('.ores').innerText.includes('Left the game')");await a.click('[data-a=menu]')
        # a group of eight
        await lag(0);await a.click('[data-a=online]');await a.click('[data-a="new:group"]');await a.click('[data-a="vis:private"]');await a.click('#onew [type=submit]');await a.wait_for_selector('.ocode');code=await a.inner_text('.ocode b');ps=[a]+[await dev(None if i%2 else f'P{i}x{n}',390,700,U+'&o='+code) for i in range(7)]
        for p in ps:await p.wait_for_function("__t.N.net.room&&__t.N.net.room.pl.length===8")
        await shot(a,'group-lobby')
        for ms in([150] if Q else[50,150,300]):
            await play(ps,ms,.05,4);
            if ms==150:await shot(a,'group')
            await ps[7].evaluate('()=>__t.g.lose()');await ps[7].wait_for_timeout(1500)
            if ms==150:await shot(ps[7],'watching');assert await ps[7].is_visible('#tip'),'watching'
            await end(ps[:7])
            for p in ps:await p.wait_for_selector('.ores',timeout=9000)
            rows=await a.evaluate("[...document.querySelectorAll('.ores tr')].slice(1).map(r=>+r.cells[0].innerText)");assert rows==list(range(1,9)),rows
            if ms==150:await shot(ps[3],'group-result')
            for p in ps:await p.click('[data-a=again]')
        # WhatsApp: the owner is away for longer than the old ten seconds, a friend joins by a pasted link, the owner comes back by itself
        o=await dev('Eda'+n);await o.click('[data-a=online]');await o.click('[data-a="new:group"]');await o.click('[data-a="vis:private"]');await o.click('#onew [type=submit]');await o.wait_for_selector('.ocode');k0=await o.inner_text('.ocode b');await o.evaluate('__bg(true)');await o.wait_for_timeout(13000)
        q=await dev(None);await q.click('[data-a=online]');await q.fill('#oc','Play with me '+'https://echoskim.pages.dev/?o='+k0+' ');await q.click('#oj button');await q.wait_for_selector('.ocode');await q.wait_for_selector('text=Away');await shot(q,'away');await o.evaluate('__bg(false)');await q.wait_for_function("!document.querySelector('[data-p=list]').innerText.includes('Away')",timeout=4000);assert await o.inner_text('.ocode b')==k0
        # a reload finds the same seat; a second tab and a second device of the same player get their own
        await o.reload();await o.wait_for_selector('.ocode');assert await q.evaluate('__t.N.net.room.pl.length')==2;tb=await o.context.new_page();await tb.goto(U);await tb.wait_for_timeout(900);assert await tb.query_selector('.ocode') is None;await tb.goto(U+'&o='+k0);await tb.wait_for_selector('.ocode');await q.wait_for_selector(f'text=Eda{n} (2)');assert await o.query_selector('.ocode');await tb.click('[data-a=back]');await q.wait_for_function("__t.N.net.room.pl.length===2")
        # two are a group. Somebody who joins during the round watches, then plays the next one. A reload during the round watches too
        await q.click('[data-a=ready]');await o.click('[data-a=start]:not([disabled])');await o.wait_for_function("__t.phase==='play'");await o.wait_for_function('__t.g.tick>400',timeout=15000);await o.evaluate('()=>{__t.g.s.maxHp=__t.g.hp=99}');await q.evaluate('()=>{__t.g.s.maxHp=__t.g.hp=99}')
        z=await dev(None,390,844,U+'&o='+k0);await z.wait_for_selector('text=You play in the next round');await z.wait_for_function('Math.abs(__t.g.tick-__t.g.net.tick())<4',timeout=20000);await shot(z,'late');assert await z.evaluate("__t.g.wave")==await o.evaluate('__t.g.wave')
        # the line drops for a moment, then for too long
        t=await q.evaluate('__t.g.tick');await q.evaluate('()=>__ws.at(-1).close(3001)');await q.wait_for_timeout(2500);assert await q.evaluate("t=>!__t.g.out&&__t.g.tick>t+200",t);assert await o.evaluate("Object.keys(__t.N.net.live.dead).length")==0
        await q.evaluate('__bg(true)');await o.wait_for_selector('.ores',timeout=40000);await q.evaluate('__bg(false)');await q.wait_for_selector('.ores',timeout=6000);assert 'They win' in await q.inner_text('.card h2');assert 'The round is over' in await z.inner_text('.card h2');
        for p in(o,q,z):await p.click('[data-a=again]')
        await o.wait_for_selector('text=Everyone is ready');await o.click('[data-a=start]');await z.wait_for_function("__t.phase==='play'&&!__t.g.guest&&__t.g.tick>10",timeout=15000);await z.reload();await z.wait_for_selector('#tip:not([hidden])',timeout=9000);await end([o,q])
        for p in(o,q,z):await p.wait_for_selector('.ores',timeout=20000)
        for p in(z,q,o):await p.close()
        # a network that blocks live connections says so
        v=await dev(None);await v.evaluate('()=>{__block=true}');await v.click('[data-a=online]');await v.click('[data-a="new:duel"]');await v.click('[data-a="vis:private"]');await v.click('#onew [type=submit]');await v.wait_for_selector('text=Try 2 of 3',timeout=9000);await v.wait_for_selector('text=This network blocks live connections',timeout=20000);await shot(v,'blocked');await v.evaluate('()=>{__block=false}');await v.click('[data-a=retry]');await v.wait_for_selector('.ocode');await v.close()
        # a line that drops: the run goes on and comes back by itself
        await play(ps[:1]+ps[1:],50,0,1);await ps[2].evaluate("()=>{const W=WebSocket.prototype,s=W.send;let n=0;W.send=function(x){if(!n&&x.byteLength===16){n=1;this.close(3001);return}return s.call(this,x)}}");t=await ps[2].evaluate('__t.g.tick');await ps[2].wait_for_timeout(2500);assert await ps[2].evaluate('__t.g.tick')>t+200;assert await a.evaluate("s=>!__t.N.net.live.dead[s]",2);await end(ps)
        for p in ps[1:]:await p.close()
        await a.wait_for_selector('.ores',timeout=20000);await a.click('[data-a=menu]')
        # friends and a request inside the game
        f=await dev('Bora'+n);await f.goto(U+'&f=Ada'+n);await f.wait_for_selector('[data-a=ok]');await f.click('[data-a=ok]');await f.wait_for_selector('text=Waiting for an answer');await shot(f,'friends-sent')
        await a.click('[data-a=online]');await a.click('[data-a=friends]');await a.wait_for_selector('[data-a^="yes:"]');await shot(a,'friends-ask');await a.click('[data-a^="yes:"]');await a.wait_for_selector('.isn',timeout=9000);await f.wait_for_selector('.isn',timeout=9000);await shot(a,'friends')
        await f.evaluate("()=>{__t.go.home();__t.begin({mode:'endless',diff:'calm',world:0})}");await a.click('[data-a^="play:duel"]');await a.wait_for_selector('.ocode');await f.wait_for_timeout(700);assert not await f.query_selector('#ask'),'never during a run';await f.evaluate("()=>__t.go.home()");await f.wait_for_selector('#ask');await shot(f,'ask');await f.click('#ask .sun');await f.wait_for_selector('.ocode');await a.wait_for_function("__t.N.net.room.pl.length===2")
        await f.click('[data-a=back]');await a.wait_for_function("__t.N.net.room.pl.length===1");await a.click('[data-a=back]')
        # the free limit of the day is used up
        await lag(0,0,1);await a.evaluate("()=>__t.O.page()");await a.wait_for_function("document.querySelector('#on').innerText.includes('full today')");await a.click('[data-a="new:duel"]');await a.click('[data-a="vis:private"]');await a.click('#onew [type=submit]');await a.wait_for_selector('text=Online is full today');await a.evaluate("()=>{__t.go.home();__t.begin({mode:'endless',diff:'calm',world:0})}");await a.wait_for_timeout(500);assert await a.evaluate("__t.phase==='play'&&!__t.g.net&&__t.g.t>.2");await lag(0)
        # Turkish: every text on these screens has its wording
        k=await dev('Can'+n,390,844,U,'tr');await k.click('[data-a=online]');await k.wait_for_selector('.onl');await shot(k,'tr-online');await k.click('[data-a="new:group"]');await k.click('[data-a="vis:private"]');await k.click('#onew [type=submit]');await k.wait_for_selector('.ocode');await shot(k,'tr-lobby');await k.click('[data-a=back]');await k.click('[data-a=friends]');await k.wait_for_selector('#ff');await k.wait_for_timeout(400);await k.evaluate("()=>__t.O.results([{slot:0,name:'Ada',rank:1,time:70,score:900,win:true},{slot:1,name:'Guest 1234',guest:true,rank:2,time:60,score:90,left:true},{slot:2,name:'X',rank:3,time:3,score:0}],{coins:5,xp:9,L0:{level:1},L1:{level:2}},2)");await shot(k,'tr-result');await k.evaluate("()=>__t.O.menu(()=>{},()=>{})");await k.wait_for_timeout(200)
        m=await k.evaluate("async()=>[...(await import('/js/lang.js')).missed].filter(x=>!/nojs|reload|^ECHOSKIM$|^ABC234$/.test(x))");print('without Turkish',m);print('errors',errs);assert not errs and not m;await b.close();print('online play ok')
asyncio.run(main())
