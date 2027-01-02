// Keeps one complete release on the device, so the game opens offline, on slow networks and where the address is blocked.
// A release is stored whole or not at all. Pages only ever get files of one release. Made by tools/release.mjs.
const ID='__ID__',FILES=__FILES__,SUMS=__SUMS__,CDN='',C='echoskim-'+ID;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C);
  try{await Promise.all(FILES.map(async f=>{let r;const s=SUMS[f]; // a file with a known sum may come from what the browser just loaded, or from our other address. The style sheet differs there, so it comes from here
    for(let i=0;i<3;i++)try{const far=s&&CDN&&!i&&!f.endsWith('.css'),a=new AbortController(),w=far&&setTimeout(()=>a.abort(),15000);r=await fetch((far?CDN+f:f)+(/^\/fonts/.test(f)?'?v=2':''),{cache:s&&!i?'default':'reload',credentials:'same-origin',signal:a.signal,...(s?{integrity:s}:{})});if(r.ok){const h=new Headers(r.headers);h.delete('content-encoding');h.delete('content-length');r=new Response(await r.blob(),{headers:h});clearTimeout(w);break}}catch(x){if(i>1)throw x;await new Promise(d=>setTimeout(d,800*(i+1)))}
    if(!r||!r.ok)throw new Error(f);const t=await r.clone().text();if(f==='/'&&!t.includes('/a/'+ID+'/'))throw new Error('another release');await c.put(f,r)}))}
  catch(x){await caches.delete(C);throw x}
  await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('echoskim-')&&k!==C)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin&&u.origin!==CDN||u.pathname.startsWith('/api/'))return;
  const page=q.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html');
  if(page&&u.searchParams.has('r')){e.respondWith(fetch(q).catch(()=>caches.match('/',{cacheName:C})));return} // "Try again" asks the network first
  const key=page?'/':FILES.includes(u.pathname)?u.pathname:null;if(!key)return;
  e.respondWith(caches.match(key,{cacheName:C}).then(r=>r||fetch(q)));
});
