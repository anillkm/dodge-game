"""Cloud save across two devices, with a stand-in for Google's signature. Needs the test server on 8080."""
import asyncio
from playwright.async_api import async_playwright
U='http://localhost:8080/index.html?test'
IN="""async sub=>{const A=await import('/js/account.js'),L=await import('/js/leaderboard.js');const{nonce}=await L.call('/api/nonce',{});const t=await(await fetch('/test/token?sub='+sub+'&nonce='+encodeURIComponent(nonce))).text();const c=await A.finish(t,nonce);await A.sync();return c}"""
S="(()=>{const s=__t.store;return{nick:s.nick,xp:s.xp,runs:s.stats.runs||0,coins:s.coins,own:s.own,err:0}})()"
ADD="""async([xp,runs,coins])=>{const m=await import('/js/store.js');const s=m.store;s.xp+=xp;s.stats.runs=(s.stats.runs||0)+runs;s.coins+=coins;s.stats.coinsTotal=(s.stats.coinsTotal||0)+coins;m.save()}"""
SYNC="async()=>{const A=await import('/js/account.js');await A.sync();return A.state.error}"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        async def dev():
            c=await b.new_context();g=await c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'accounts.google' not in m.text and '409' not in m.text else None);await g.goto(U);await g.wait_for_function('window.__t');return g
        import random;sub=str(random.randint(10**9,10**10));n='Cl'+sub[-6:];a=await dev();await a.evaluate("async n=>{const L=await import('/js/leaderboard.js');await L.setName(n)}",n);await a.evaluate(ADD,[500,3,40]);assert await a.evaluate(IN,sub) is None
        c=await dev();await c.evaluate(ADD,[100,1,10]);await c.evaluate(IN,sub);r=await c.evaluate(S);print('second device',r);assert r['nick']==n and r['xp']==600 and r['runs']==4
        await a.evaluate(ADD,[50,1,5]);await c.evaluate(ADD,[70,1,7]);assert not await a.evaluate(SYNC);await c.evaluate(SYNC);await a.evaluate(SYNC);x,y=await a.evaluate(S),await c.evaluate(S);print(x,y);assert x['xp']==y['xp']==720 and x['runs']==y['runs']==6 and x['coins']==y['coins']
        await c.evaluate("async()=>{const A=await import('/js/account.js');await A.signOut()}");r=await c.evaluate(S);assert r['xp']==0 and not r['nick'];await c.evaluate(IN,sub);r=await c.evaluate(S);assert r['xp']==720 and r['nick']==n,r
        await a.reload();await a.wait_for_function('window.__t');await a.wait_for_timeout(500);r=await a.evaluate(S);assert r['xp']==720
        d=await dev();await d.evaluate("async n=>{const L=await import('/js/leaderboard.js');await L.setName(n)}",'Dv'+sub[-6:]);r=await d.evaluate(IN,sub);assert r=={'account':n,'device':'Dv'+sub[-6:]},r
        await d.evaluate("async()=>{const A=await import('/js/account.js');await A.choose('device');__t.UI.open('profile',__t.go)}");r=await d.evaluate(S);assert r['nick']=='Dv'+sub[-6:]
        await d.click('[data-a="tab:account"]');await d.wait_for_timeout(300);await d.screenshot(path='/tmp/acc.png');await d.click('[data-a=del]');await d.click('[data-a=del]');await d.wait_for_timeout(500);assert (await d.evaluate(S))['xp']==0
        await a.evaluate(SYNC);assert (await a.evaluate(S))['xp']==720,'other device keeps its copy as a guest'
        g=await dev();await g.click('[data-a="open:profile"]');await g.click('[data-a="tab:account"]');await g.wait_for_timeout(2500);await g.screenshot(path='/tmp/acc2.png')
        print('errors',errs);await b.close();print('cloud save ok')
asyncio.run(main())
