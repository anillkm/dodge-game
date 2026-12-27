"""Old address -> new address: progress arrives once, and newer progress is never overwritten."""
import asyncio,http.server,threading,os
from playwright.async_api import async_playwright
root=os.path.join(os.path.dirname(__file__),'..');page=open(os.environ.get('MOVE_PAGE',root+'/index.html')).read().replace('https://echoskim.pages.dev/','http://localhost:8080/index.html?test')
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        b=(page if 'seed' not in s.path else '<p>seed').encode();s.send_response(200);s.send_header('content-type','text/html');s.end_headers();s.wfile.write(b)
    def log_message(s,*a):pass
threading.Thread(target=http.server.HTTPServer(('127.0.0.1',8099),H).serve_forever,daemon=True).start()
OLD='http://127.0.0.1:8099/'
SAVE="""{v:1,nick:'Eski',acct:{id:'p-1',key:'k1'},xp:5000,coins:321,own:['skin:delta'],eq:{skin:'delta',trail:'line',burst:'shatter',color:'sun',theme:'worlds'},best:{'endless:standard':777},stats:{runs:12,coinsTotal:441,bestAny:777},ach:{first:5},boards:{'endless:standard':Array.from({length:20},(_,i)=>({name:'Eski',score:777-i,wave:3,at:i}))},missions:{},world:2,tut:true,set:{lefty:true}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();c=await b.new_context();g=await c.new_page();g.on('dialog',lambda d:asyncio.create_task(d.accept()));g.on('pageerror',lambda e:print('ERR',e))
        async def go():await g.goto(OLD);await g.wait_for_url('**/localhost:8080/**');await g.wait_for_function('window.__t');await g.wait_for_timeout(300);return await g.evaluate("(()=>{const s=__t.store;return[s.nick,s.xp,s.coins,s.stats.runs,s.eq.skin,s.set.lefty,s.world,s.acct&&s.acct.id,location.hash]})()")
        r=await go();print('nothing to bring',r);assert r[1]==0
        await g.evaluate("localStorage.clear()");await g.goto(OLD+'seed');await g.evaluate(f"localStorage.setItem('echoskim.v1',JSON.stringify({SAVE}))")
        r=await go();print('first visit',r);assert r==['Eski',5000,351,12,'delta',True,2,'p-1','']
        await g.evaluate("()=>{const s=__t.store;s.xp=6000;s.stats.runs=14;s.stats.coinsTotal=500;s.coins=380}");await g.evaluate("import('/js/store.js').then(m=>m.save())")
        r=await go();print('second visit',r);assert r[1]==6000 and r[3]==14 and r[2]==380
        d=await b.new_context();g=await d.new_page();g.on('dialog',lambda d:asyncio.create_task(d.accept()));await g.goto('http://localhost:8080/index.html?test');await g.wait_for_function('window.__t');await g.evaluate("()=>{const s=__t.store;s.xp=100;s.stats.runs=2;s.stats.coinsTotal=50;s.coins=50;s.nick='Yeni';s.acct={id:'p-2',key:'k2'}}");await g.evaluate("import('/js/store.js').then(m=>m.save())")
        await g.goto(OLD+'seed');await g.evaluate(f"localStorage.setItem('echoskim.v1',JSON.stringify({SAVE}))");r=await go();print('played on both',r,await g.evaluate('__t.store.alt'));assert r[1]==5100 and r[3]==14 and r[0]=='Yeni' and r[2]==401
        await b.close();print('transfer ok')
asyncio.run(main())
