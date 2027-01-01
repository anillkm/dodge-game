"""Daily gift, saving goal, trying an item, and the start watcher. Needs the test server on 8080."""
from playwright.sync_api import sync_playwright as P
# A made-up score cannot match its tape, so these runs are sent without one. The test server lets that through.
U='http://localhost:8080/index.html?test'
with P() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1148,'height':700});er=[];g.on('pageerror',lambda e:er.append(str(e)+str(e.stack)[:400]));g.goto(U);g.wait_for_function('window.__t')
    g.evaluate("()=>{const s=__t.store;s.tut=true;s.asked=99;s.coins=5000;s.stats.coinsTotal=5000;__t.UI.open('locker',__t.go)}");g.click('[data-a="tab:skin"]');g.click('[data-a="pick:firstecho"]');g.click('[data-a=goal]');g.click('[data-a=try]');g.wait_for_timeout(700)
    assert g.evaluate("__t.g.o.cos.skin")=='firstecho' and g.evaluate("__t.store.eq.skin")!='firstecho';g.screenshot(path='/tmp/x1.png');g.evaluate("__t.go.home()");g.wait_for_timeout(200);assert g.evaluate("__t.g.o.cos.skin")!='firstecho';assert 'The First Echo' in g.inner_text('.goal');g.screenshot(path='/tmp/x2.png')
    c0=g.evaluate("__t.store.coins")
    for i in range(2):
        g.evaluate("()=>{__t.store.mode='endless';__t.begin()}");g.wait_for_timeout(300);g.evaluate("()=>{__t.g.score=100;__t.g.finish(false)}");g.wait_for_selector('.big');t=g.inner_text('.card');assert ('Daily gift 1 of 7' in t)==(i==0),t
    assert g.evaluate("__t.store.gift.n")==1
    g.evaluate("()=>{__t.go.home();window.__up=0;__t.begin();window.__fail('late')}");assert g.evaluate("!!__t.g&&!document.querySelector('.nojs button')"),'a running game is never replaced'
    c=b.new_context(viewport={'width':1148,'height':700});g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)+str(e.stack)[:400]));n=[0]
    def flaky(r):
        n[0]+=1;r.abort() if n[0]==1 else r.continue_()
    g.route('**/api/end',lambda r:r.abort());g.route('**/api/home*',lambda r:r.abort());g.route('**/api/submit',flaky);g.goto(U);g.wait_for_function('window.__t')
    import random;g.evaluate("async n=>{const L=await import('/js/leaderboard.js');await L.setName(n);__t.store.tut=true;__t.store.mode='endless';__t.begin()}",'Ex'+str(random.randint(10**5,10**6)));g.wait_for_timeout(1200);g.evaluate("()=>{__t.g.tape.bytes=()=>({get length(){throw 0},toString(){throw 0}});__t.g.score=300;__t.g.finish(false)}");g.wait_for_selector('#rk2 b',timeout=9000);assert 'World rank' in g.inner_text('#rk2'),'a blocked counter or one failed request must not cost the ranking'
    assert not er,er;b.close();print('extras ok')
