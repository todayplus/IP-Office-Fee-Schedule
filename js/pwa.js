/* =========================================================
   12) PWA – 서비스 워커 등록, 앱 설치 버튼, 오프라인 안내, 테마색 동기화
========================================================= */
(function () {
    'use strict';

    var installBtn = document.getElementById('installBtn');
    var toast = document.getElementById('pwaToast');
    var toastTimer = null;
    var deferredPrompt = null;

    function showToast(msg, sticky) {
        if (!toast) return;
        toast.textContent = msg;
        toast.hidden = false;
        clearTimeout(toastTimer);
        if (!sticky) toastTimer = setTimeout(function () { toast.hidden = true; }, 4000);
    }

    var isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

    // 1) 서비스 워커 등록 (http(s)에서만)
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('sw.js').catch(function () { /* 등록 실패 시 일반 웹으로 동작 */ });
        });
    }

    // 2) 설치 버튼 (Chrome·Edge·삼성 인터넷 등)
    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferredPrompt = e;
        if (installBtn && !isStandalone) installBtn.hidden = false;
    });
    if (installBtn) {
        installBtn.addEventListener('click', function () {
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            deferredPrompt.userChoice.then(function () {
                deferredPrompt = null;
                installBtn.hidden = true;
            });
        });
    }
    window.addEventListener('appinstalled', function () {
        if (installBtn) installBtn.hidden = true;
        deferredPrompt = null;
        showToast('앱이 설치되었습니다. 홈 화면이나 앱 목록에서 열 수 있습니다.');
    });

    // 3) 온라인·오프라인 안내
    window.addEventListener('offline', function () {
        showToast('오프라인 상태입니다. 마지막으로 저장된 수수료 정보를 보여 줍니다.', true);
    });
    window.addEventListener('online', function () {
        showToast('다시 연결되었습니다. 새로고침하면 최신 정보로 바뀝니다.');
    });
    if (!navigator.onLine) showToast('오프라인 상태입니다. 마지막으로 저장된 수수료 정보를 보여 줍니다.', true);
    if (toast) toast.addEventListener('click', function () { toast.hidden = true; });

    // 4) 브라우저·앱 상단 색을 현재 테마의 헤더 색에 맞춘다
    var meta = document.querySelector('meta[name="theme-color"]');
    function syncThemeColor() {
        if (!meta) return;
        var c = getComputedStyle(document.body).getPropertyValue('--header-bg').trim();
        if (c) meta.setAttribute('content', c);
    }
    syncThemeColor();
    new MutationObserver(syncThemeColor).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
})();
