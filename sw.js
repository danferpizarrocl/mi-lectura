/* La versión llega en la dirección (sw.js?v=X) desde APP_VERSION: cada versión nueva renueva la copia sin internet. */
var V=new URL(location.href).searchParams.get('v')||'0',APP='mi-lectura-app-'+V,LECT='mi-lectura-lectores-1';
var BASE=['./','calc.js','boleta.js','foto.js','visor.js','manifest.webmanifest','icon-192.png','icon-512.png','fuentes/barlow-500.woff2','fuentes/barlow-600.woff2','fuentes/barlow-700.woff2','fuentes/barlow-condensed-600.woff2','fuentes/barlow-condensed-700.woff2'];
/* Lectores de PDF y de fotos: pesan más y casi no cambian. Si cambian, se sube el número de LECT. */
var LECTORES=['vendor/pdf.js','vendor/pdf.worker.js','vendor/ocr/tesseract.js','vendor/ocr/worker.js','vendor/ocr/spa-datos.js','vendor/ocr/tesseract-core-simd-lstm.wasm.js'];
self.addEventListener('install',function(e){self.skipWaiting();
  e.waitUntil(caches.open(APP).then(function(c){return c.addAll(BASE.map(function(u){return new Request(u,{cache:'reload'})}))}))});
/* Solo borra copias viejas de esta app: en el mismo sitio hay otras. */
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(l){return Promise.all(l.filter(function(k){return k.indexOf('mi-lectura-')===0&&k!==APP&&k!==LECT}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
  /* Los lectores se bajan aparte, sin retrasar la app. */
  caches.open(LECT).then(function(c){return LECTORES.reduce(function(p,u){return p.then(function(){return c.match(u)}).then(function(r){return r||c.add(u)}).catch(function(){})},Promise.resolve())})});
function guardada(n,q){return caches.open(n).then(function(c){return c.match(q,{ignoreSearch:true})})}
self.addEventListener('fetch',function(e){var q=e.request,u=new URL(q.url),b=new URL('./',location.href);
  if(q.method!=='GET'||u.origin!==b.origin||u.pathname.indexOf(b.pathname)!==0)return;
  if(u.pathname.indexOf('/vendor/')>0)return e.respondWith(guardada(LECT,q).then(function(r){return r||fetch(q).then(function(x){if(x.ok){var y=x.clone();caches.open(LECT).then(function(c){c.put(q.url,y)})}return x})}));
  /* Primero la versión nueva; sin internet o con mala señal, la guardada. */
  var k=q.mode==='navigate'?new Request('./'):q;
  e.respondWith(new Promise(function(ok,mal){var t=setTimeout(function(){guardada(APP,k).then(function(r){if(r)ok(r)})},3500);
    fetch(q,{cache:'no-cache'}).then(function(x){clearTimeout(t);if(x.ok){var y=x.clone();caches.open(APP).then(function(c){c.put(k,y)})}ok(x)},function(er){clearTimeout(t);guardada(APP,k).then(function(r){r?ok(r):mal(er)})})}))});
