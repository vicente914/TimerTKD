// Service worker: guarda la app para que funcione sin internet.
// Primero intenta descargar la versión nueva y, si no hay conexión, usa la guardada.
const CACHE = 'timertkd-v1';
const ARCHIVOS = [
    './',
    './index.html',
    './styles/style.css',
    './scripts/index.js',
    './manifest.json',
    './img/icon.svg',
    './img/icon-192.png',
    './img/icon-512.png'
];

self.addEventListener('install', evento => {
    evento.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ARCHIVOS)));
});

self.addEventListener('fetch', evento => {
    if (evento.request.method !== 'GET') return;

    evento.respondWith(
        fetch(evento.request)
            .then(respuesta => {
                if (respuesta.ok) {
                    const copia = respuesta.clone();
                    caches.open(CACHE).then(cache => cache.put(evento.request, copia));
                }
                return respuesta;
            })
            .catch(() => caches.match(evento.request))
    );
});
