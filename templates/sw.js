self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cook-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
  if (e.request.method==='GET' && new URL(e.request.url).origin===location.origin)
    e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true})))
})
