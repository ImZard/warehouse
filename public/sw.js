const CACHE_NAME = 'warehouse-static-v1';

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (url.pathname.startsWith('/build/') || url.pathname.startsWith('/icons/')) {
        event.respondWith(
            caches.match(request).then((cached) =>
                cached || fetch(request).then((res) => {
                    if (res.ok) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
                    }
                    return res;
                })
            )
        );
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(() =>
                new Response(
                    '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline - Warehouse Stok</title><body style="font-family:sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#f3f4f6;margin:0;padding:16px"><div style="background:#fff;padding:24px;border-radius:12px;max-width:360px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.1)"><h2 style="margin:0 0 8px;color:#111827">Sedang Offline</h2><p style="margin:0 0 16px;color:#4b5563;font-size:14px">Periksa koneksi internet untuk memuat stok terbaru dari Supabase.</p><button onclick="location.reload()" style="background:#0f172a;color:#fff;border:0;padding:10px 16px;border-radius:8px;font-weight:600;cursor:pointer">Coba Lagi</button></div></body></html>',
                    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
                )
            )
        );
    }
});
