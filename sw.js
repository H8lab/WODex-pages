const VERSION = "7ef57ba2e03c"
const ENTRY = "assets/index-Dmoj1qic.js"
const FILES = ["apple-touch-icon.png","assets/BackLink.vue_vue_type_script_setup_true_lang-9HbUI__v.js","assets/FavoritesView-Cn6nXX_t.js","assets/HelpView-BxRbUzDb.js","assets/Panel.vue_vue_type_script_setup_true_lang-DLw-2Hii.js","assets/WorkoutView-CC33xCuP.js","assets/dictionaries-0ViNt6LE.js","assets/exercises-CVP0fleH.js","assets/index-Dm6K_CIC.css","assets/index-Dmoj1qic.js","assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/oswald-cyrillic-ext-wght-normal-DLWmRmaW.woff2","assets/oswald-cyrillic-wght-normal-C8sJyxwB.woff2","assets/oswald-latin-ext-wght-normal-Dj_1K-Kw.woff2","assets/oswald-latin-wght-normal-CzS3kehr.woff2","assets/workouts-C-GudSzo.js","favicon.svg","icon-192.png","icon-512.png","icon-maskable-512.png","./","manifest.webmanifest"]
/* global VERSION, ENTRY, FILES */
// The service worker: keeps the whole site on the device, so it opens at once and works without a network.
// Plain JS, not bundled: scripts/service-worker.ts puts three constants above it and writes the result to dist/sw.js.
//   VERSION  hash of everything listed in FILES, changes with every change of the site
//   ENTRY    the main script of this build, which index.html has to refer to
//   FILES    what to keep: index.html as './', the scripts with the whole catalog in them, styles, fonts, icons
//
// A new deploy changes VERSION, so the browser finds a different sw.js and installs it next to the running one:
//   install   downloads the new version into its own cache; the open page keeps the old one
//   (waits)   src/lib/appUpdate.ts decides when to switch: on «Показать» or at the next launch
//   activate  drops the old cache

const PREFIX = 'wodex-'
const CACHE = PREFIX + VERSION

self.addEventListener('install', (e) => e.waitUntil(download()))

self.addEventListener('message', (e) => {
  if (e.data === 'activate') self.skipWaiting()
})

self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key)
      // the very first visit: serve the open page too, without a reload
      await self.clients.claim()
    })(),
  ),
)

self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    // every page of the site is index.html; the JSON of /api/ and files like README.md are not pages
    const path = url.pathname.slice(new URL(self.registration.scope).pathname.length)
    if (path.startsWith('api/') || (path.includes('.') && path !== 'index.html')) return
    e.respondWith(cached('./', request))
  } else {
    e.respondWith(cached(request, request))
  }
})

async function cached(key, request) {
  const cache = await caches.open(CACHE)
  return (await cache.match(key, { ignoreVary: true })) ?? fetch(request)
}

// All or nothing: if a file fails, the version is not installed and the old one keeps working. What was downloaded
// stays, so the next attempt goes on from there.
async function download() {
  const cache = await caches.open(CACHE)
  await Promise.all(
    FILES.map(async (file) => {
      // names in assets/ contain a hash of the content: a file kept by any version is the same file
      const hashed = file.startsWith('assets/')
      const kept = hashed && (await caches.match(file, { ignoreVary: true }))
      const response = kept || (await fetch(file, { cache: hashed ? 'default' : 'no-cache' }))
      if (!response.ok) throw new Error(`${file}: ${response.status}`)
      // right after a deploy the CDN may still give the previous index.html: retry later
      if (file === './' && !(await response.clone().text()).includes(ENTRY)) throw new Error('index.html of another version')
      await cache.put(file, response)
    }),
  )
}
