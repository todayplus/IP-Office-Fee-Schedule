/* =========================================================
   수수료정보안내 – 서비스 워커
   - 같은 사이트 파일(HTML·CSS·JS·아이콘): 네트워크 우선, 실패 시 캐시
     → 수수료가 갱신되면 온라인에서는 늘 최신 내용, 오프라인에서는 마지막으로 본 내용
   - 외부 글꼴·아이콘(Google Fonts, Font Awesome CDN): 캐시 우선, 뒤에서 갱신
   파일 목록이나 캐시 방식이 바뀌면 VERSION을 올린다.
   (비밀번호 잠금 이후 js/*.js는 index.html 안에 암호화되어 들어가므로 따로 저장하지 않는다)
   ========================================================= */
const VERSION = 'v3-2026-11-30-lock';
const CACHE = 'fee-' + VERSION;
const CDN_CACHE = 'fee-cdn-' + VERSION;

const PRECACHE = [
    './',
    'index.html',
    'css/style.css',
    'manifest.webmanifest',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/maskable-512.png',
    'icons/apple-touch-icon.png',
    'icons/favicon-32.png'
];

const CDN_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k.startsWith('fee-') && k !== CACHE && k !== CDN_CACHE)
                    .map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

// 네트워크 우선: 4초 안에 응답이 없거나 실패하면 캐시로
function networkFirst(request) {
    return caches.open(CACHE).then((cache) => {
        const fromNetwork = fetch(request).then((res) => {
            if (res && res.ok) cache.put(request, res.clone());
            return res;
        });
        fromNetwork.catch(() => {}); // 캐시가 먼저 응답한 경우의 미처리 오류 방지
        const timeout = new Promise((resolve) => setTimeout(resolve, 4000));
        return Promise.race([fromNetwork, timeout.then(() => cache.match(request, { ignoreSearch: true }))])
            .then((res) => res || fromNetwork)
            .catch(() => cache.match(request, { ignoreSearch: true })
                .then((hit) => hit || (request.mode === 'navigate' ? cache.match('index.html') : undefined))
                .then((hit) => hit || Response.error()));
    });
}

// 캐시 우선 + 뒤에서 갱신 (외부 글꼴·아이콘)
function staleWhileRevalidate(request) {
    return caches.open(CDN_CACHE).then((cache) =>
        cache.match(request).then((hit) => {
            // CORS로 받아 상태 코드를 확인하고, 정상 응답(200)만 저장한다(오류 응답이 캐시에 남지 않도록)
            const update = fetch(new Request(request.url, { mode: 'cors', credentials: 'omit' }))
                .catch(() => fetch(request))
                .then((res) => {
                    if (res && res.ok) cache.put(request, res.clone());
                    return res;
                }).catch(() => hit);
            return hit || update;
        })
    );
}

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    if (url.origin === self.location.origin) {
        event.respondWith(networkFirst(req));
    } else if (CDN_HOSTS.includes(url.hostname)) {
        event.respondWith(staleWhileRevalidate(req));
    }
    // 그 밖의 외부 요청(법령정보센터 링크 등)은 브라우저 기본 처리
});
