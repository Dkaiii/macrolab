const scope = self.registration.scope
const cachePrefix = 'macrolab-offline:' + scope
const cacheName = cachePrefix + ':1'
const resources = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/hills.svg',
  './assets/inter/inter-latin-ext-wght-normal.woff2',
  './assets/inter/inter-latin-wght-normal.woff2',
  './assets/inter/inter-vietnamese-wght-normal.woff2',
  './assets/katex/fonts/KaTeX_AMS-Regular.woff2',
  './assets/katex/fonts/KaTeX_Caligraphic-Bold.woff2',
  './assets/katex/fonts/KaTeX_Caligraphic-Regular.woff2',
  './assets/katex/fonts/KaTeX_Fraktur-Bold.woff2',
  './assets/katex/fonts/KaTeX_Fraktur-Regular.woff2',
  './assets/katex/fonts/KaTeX_Main-Bold.woff2',
  './assets/katex/fonts/KaTeX_Main-BoldItalic.woff2',
  './assets/katex/fonts/KaTeX_Main-Italic.woff2',
  './assets/katex/fonts/KaTeX_Main-Regular.woff2',
  './assets/katex/fonts/KaTeX_Math-BoldItalic.woff2',
  './assets/katex/fonts/KaTeX_Math-Italic.woff2',
  './assets/katex/fonts/KaTeX_SansSerif-Bold.woff2',
  './assets/katex/fonts/KaTeX_SansSerif-Italic.woff2',
  './assets/katex/fonts/KaTeX_SansSerif-Regular.woff2',
  './assets/katex/fonts/KaTeX_Script-Regular.woff2',
  './assets/katex/fonts/KaTeX_Size1-Regular.woff2',
  './assets/katex/fonts/KaTeX_Size2-Regular.woff2',
  './assets/katex/fonts/KaTeX_Size3-Regular.woff2',
  './assets/katex/fonts/KaTeX_Size4-Regular.woff2',
  './assets/katex/fonts/KaTeX_Typewriter-Regular.woff2',
  './assets/katex/katex.min.css',
  './assets/katex/katex.min.js',
  './assets/logo.svg',
  './data/cheatsheet.json',
  './data/dap_an_kinh_te_vi_mo.json',
  './src/app.js',
  './src/backup.js',
  './src/calculator.js',
  './src/data.js',
  './src/discovery.js',
  './src/focus.js',
  './src/journey.js',
  './src/learning.css',
  './src/math.js',
  './src/paper.js',
  './src/practice.css',
  './src/recall.js',
  './src/review.css',
  './src/scheduler.js',
  './src/state.js',
  './src/storage.js',
  './src/style.css',
  './src/tools.css',
  './src/ui.js',
  './src/views/calculator.js',
  './src/views/dialogs.js',
  './src/views/flashcards.js',
  './src/views/home.js',
  './src/views/journey.js',
  './src/views/paper.js',
  './src/views/practice.js',
  './src/views/recall.js',
  './src/views/review.js',
  './src/views/tools.js'
]
const supported = new Set(resources.map(path => new URL(path, scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(resources.map(path => new Request(new URL(path, scope), { cache: 'reload' })))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key =>
    key.startsWith(cachePrefix + ':') && key !== cacheName).map(key => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const navigation = request.mode === 'navigate' && request.url.startsWith(scope)
  if (!navigation && !supported.has(request.url)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    try {
      const response = await fetch(request)
      if (response.ok && supported.has(request.url)) await cache.put(request, response.clone()).catch(() => {})
      if (response.ok) return response
      return (await cache.match(request)) || response
    } catch {
      return (await cache.match(request)) ||
        (navigation ? await cache.match(new URL('./index.html', scope)) : null) || Response.error()
    }
  })())
})
