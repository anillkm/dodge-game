# Random taps, keys, resizes, lost connections and reloads. Nothing may throw, freeze or lose progress.
import random,sys
from playwright.sync_api import sync_playwright as P
SEED=int(sys.argv[1]) if len(sys.argv)>1 else 1;N=int(sys.argv[2]) if len(sys.argv)>2 else 500;R=random.Random(SEED)
with P() as p:
    b=p.chromium.launch();E=[];log=[]
    for loc,(w,h),touch in(('tr-TR',(390,844),True),('en-US',(1280,760),False)):
        c=b.new_context(viewport={'width':w,'height':h},locale=loc,has_touch=touch);g=c.new_page();g.on('pageerror',lambda e:E.append((list(log[-6:]),(str(e)+' '+' '.join((e.stack or '').split('\n')[1:5]))[:700])));g.on('dialog',lambda d:d.accept())
        g.goto('http://localhost:8080/index.html?test');g.wait_for_function('window.__t');g.evaluate("const s=__t.store;s.tut=true;s.coins=90000;s.xp=60000;s.stats.runs=9;s.world=4;__t.go.home()");top=0
        for i in range(N):
            k=R.random()
            try:
                if k<.62:
                    a=g.evaluate("r=>{const l=[...document.querySelectorAll('button:not([disabled])')].filter(b=>b.offsetParent&&!/lang|reset|wipe|^del$|out$|delete|forget|google|import|file|^goto/.test(b.dataset.a||''));if(!l.length)return null;const b=l[Math.floor(r*l.length)];const n=b.dataset.a||b.id;b.click();return n}",R.random());log.append(a)
                elif k<.8:x=R.choice(['Escape','Space','KeyP','KeyR','ArrowLeft','ArrowUp','Enter','Tab','Digit1','KeyM']);log.append(x);g.keyboard.press(x)
                elif k<.86:log.append('end');g.evaluate("()=>{const g=__t.g;if(document.body.classList.contains('playing')&&g.state==='play'){g.score+=Math.random()*9000;g.finish(Math.random()<.3)}}")
                elif k<.9:log.append('size');g.set_viewport_size({'width':R.choice([w,h,360,820]),'height':R.choice([h,w,640,1180])})
                elif k<.93:log.append('net');c.set_offline(R.random()<.5)
                elif k<.94:c.set_offline(False);log.append('reload');g.reload();g.wait_for_function('window.__t')
                else:g.wait_for_timeout(R.choice([30,120,400]))
            except Exception as x:
                if 'Timeout' in str(x):E.append((list(log[-6:]),'frozen'));break
            if i%50==49:
                r=g.evaluate("()=>({r:__t.store.stats.runs||0,ui:!!document.querySelector('#ui>*')||document.body.classList.contains('playing'),nan:JSON.stringify(__t.store).includes('null,\"xp\"')||!(__t.store.coins>=0)||!(__t.store.xp>=0)})")
                if r['r']<top or not r['ui'] or r['nan']:E.append((list(log[-8:]),r))
                top=r['r']
        c.close()
    for e in E[:6]:print(e)
    assert not E,len(E);print('monkey ok')
