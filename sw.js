const CACHE_NAME = 'coffee-ai-v1';
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json'
];

// 1. インストール時にファイルをキャッシュ（保存）する
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(urlsToCache);
      })
  );
});

// 2. 通信を傍受して、キャッシュがあればそれを返す（高速化）
self.addEventListener('fetch', (event) => {
  // APIへのリクエスト（外部通信）はキャッシュしない
  if (event.request.url.includes('googleapis.com')) {
    return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // キャッシュがあれば返し、なければ普通に通信して取得する
        return response || fetch(event.request);
      })
  );
});