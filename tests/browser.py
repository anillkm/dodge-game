"""Drives the real page with real keys, touches and clicks. Usage: PORT=8080 node tests/serve.mjs & python3 tests/browser.py [shots folder]"""
import asyncio,sys,time
from playwright.async_api import async_playwright
NICK='T'+str(int(time.time()))[-8:]
URL='http://localhost:8080/index.html?test';OUT=sys.argv[1] if len(sys.argv)>1 else None;bad=[]
def ok(name,cond,info=''):
    print(('ok   ' if cond else 'FAIL ')+name,info if not cond else '');cond or bad.append(name)
async def page(b,w,h,touch=False,**k):
    c=await b.new_context(viewport=dict(width=w,height=h),has_touch=touch,is_mobile=touch,device_scale_factor=1,**k);p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)+' '+(e.stack or '')[:260]));p.on('console',lambda m:p.errs.append(m.text) if m.type=='error' and 'status of 4' not in m.text else None);await p.goto(URL);await p.wait_for_timeout(500);return p
async def shot(p,n):
    if OUT:await p.screenshot(path=f'{OUT}/{n}.png')
SAFE="()=>{const g=__t.g;g.plan=[];g.direct=()=>{};g.updateEcho=()=>{};g.hazards=[];g.boss=null;g.waveDur=1e9}"
async def begin(p,mode='endless',diff='standard'):
    await p.evaluate(f"()=>{{__t.store.tut=true;__t.begin({{mode:'{mode}',diff:'{diff}',world:0,drill:'lasers'}})}}");await p.wait_for_timeout(120)
