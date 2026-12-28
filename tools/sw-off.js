// The off switch: put {"on":false} into tools/offline.json and publish. Every device then drops its stored copy.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('echoskim-'))await caches.delete(k);await self.registration.unregister()})()));
