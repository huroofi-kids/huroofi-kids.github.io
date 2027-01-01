// يحفظ التطبيق على الجهاز ليعمل بلا إنترنت
const CACHE = "huroofi-v127";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-180.png", "./icon-maskable-512.png",
  "./sound-names.mp3", "./sound-syl.mp3", "./sound-words.mp3", "./sound-phr.mp3", "./sound-skl.mp3", "./sound-iml.mp3", "./sound-lal.mp3", "./sound-nhw.mp3", "./sound-spl.mp3", "./sound-fun.mp3", "./sound-sto.mp3", "./sound-sdua.mp3", "./sound-ssal.mp3", "./sound-stru.mp3", "./sound-slj.mp3", "./sound-sfm.mp3", "./sound-sfm4.mp3", "./sound-skm.mp3", "./sound-ssk.mp3", "./sound-sa2.mp3", "./sound-sshr.mp3", "./sound-stdy.mp3", "./sound-stth.mp3"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"}))))); self.skipWaiting(); });
// الصور والأصوات في مخزن ثابت لا يُمسح مع كل تحديث، فما يعيد الطفل تحميلها كل مرة
const ASSETS = "huroofi-assets";
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== ASSETS).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return; // لا نخزّن العدّاد
  // الصفحة نفسها: من الإنترنت أولاً ليظهر آخر تحديث فوراً، ومن الجهاز إذا انقطع الإنترنت
  if (e.request.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname) && u.origin === location.origin) {
    e.respondWith(fetch(e.request, {cache: "no-store"}).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./index.html", copy)); }
      return res;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  // ملفات الأصوات برقم إصدار: نطابق الإصدار بالضبط حتى لا يُستخدم ملف صوت قديم مع كود جديد
  if (/\.mp3$/.test(u.pathname) && u.search) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(ASSETS).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, {ignoreSearch: true}))));
    return;
  }
  // الصور: تطلع فورًا من الجهاز، وتتحدّث بهدوء من الإنترنت للمرة الجاية
  if (u.origin === location.origin && /\.(png|jpe?g|webp|svg)$/.test(u.pathname)) {
    e.respondWith(caches.open(ASSETS).then(c => c.match(e.request, {ignoreSearch: true}).then(hit => {
      const net = fetch(e.request).then(res => { if (res && res.ok) c.put(e.request, res.clone()); return res; }).catch(() => hit);
      if (hit) { e.waitUntil(net); return hit; }
      return net;
    })));
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(hit => hit || fetch(e.request).then(res => {
    if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => e.request.mode === "navigate" ? caches.match("./index.html") : Response.error())));
});
