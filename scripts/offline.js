// The build supplies version and files. Keep this release intact until
// the last game using it closes, including other tabs on the same origin.
const scope=self.registration.scope
const prefix='haumea:'+scope+':'
const name=prefix+version
const paths=new Set(files.map(path=>new URL(path,scope).href))
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(name)
    const pending=paths.values()
    async function download(){
      for(const url of pending){
        const response=await fetch(url,{cache:'no-cache',priority:'low'})
        if(!response.ok)throw Error('Missing asset: '+url)
        await cache.put(url,response)
      }
    }
    // Installation only succeeds when all three queues have drained.
    await Promise.all([download(),download(),download()])
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||req.headers.has('range'))return
  const url=new URL(req.url)
  url.search=''
  const key=url.href===scope?scope+'index.html':url.href
  if(!paths.has(key))return
  event.respondWith(caches.open(name).then(cache=>cache.match(key)).then(hit=>hit||fetch(req)))
})
