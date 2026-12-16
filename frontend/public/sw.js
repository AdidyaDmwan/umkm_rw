// Service worker UMKM RW 09: membuat aplikasi bisa dipasang di layar HP dan
// tetap terbuka cepat saat sinyal lemah.
// - Halaman: selalu coba ambil versi terbaru dari internet; bila gagal, pakai
//   salinan terakhir, atau halaman "sedang offline".
// - File aplikasi (/assets/*, namanya berubah tiap rilis): disimpan dan dipakai ulang.
// - Data API dan foto TIDAK disimpan, supaya data warga tidak tertinggal di HP
//   dan isi katalog selalu terbaru.

const CACHE_NAME = 'umkm-rw09-v1'
const APP_SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/favicon.png']

const OFFLINE_PAGE = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>UMKM RW 09</title>
<style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center;color:#0f2209}
button{margin-top:16px;height:48px;padding:0 24px;border:0;border-radius:999px;background:#145f06;color:#fff;font-size:16px;font-weight:600}</style></head>
<body><div><h1 style="font-size:22px">Sedang tidak ada sinyal</h1>
<p>Periksa koneksi internetmu, lalu coba lagi.</p>
<button onclick="location.reload()">Coba lagi</button></div></body></html>`

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Hanya GET dari alamat aplikasi ini; API, foto, dan WhatsApp dibiarkan lewat
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy))
          }
          return response
        })
        .catch(async () => (await caches.match('/')) ?? new Response(OFFLINE_PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
    )
    return
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
            }
            return response
          })
      )
    )
  }
})
