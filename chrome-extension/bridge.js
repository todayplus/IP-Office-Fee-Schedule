/* 수수료 사이트 안에서 실행되는 콘텐츠 스크립트.
   · 주소의 ?q=검색어 또는 사이드 패널이 보낸 메시지를 받아 사이트 검색창에 넣고 검색한다.
   · 사이트가 비밀번호로 잠겨 있으면 잠금을 푼 뒤 검색창이 생길 때까지 기다렸다가 넣는다. */
(() => {
  const EXT_ORIGIN = 'chrome-extension://' + chrome.runtime.id;
  let waiting = null;

  function apply(q) {
    q = String(q || '').trim();
    if (!q) return;
    const run = () => {
      const input = document.getElementById('searchInput');
      if (!input) return false;
      input.value = q;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      window.scrollTo({ top: 0 });
      return true;
    };
    if (run()) return;
    // 잠금 해제 전: 검색창이 생기면 넣는다(최대 30분 대기)
    if (waiting) waiting.disconnect();
    waiting = new MutationObserver(() => {
      if (run()) { waiting.disconnect(); waiting = null; }
    });
    waiting.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => { if (waiting) { waiting.disconnect(); waiting = null; } }, 30 * 60 * 1000);
  }

  // 1) 주소창(fee 검색)·새 탭으로 열린 경우: ?q=
  const params = new URLSearchParams(location.search);
  const q = params.get('q');
  if (q) {
    params.delete('q');
    const rest = params.toString();
    history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    apply(q);
  }

  // 2) 사이드 패널이 열려 있는 동안 보낸 검색어 (확장 프로그램 자신이 보낸 메시지만 받음)
  window.addEventListener('message', (e) => {
    if (e.origin !== EXT_ORIGIN || !e.data || e.data.type !== 'fee-ext-search') return;
    apply(e.data.q);
  });
})();
