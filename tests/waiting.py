# A run that started online and ended without a connection reaches the ranking later. Also the home screen button and hint.
from playwright.sync_api import sync_playwright as P
with P() as p:
    b=p.chromium.launch();E=[]
    c=b.new_context(viewport={'width':390,'height':844},locale='tr-TR',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',has_touch=True);g=c.new_page();g.on('pageerror',lambda e:E.append(str(e)));U='http://localhost:8080/index.html?test'
    g.goto(U);g.wait_for_function('window.__t')
    r=g.evaluate("""async()=>{const L=await import('/js/leaderboard.js'),{store}=await import('/js/store.js');await L.setName('Bekle'+Math.floor(Math.random()*1e6));const t=await L.startRun('rush','calm'),f=window.fetch,run={score:900,time:31,waves:2,wave:3,grazes:5,echo:0,phase:0,events:0,upgrades:[],log:[]};window.fetch=()=>Promise.reject(new TypeError('x'));
      const a=await L.submit(run,'rush','calm',t),n=JSON.parse(localStorage.getItem('echoskim.waiting')||'[]');window.fetch=f;return{why:a.why,n:n.length,key:JSON.stringify(n).includes(store.acct.key),again:null,t:!!t}}""")
    assert r['t'] and r['n']==1 and not r['key'] and 'saved on this device' in r['why'],r
    s=g.evaluate("""async()=>{const L=await import('/js/leaderboard.js');let hit=0;const f=window.fetch;window.fetch=(u,o)=>{if(String(u).includes('submit'))hit++;return f(u,o)};await L.sendWaiting();return[hit,localStorage.getItem('echoskim.waiting')]}""");assert s==[1,None],s
    assert g.query_selector('.apphint') is None;g.evaluate("__t.store.stats.runs=3;__t.go.home()");assert 'ana ekran' in g.inner_text('.apphint').lower();g.screenshot(path='/tmp/hint.png')
    g.evaluate('window.__bip=null');g.click('[data-a="app"]');assert 'Paylaş' in g.inner_text('.over');g.screenshot(path='/tmp/steps.png');g.click('[data-a="ok"]');assert g.query_selector('.apphint') is None
    g.evaluate("__t.UI.open('settings',__t.go)");g.click('[data-a="app"]');g.click('[data-a="ok"]');assert g.query_selector('.sheet');assert g.evaluate("document.documentElement.scrollWidth<=innerWidth");assert not E,E;print('waiting scores and home screen ok')
