"""Opens every screen in Turkish at phone and tablet size. Reports text left in English and text that does not fit."""
import asyncio,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/tr';os.makedirs(OUT,exist_ok=True);LANG=os.environ.get('L','tr')
WIDE="""()=>{const o=[];document.querySelectorAll('#ui *').forEach(e=>{if(!e.offsetParent||!e.childNodes.length||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return;const r=e.getBoundingClientRect(),p=e.closest('.modes,.opts,.tiers,.scrollx');if(r.width&&(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'||!p&&(r.right>innerWidth+1||r.left<-1)))o.push(e.textContent.trim().slice(0,50))});return o}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();bad=set();errs=[]
        for n,(w,h) in {'ph':(390,844),'pad':(1148,700),'side':(844,390),'up':(820,1180)}.items():
            c=await b.new_context(viewport={'width':w,'height':h},locale='tr-TR' if LANG=='tr' else 'en-US',has_touch=n!='pad');g=await c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));await g.goto('http://localhost:8080/index.html?test');await g.wait_for_function('window.__t');assert await g.evaluate('document.documentElement.lang')==LANG
            async def snap(k):
                await g.wait_for_timeout(180);f=await g.evaluate(WIDE)
                if f:print(n,k,'does not fit:',f)
                await g.screenshot(path=f'{OUT}/{n}_{k}.png')
            await g.wait_for_timeout(500);await g.evaluate("async()=>{const s=__t.store;s.coins=9000;s.xp=9000;s.world=4;s.stats.runs=3;s.asked=99;s.own.push('skin:origami','trail:scraps','burst:crumple','theme:paper');__t.go.home()}")
            for m in ['adventure','endless','rush','bossrush','daily','event','rival','training']:
                await g.evaluate("m=>{__t.store.mode=m;__t.go.home()}",m);await snap('home_'+m)
            for s,tabs in {'locker':['shop','set','skin','color','trail','burst','theme','fit'],'season':['track','missions','ranks','past'],'missions':['now','story'],'profile':['me','records','awards','account'],'settings':[]}.items():
                await g.evaluate("s=>__t.UI.open(s,__t.go)",s);await snap(s)
                for t in tabs:await g.click(f'[data-a="tab:{t}"]');await snap(s+'_'+t)
            await g.evaluate("()=>{__t.store.set.drag=true;__t.UI.open('settings',__t.go)}");await snap('settings2');await g.evaluate("__t.store.set.drag=false")
            await g.evaluate("()=>{__t.UI.open('ranks',__t.go)}");await snap('ranks')
            for t in ['league','friends']:await g.click(f'[data-a="v:{t}"]');await g.wait_for_timeout(200);await snap(t)
            await g.evaluate("__t.UI.askName(()=>{})");await snap('name');await g.evaluate("__t.UI.writeMessage(()=>{})");await snap('msg')
            await g.evaluate("()=>{__t.go.home();__t.go.tutorial()}");await snap('tut')
            for i in range(3):await g.evaluate("()=>{const g=__t.g;g.run.grazes+=9;g.run.phase+=9;g.run.echo+=9;g.inv=9}");await g.evaluate("()=>{const g=__t.g;g.player.x=200;g.player.y=300}");await g.wait_for_timeout(200)
            await g.evaluate("()=>{const g=__t.g;for(const d of[[200,300],[600,300],[400,640]]){}}");await snap('tut2')
            await g.evaluate("()=>{__t.go.home();const s=__t.store;s.tut=true;s.mode='endless';__t.begin()}");await snap('play');await g.evaluate("()=>{const g=__t.g;g.up={fuse:1,eyes:2};g.run.upgrades=3;g.offer()}");await g.wait_for_timeout(200);await snap('upgrade');await g.keyboard.press('Digit1');await g.wait_for_timeout(400);await g.keyboard.press('Digit1');await g.wait_for_timeout(300)
            await g.keyboard.press('Escape');await snap('pause');await g.click('[data-a=r]')
            if n=='ph':
                for k in ['overdrive','shrink','mirror','quota','zone','orbs']:await g.evaluate("k=>{const g=__t.g;g.inv=9;g.ev=[];try{g.startChallenge([k])}catch(e){}}",k);await g.wait_for_timeout(150)
                await snap('chal');await g.evaluate("()=>{const g=__t.g;for(let i=0;i<5;i++){g.endWave();g.clearT=0;g.nextWave();}}")
            await g.evaluate("()=>{const g=__t.g;g.score=5230;g.run.wave=7;g.finish(false)}");await g.wait_for_selector('.big');await g.wait_for_timeout(500);await snap('results')
            await g.evaluate("()=>{const s=__t.store;s.mode='event';__t.begin()}");await g.wait_for_timeout(200);await g.evaluate("()=>{const g=__t.g;g.score=62000;g.finish(true)}");await g.wait_for_selector('.big');await g.wait_for_timeout(300);await snap('results2')
            await g.evaluate("__t.UI.duelOpen('abcdefghij',__t.go)");await g.wait_for_timeout(200);await snap('duel')
            bad|=set(await g.evaluate("async()=>[...(await import('/js/lang.js')).missed]"));await c.close()
        await b.close();print('page errors',errs);
        if LANG=='tr':print(len(bad),'texts left in English');[print('  ',x) for x in sorted(bad)]
asyncio.run(main())