X=lambda p:p.evaluate('[__t.g.player.x,__t.g.player.y]')
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);p=await page(b,1366,768)
        # ---- keyboard ----
        await begin(p);await p.evaluate(SAFE);await p.evaluate('()=>{__t.g.player.x=780}');await p.keyboard.down('KeyA');xs=[]
        for _ in range(28):await p.wait_for_timeout(100);xs.append((await X(p))[0])
        ok('holding A reaches the left wall',xs[-1]==14,xs);mv=[xs[i]-xs[i+1] for i in range(len(xs)-1) if xs[i+1]>14];ok('no stop on the way',min(mv)>8,mv)
        await p.keyboard.down('KeyD');await p.wait_for_timeout(200);a=(await X(p))[0];ok('newest key wins',a>40,a);await p.keyboard.up('KeyD');await p.wait_for_timeout(300);ok('older key takes over again',(await X(p))[0]<a)
        await p.evaluate("()=>{const g=__t.g;g.player.x=700;g.player.y=400;g.after='offer';g.offer()}");await p.wait_for_timeout(700);await p.keyboard.press('Digit1');await p.wait_for_timeout(200);await p.evaluate(SAFE);x=(await X(p))[0];await p.wait_for_timeout(300);ok('a key held through an upgrade keeps working',(await X(p))[0]<x-50,(x,await X(p)))
        await p.keyboard.press('KeyR');await p.wait_for_timeout(150);await p.evaluate(SAFE);x=(await X(p))[0];await p.wait_for_timeout(300);ok('and through a restart',(await X(p))[0]<x-50);await p.keyboard.up('KeyA');x=await X(p);await p.wait_for_timeout(250);ok('release stops at once',abs((await X(p))[0]-x[0])<14)
        await p.evaluate('()=>{const g=__t.g;g.player.x=300;g.player.y=300}');await p.keyboard.down('ArrowRight');await p.keyboard.down('ArrowDown');await p.wait_for_timeout(500);q=await X(p);await p.keyboard.up('ArrowRight');await p.keyboard.up('ArrowDown');dx,dy=q[0]-300,q[1]-300;ok('diagonal is not faster',abs(dx-dy)<8 and (dx*dx+dy*dy)**.5<330*.75,q)
        await p.evaluate('()=>{const g=__t.g;g.dashes=0;g.dashCd=g.s.dashCd-.1}');await p.keyboard.press('Space');await p.wait_for_timeout(300);ok('early dash press is buffered',await p.evaluate('__t.g.run.dashes')==1)
        await p.keyboard.down('KeyD');await p.evaluate("()=>window.dispatchEvent(new Event('blur'))");await p.wait_for_timeout(150);ok('losing focus pauses',await p.evaluate("__t.UI.screen()")=='pause');await p.keyboard.up('KeyD');await p.keyboard.press('Escape');await p.wait_for_timeout(100);x=await X(p);await p.wait_for_timeout(200);ok('no stuck key afterwards',abs((await X(p))[0]-x[0])<2)
        # quitting while an upgrade is about to open must not leave it over the menu
        await p.evaluate("()=>{const g=__t.g;g.offer();__t.go.home()}");await p.wait_for_timeout(400);ok('no upgrade screen over the menu',await p.evaluate("__t.UI.screen()")=='home')
        # ---- every challenge starts, draws and ends ----
        ids=await p.evaluate("import('/js/challenges.js').then(m=>m.CH_IDS)");ok('at least 15 challenges',len(ids)>=15,len(ids))
        for i in ids:
            await begin(p);await p.evaluate(f"()=>{{const g=__t.g;g.wave=6;g.plan=[];g.hp=g.s.maxHp=9;g.inc={{ids:['{i}'],t:.05}};window.__n=setInterval(()=>{{if(__t.phase==='play')for(let k=0;k<2;k++)__t.g.update(1/60,__t.bot())}},8)}}");await p.wait_for_timeout(450 if i=='zone' else 1300);await shot(p,'ch_'+i);has=await p.evaluate(f"__t.g.has('{i}')")
            for _ in range(60):
                await p.wait_for_timeout(100)
                if not await p.evaluate(f"__t.g.has('{i}')"):break
            await p.wait_for_timeout(500);await p.evaluate('()=>clearInterval(window.__n)');ok('challenge '+i,has and not await p.evaluate(f"__t.g.has('{i}')") and await p.evaluate('__t.g.inset<2'))
        # ---- screens ----
        await p.evaluate("()=>{__t.store.coins=5000;__t.store.xp=20000;__t.go.home()}");await p.wait_for_timeout(600);await shot(p,'d_home')
        for k in['locker','season','missions','ranks','profile','settings']:
            await p.click(f'[data-a="open:{k}"]');await p.wait_for_timeout(500);await shot(p,'d_'+k);ok('screen '+k,await p.evaluate('__t.UI.screen()')==k and await p.evaluate("document.querySelector('.sheet').scrollWidth<=innerWidth"));await p.keyboard.press('Escape');await p.wait_for_timeout(120)
        await p.click('[data-a="open:locker"]')
        for t in['skin','color','trail','burst','theme','fit']:await p.click(f'[data-a="tab:{t}"]');await p.wait_for_timeout(700);await shot(p,'l_'+t)
        await p.click('[data-a="tab:theme"]');await p.click('[data-a="pick:paper"]');await p.click('[data-a=use]');await p.wait_for_timeout(300);ok('buy and wear a theme',await p.evaluate("__t.store.eq.theme")=='paper');await p.keyboard.press('Escape');await p.wait_for_timeout(700);await shot(p,'d_home_paper')
        for th in['paper','arcade','blueprint','sakura','abyssal','solar','toxic','candy','haunt','aurora']:
            await p.evaluate(f"()=>{{const s=__t.store;s.eq={{...s.eq,theme:'{th}'}};__t.go.theme()}}");await begin(p,'bossrush');await p.evaluate("()=>{const g=__t.g;g.hp=g.s.maxHp=9;g.mult=5;for(let i=0;i<430;i++)g.update(1/60,__t.bot())}");await p.wait_for_timeout(200);await shot(p,'t_'+th)
        # ---- nickname, ranking, champion ----
        await p.evaluate("()=>{const s=__t.store;s.eq={...s.eq,theme:'worlds'};__t.go.theme();__t.go.home()}");await p.click('[data-a="open:profile"]');await p.click('[data-a=nick]');await p.fill('#nm','sh1t');await p.keyboard.press('Enter');ok('bad nickname refused','different' in await p.inner_text('#ne'));await p.fill('#nm',NICK);await p.keyboard.press('Enter');await p.wait_for_timeout(500);ok('nickname saved',await p.evaluate("!!__t.store.acct&&__t.store.nick")==NICK)
        await begin(p,'endless','hairline');await p.wait_for_timeout(4300);await p.evaluate("()=>{const g=__t.g;g.tape.bytes=()=>({get length(){throw 0},toString(){throw 0}});g.score=900;g.finish(false)}");await p.wait_for_timeout(1200);t=await p.inner_text('#rk2');ok('world rank after a run','1st today' in t,t);await shot(p,'d_results');await p.click('#rk2 [data-a=write]');await p.fill('#nm','see www.evil.com');await p.keyboard.press('Enter');ok('link refused','not allowed' in await p.inner_text('#ne'));await p.fill('#nm','Hello from the top. Come and get me!');await p.keyboard.press('Enter');await p.wait_for_selector('.dcard');ok('three rules to choose from',await p.locator('.dcard .way').count()==3);await p.click('.dcard .way >> nth=1');await p.wait_for_selector('#champ');await p.wait_for_timeout(400);ok('tomorrow shows the choice','Tomorrow: ' in await p.inner_text('#champ'));t=await p.inner_text('#champ');ok('champion message on the menu',"Today's top score ("+NICK+"): Hello from the top. Come and get me!" in t.replace('\n',' '),t);await shot(p,'d_champ')
        o=await page(b,390,780,True);await o.wait_for_timeout(500);ok('another player sees it','Hello from the top' in await o.inner_text('#champ'));await shot(o,'m_champ');await o.click('[data-a=report]');await o.wait_for_timeout(300);ok('report works','Reported' in await o.inner_text('#champ'))
        await p.click('[data-a="open:ranks"]');await p.click('[data-a="m:endless"]');await p.click('[data-a="d:hairline"]');await p.wait_for_timeout(500);ok('ranking lists the player',NICK in await p.inner_text('#rk'));await shot(p,'d_ranks2')
        # ---- finish a run in each mode through the real flow ----
        for m in['adventure','rush','bossrush','daily','event','rival','training']:
            await begin(p,m);await p.wait_for_timeout(300);await p.evaluate("()=>{const g=__t.g;while(g.state==='upgrade')g.choose(0);__t.UI.hide();g.hp=1;g.s.maxHp=1;g.phoenix=false;g.inv=0;g.dashT=0;if(g.mode==='rush'||g.mode==='training')g.finish(true);else g.hit({kind:'bullet'})}");await p.wait_for_timeout(1900);ok('results after '+m,await p.evaluate('__t.UI.screen()')=='results')
        ok('desktop has no errors',not p.errs,p.errs[:4])
        # ---- touch ----
        for nm,w,h in(('phone',390,780),('phone_side',844,390),('tablet',820,1180),('tablet_side',1180,820)):
            m=o if nm=='phone' else await page(b,w,h,True);cdp=await m.context.new_cdp_session(m);T=lambda ty,pts,c=cdp:c.send('Input.dispatchTouchEvent',dict(type=ty,touchPoints=pts))
            await m.wait_for_timeout(300);await shot(m,nm+'_home');fit=await m.evaluate("(()=>{const p=document.querySelector('.play').getBoundingClientRect(),n=document.querySelector('.nav').getBoundingClientRect();return[p.bottom<=innerHeight,n.right<=innerWidth+1,document.querySelector('#slot-home').getBoundingClientRect().width]})()");ok(nm+' menu fits',fit[1] and (fit[0] or nm=='phone_side') and fit[2]>100,fit)
            await begin(m);await m.evaluate(SAFE);await m.evaluate('()=>{__t.g.player.x=700}');await T('touchStart',[dict(x=w*.3,y=h*.7,id=1)]);await T('touchMove',[dict(x=w*.3-50,y=h*.7,id=1)]);await m.wait_for_timeout(500);await shot(m,nm+'_play')
            await m.wait_for_timeout(2100);ok(nm+' joystick held still reaches the wall',(await X(m))[0]==14,await X(m))
            await T('touchMove',[dict(x=w*.3+60,y=h*.7,id=1)]);await m.wait_for_timeout(120);d=await m.evaluate("(()=>{const r=document.querySelector('#b-dash').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()");await T('touchStart',[dict(x=w*.3+60,y=h*.7,id=1),dict(x=d[0],y=d[1],id=2)]);await m.wait_for_timeout(120);ok(nm+' dash while steering',await m.evaluate('__t.g.run.dashes')==1);await T('touchEnd',[]);await m.wait_for_timeout(100);x=await X(m);await m.wait_for_timeout(200);ok(nm+' stops on release',abs((await X(m))[0]-x[0])<2 and await m.evaluate("document.querySelector('#joy').hidden"))
            await m.evaluate("()=>{const g=__t.g;g.offer()}");await m.wait_for_timeout(500);await shot(m,nm+'_up');await m.evaluate("()=>{const g=__t.g;g.choose(0);__t.UI.hide();g.hp=1;g.inv=0;g.s.maxHp=1;g.hit({kind:'bullet'})}");await m.wait_for_timeout(1900);await shot(m,nm+'_results');await m.evaluate('()=>__t.go.home()')
            for k in['locker','season','ranks','profile','settings','missions']:
                await m.click(f'[data-a="open:{k}"]');await m.wait_for_timeout(350);await shot(m,nm+'_'+k);ok(f'{nm} {k} has no sideways scroll',await m.evaluate("document.querySelector('.sheet').scrollWidth<=innerWidth+1"));await m.click('[data-a=back]')
            await m.evaluate("()=>{__t.store.set.drag=true}");await begin(m);await m.evaluate(SAFE);x=await X(m);await T('touchStart',[dict(x=w*.3,y=h*.7,id=1)]);await T('touchMove',[dict(x=w*.3+30,y=h*.7,id=1)]);await m.wait_for_timeout(300);ok(nm+' drag steering',(await X(m))[0]>x[0]+15);await T('touchEnd',[]);ok(nm+' has no errors',not m.errs,m.errs[:4])
        await b.close()
    print(f'{len(bad)} failed',bad);sys.exit(1 if bad else 0)
asyncio.run(main())
