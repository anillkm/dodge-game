# How the controls feel, in numbers: speed up, stop, diagonals, dash direction, second finger, rebound keys, lost focus.
from playwright.sync_api import sync_playwright as P
U='http://localhost:8080/index.html?test'
SIM="""async()=>{const{Game}=await import('/js/game.js'),{DIFFS}=await import('/js/content.js'),out={};
 const mk=()=>{const g=new Game({mode:'training',drill:'bullets',diff:DIFFS[1],seed:1,headless:true});g.hazards.length=0;g.state='play';g.main={g:{next:()=>({value:9})},w:1e9};g.gap=1e9;g.inv=1e9;g.player.x=g.player.y=400;return g},i=(mx,my,d)=>({mx,my,focus:false,dash:!!d,target:null}),v=g=>Math.hypot(g.player.vx,g.player.vy);
 for(const hz of[60,120]){const g=mk(),sp=g.s.speed,dt=1/hz+1e-9;let n=0;while(v(g)<sp*.95&&n<99){g.update(dt,i(1,0));n++}let x=g.player.x;out['up'+hz]=n/hz;for(let k=0;k<hz/2;k++)g.update(dt,i(1,0));out['top'+hz]=v(g)/sp;x=g.player.x;n=0;while(v(g)>0&&n<99){g.update(dt,i(0,0));n++}out['stop'+hz]=n/hz;out['glide'+hz]=g.player.x-x}
 {const g=mk(),dt=1/60;for(let k=0;k<30;k++)g.update(dt,i(1,1));out.diag=v(g)/g.s.speed;g.update(dt,i(1,0));g.update(dt,i(1,0));for(let k=0;k<6;k++)g.update(dt,i(0,0));out.face=[g.player.fx,g.player.fy];for(let k=0;k<30;k++)g.update(dt,i(1,0));out.face2=[g.player.fx,g.player.fy]}
 {const g=mk();g.player.fx=0;g.player.fy=-1;g.dashes=1;g.update(1/60,i(0,0,1));g.update(1/60,i(1,0));for(let k=0;k<12;k++)g.update(1/60,i(1,0));out.late=[g.player.x-400,g.player.y-400]}return out}"""
with P() as p:
    b=p.chromium.launch();E=[];c=b.new_context(viewport={'width':844,'height':390},has_touch=True);g=c.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('window.__t')
    r=g.evaluate(SIM);print({k:(round(v,3) if not isinstance(v,list) else [round(x,2) for x in v]) for k,v in r.items()})
    for h in('60','120'):assert r['up'+h]<=.06 and r['stop'+h]<=.07 and r['glide'+h]<6 and .999<r['top'+h]<1.001,r
    assert .999<r['diag']<1.001 and abs(r['face'][0]-r['face'][1])<.2 and r['face2'][1]<.05,r
    assert r['late'][0]>90 and abs(r['late'][1])<45,r
    I="import('/js/input.js')"
    g.evaluate("__t.store.tut=true;__t.store.stats.runs=3;__t.begin({mode:'training',diff:'calm',drill:'bullets',drillK:1})");g.wait_for_timeout(300)
    ev=lambda t,i,x,y:g.evaluate("([t,i,x,y])=>document.getElementById('cv').dispatchEvent(new PointerEvent(t,{pointerId:i,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}))",[t,i,x,y])
    st=lambda:g.evaluate(I+".then(m=>({d:m.input.dash,j:m.input.joy&&m.input.joy.mx,mx:m.input.mx}))")
    n=lambda:g.evaluate("__t.g.dashN")
    ev('pointerdown',1,150,250);ev('pointerdown',2,165,260);g.wait_for_timeout(120);assert n()==0,'one thumb as two touches'
    ev('pointerup',2,165,260);ev('pointermove',1,200,250);assert st()['j']>.9;ev('pointerdown',3,600,200);g.wait_for_timeout(120);assert n()==1,'second finger dashes'
    ev('pointerup',1,200,250);assert st()['j']==0;ev('pointermove',3,540,200);assert st()['j']<-.9,'the other finger takes over'
    ev('pointermove',3,300,200);ev('pointermove',3,368,200);assert st()['j']>.3,'turns back at once';ev('pointerup',3,345,200);g.wait_for_timeout(60);assert st()['j'] is None and st()['mx']==0
    # KeyX is a spare dash key until the player gives it another job
    g.evaluate("__t.store.set.keys.left='KeyX'");g.keyboard.down('x');g.wait_for_timeout(80);assert st()['mx']==-1 and n()==1;g.evaluate("window.dispatchEvent(new Event('blur'))");g.wait_for_timeout(50);assert g.evaluate("__t.g.state")=='play';g.evaluate(I+".then(m=>m.poll())");assert st()['mx']==0,'no stuck key';g.keyboard.up('x')
    assert not E,E;print('controls ok')
