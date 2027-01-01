// The game as an app: stored copy for offline play, quiet updates, and adding it to the home screen.
const built=typeof document!=='undefined'&&!!document.querySelector('script[src^="/a/"]');let ready=false,touched=false;
export function keepCopy(atHome){
  if(!built||!('serviceWorker'in navigator))return;const sw=navigator.serviceWorker,had=!!sw.controller;
  for(const k of['pointerdown','keydown'])addEventListener(k,()=>{touched=true},{once:true,capture:true});
  sw.addEventListener('controllerchange',()=>{if(!had)return;ready=true;if(!touched&&atHome())fresh()});
  const go=()=>sw.register('/sw.js',{updateViaCache:'none'}).then(r=>{let at=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-at>18e5){at=Date.now();r.update().catch(()=>{})}})}).catch(()=>{});
  setTimeout(go,1500);
}
// A new release is on the device: open it, at a quiet moment and never twice in a row.
export function fresh(){if(!ready)return false;try{const n=+sessionStorage.getItem('fresh')||0;if(Date.now()-n<6e4)return false;sessionStorage.setItem('fresh',Date.now())}catch(e){return false}location.reload();return true}
// ---------- home screen ----------
const ua=typeof navigator==='undefined'?'':navigator.userAgent;
export const ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1;
// The browser inside another app. Google does not sign anyone in there, and its storage can be emptied at any time.
export const inside=(u=ua)=>/Instagram/i.test(u)?'Instagram':/musical_ly|Bytedance|TikTok|\btrill/i.test(u)?'TikTok':/FBAN|FBAV|FB_IAB/.test(u)?'Facebook':/Snapchat/.test(u)?'Snapchat':/Twitter/i.test(u)?'X':/; wv\)/.test(u)?'this app':'';
// The address that makes the phone open url in its own browser.
export const outside=(url,u=ua)=>/Android/.test(u)?url.replace(/^https?/,'intent')+'#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end':url.replace(/^https/,'x-safari-https');
export const installed=()=>navigator.standalone===true||['standalone','fullscreen','minimal-ui'].some(m=>m!=='fullscreen'?matchMedia(`(display-mode:${m})`).matches:matchMedia('(display-mode:fullscreen)').matches&&!document.fullscreenElement);
export const canAsk=()=>!!window.__bip;
export async function ask(){const e=window.__bip;if(!e)return null;window.__bip=null;try{e.prompt();return(await e.userChoice).outcome==='accepted'}catch(x){return null}}
