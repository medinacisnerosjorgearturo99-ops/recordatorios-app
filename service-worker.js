/**
 * service-worker.js
 * Version basica: solo habilita que la app sea instalable como PWA.
 * Mas adelante se puede extender para funcionar offline (cache de archivos).
 */

const CACHE_NAME = "recordatorios-cache-v2";
const ARCHIVOS_CACHE = [
  "/",
  "/index.html",
  "/sorteo.html",
  "/css/style.css",
  "/css/sorteo.css",
  "/js/reminders.js",
  "/js/scheduler.js",
  "/js/notifications.js",
  "/js/app.js",
  "/js/sorteo.js",
  "/manifest.json",
  "/audio/alerta.mp3",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ARCHIVOS_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(
        nombres
          .filter((n) => n !== CACHE_NAME)
          .map((n) => caches.delete(n))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((respuesta) => {
      return respuesta || fetch(event.request);
    })
  );
});