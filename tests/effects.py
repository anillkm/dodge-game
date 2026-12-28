# The effects setting: one button, three levels, applied at once and saved. The run itself is identical in all three.
from playwright.sync_api import sync_playwright as P
with P() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':844},locale='tr-TR');E=[];g.on('pageerror',lambda e:E.append(str(e)));U='http://localhost:8080/index.html?test'
    g.goto(U);g.wait_for_function('window.__t');assert g.evaluate("__t.store.set.fx")==2
    g.evaluate("__t.UI.open('settings',__t.go)")
    for v,n in((0,'En az'),(1,'Sade'),(2,'Tam'),(0,'En az')):
        g.click(f'[data-a="fx:{v}"]');assert g.evaluate("document.documentElement.dataset.fx")==str(v);assert g.inner_text(f'[data-a="fx:{v}"]').strip().lower()==n.lower(),g.inner_text(f'[data-a="fx:{v}"]')
    assert g.evaluate("document.documentElement.scrollWidth<=innerWidth");g.reload();g.wait_for_function('window.__t');assert g.evaluate("__t.store.set.fx")==0
    r=g.evaluate("""async()=>{const{Game}=await import('/js/game.js'),{botInput}=await import('/js/bot.js'),{DIFFS}=await import('/js/content.js'),{setFx}=await import('/js/draw.js'),out=[];const c=document.createElement('canvas').getContext('2d');
      for(const f of[2,1,0]){setFx(f);const G=new Game({mode:'endless',diff:DIFFS[2],seed:77,cos:{skin:'firstecho',trail:'creation',burst:'nova',color:'#ffe14d',theme:'genesis',aura:'genesis'},hooks:{upgrade:(l,x)=>x.choose(0)}});for(let i=0;i<2400;i++){G.update(1/60,botInput(G));if(i%40===0)G.draw(c)}out.push([G.run.score,G.wave,G.run.hits,G.player.x,G.player.y,G.hazards.length].join())}return out}""")
    assert len(set(r))==1,r
    c=b.new_context(reduced_motion='reduce');h=c.new_page();h.goto(U);h.wait_for_function('window.__t');assert h.evaluate("__t.store.set.fx")==0
    h.evaluate("localStorage.clear();localStorage.setItem('x','1')");assert not E,E;print('effects ok')
