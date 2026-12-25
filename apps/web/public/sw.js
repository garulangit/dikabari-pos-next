const assets='dikabari-static-v1'
self.addEventListener('install',event=>event.waitUntil(caches.open(assets).then(cache=>cache.add('/offline.html'))))
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin)return
 if(r.mode==='navigate')event.respondWith(fetch(r).catch(()=>caches.match('/offline.html')))
 else if(/^\/assets\/[^/]+\.(js|css|woff2)$/.test(u.pathname))event.respondWith((async()=>{
 const cache=await caches.open(assets)
 const hit=await cache.match(r)
 if(hit)return hit
 const res=await fetch(r)
 if(res.ok && (await cache.keys()).length<41)await cache.put(r,res.clone())
 return res
 })())
})
