"""Friend challenges, the daily ghost and leagues in real browsers. Needs the test server on 8080."""
import asyncio,random
from playwright.async_api import async_playwright
# A made-up score cannot match its tape, so these runs are sent without one. The test server lets that through.
U='http://localhost:8080/index.html?test'
END="s=>{const g=__t.g;if(g.tape)g.tape.bytes=()=>({get length(){throw 0},toString(){throw 0}});g.score=s;g.killer='bullet';g.finish(false)}"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        async def dev(name=None,w=1148,h=700,url=U):
            c=await b.new_context(viewport={'width':w,'height':h});g=await c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));await g.goto(url);await g.wait_for_function('window.__t')
            await g.evaluate("async n=>{const s=__t.store;s.tut=true;s.asked=99;if(n){const L=await import('/js/leaderboard.js');await L.setName(n)}}",name);return g
        n=str(random.randint(1000,9999));a=await dev('Ann'+n)
        async def run(g,score,mode=None,wait=1200):
            if mode:await g.evaluate("m=>{__t.store.mode=m;__t.store.diff='sharp';__t.begin()}",mode)
            await g.wait_for_timeout(wait);await g.evaluate(END,score);await g.wait_for_selector('.big')
        await run(a,900,'endless');await a.wait_for_timeout(400);await a.click('[data-a=duel]');await a.wait_for_selector('#dl');url=await a.input_value('#dl');print(url);cid=url.split('=')[1];await a.screenshot(path='/tmp/d1.png');await a.click('[data-a=skip]');await a.wait_for_selector('[data-a=duel]')
        f=await dev(None,390,844,U.replace('?test','?test&c='+cid));await f.wait_for_selector('.play');assert 'c=' not in f.url;await f.wait_for_timeout(300);await f.screenshot(path='/tmp/d2.png');t=await f.inner_text('.card');assert 'Ann'+n in t and '900' in t,t
        await f.click('[data-a=go]');await f.wait_for_timeout(300);x=await f.evaluate('[__t.g.seed,__t.g.mode,__t.g.diff.id]');assert x==[await a.evaluate('__t.g.seed'),'endless','sharp'],x
        await run(f,500);await f.wait_for_selector('#rk2 table');assert 'They win' in await f.inner_text('.card h2');await f.click('[data-a=again]');await f.wait_for_timeout(200);assert await f.evaluate('__t.g.seed')==x[0];await run(f,1200);await f.wait_for_selector('#rk2 table');await f.wait_for_timeout(200);assert 'You win' in await f.inner_text('.card h2');await f.screenshot(path='/tmp/d3.png')
        assert await f.evaluate("!__t.store.best['endless:sharp']"),'a challenge run is not a personal best'
        await f.click('[data-a=re]');await f.wait_for_timeout(200);assert await f.evaluate('__t.g.seed')!=x[0];await run(f,300);assert 'Send the rematch' in await f.inner_text('.card')
        await a.evaluate("__t.UI.open('ranks',__t.go)");await a.click('[data-a="v:friends"]');await a.wait_for_timeout(500);t=await a.inner_text('#fr');assert '2nd of 2' in t,t
        # ghost: leave one, then race it
        await a.evaluate("()=>{__t.store.mode='daily';__t.begin()}");await a.keyboard.down('KeyA');await a.wait_for_timeout(1500);await a.keyboard.up('KeyA');await run(a,1100,wait=600);await a.wait_for_timeout(700)
        g=await dev('Bob'+n);await g.evaluate("async()=>{const X=await import('/js/friends.js');await X.loadGhost();__t.store.mode='daily';__t.store.ghost='world';__t.go.home();__t.begin()}");await g.wait_for_timeout(900);q=await g.evaluate("(()=>{const G=__t.g.o.ghost;return G&&[G.name,G.w,__t.g.hazards.every(h=>h!==G)]})()");print('ghost',q);assert q[0]=='Ann'+n and q[1][0]>12
        await g.screenshot(path='/tmp/d4.png');await run(g,200);await g.evaluate("()=>{__t.store.ghost='mine';__t.go.home();__t.begin()}");await g.wait_for_timeout(300);assert await g.evaluate("!!__t.g.o.ghost")
        await g.evaluate("()=>{__t.go.home();__t.UI.open('ranks',__t.go)}");await g.click('[data-a="v:league"]');await g.wait_for_timeout(500);await g.screenshot(path='/tmp/d5.png');t=await g.inner_text('#lg');assert 'Bronze league' in t and 'Ann'+n in t and 'Bob'+n in t,t
        r=await g.evaluate("async()=>(await(await fetch('/api/numbers')).json()).rows");print('counted',r[:3]);assert any(x['cause']=='bullet' for x in r)
        print('errors',errs);assert not errs;await b.close();print('friends ok')
asyncio.run(main())
