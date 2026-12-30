// Keeps the game on the phone. A new version is only swapped in when the player taps "Save and update".
const SHELL='coo-shell',MEDIA='coo-media',FILES=['index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
async function grab(v){const got=await Promise.all(FILES.map(async f=>{const r=await fetch(f+'?v='+(v||Date.now()),{cache:'reload'});if(!r.ok)throw Error(f);return[f,r]}));
  if(v){const t=await got[0][1].clone().text();if(!t.includes('BUILD='+v+','))throw Error('not ready')}   // the new page must really be the new one
  const c=await caches.open(SHELL);for(const[f,r]of got)await c.put(f,r)}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{const c=await caches.open(SHELL);if(!await c.match('index.html'))await grab()})())});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data&&e.data.update)e.waitUntil(grab(e.data.update).then(()=>e.ports[0].postMessage(true),()=>e.ports[0].postMessage(false)))});
async function media(q){const c=await caches.open(MEDIA),k=q.url.split('?')[0];let r=await c.match(k);if(!r){r=await fetch(k);if(!r.ok)return r;try{await c.put(k,r.clone())}catch(x){}}
  const h=/bytes=(\d*)-(\d*)/.exec(q.headers.get('range')||'');if(!h)return r;const b=await r.arrayBuffer(),n=b.byteLength,a=h[1]===''?Math.max(0,n-h[2]):+h[1],z=h[1]===''||h[2]===''?n-1:Math.min(+h[2],n-1);
  if(a>=n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Range':`bytes ${a}-${z}/${n}`,'Content-Length':String(z-a+1)}})}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(u.origin===location.origin){if(u.pathname.endsWith('version.json')||u.pathname.endsWith('sw.js'))return;
    if(u.pathname.endsWith('.mp3')){e.respondWith(media(q));return}
    const f=q.mode==='navigate'?'index.html':u.pathname.split('/').pop();if(FILES.includes(f))e.respondWith(caches.open(SHELL).then(c=>c.match(f)).then(r=>r||fetch(q)));return}
  if(u.hostname.endsWith('gstatic.com')||u.hostname==='fonts.googleapis.com')e.respondWith(caches.open(MEDIA).then(async c=>{const r=await c.match(q);if(r)return r;const n=await fetch(q);if(n.ok)c.put(q,n.clone());return n}))});
