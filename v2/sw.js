// Cache aplikasi agar tetap bisa dibuka tanpa sinyal. Data alat disimpan oleh Firestore sendiri.
const CACHE = 'av2-shell-v3';
const SHELL = ['./', 'index.html', 'assets/hero-3d.webp', 'assets/poster-3.webp',
  ...['home', 'cari', 'add', 'kotak', 'tagih', 'ringkas'].map(n => `assets/nav/clay/${n}.webp`),
  ...['case', 'camera', 'mic', 'mixer', 'cable', 'checklist', 'truck', 'damage', 'borrow'].map(n => `assets/icons/${n}.webp`),
  ...['tidak-dibawa', 'siap-gedung', 'diangkut-gedung', 'tiba-gedung', 'siap-gudang', 'diangkut-gudang', 'tiba-gudang'].map(n => `assets/status/${n}.webp`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Jangan ganggu koneksi data Firebase / Google
  if (/firestore\.googleapis|firebasedatabase|googleapis\.com\/identitytoolkit|script\.google/.test(url.href)) return;
  // Video hero dibiarkan ke jaringan (permintaan Range tidak bisa disimpan di cache)
  if (url.pathname.endsWith('.mp4')) return;
  const sameOrigin = url.origin === location.origin;
  const isLib = /gstatic\.com\/firebasejs|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.href);
  if (sameOrigin && (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/'))) {
    // Halaman: ambil yang terbaru, kalau gagal pakai cache
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
  } else if (sameOrigin || isLib) {
    // Gambar & pustaka: cache dulu
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
  }
});
