/* 수수료정보안내 확장 — 배경 스크립트
   · 툴바 아이콘(또는 Alt+Shift+F) → 사이드 패널 열기
   · 마우스 오른쪽 메뉴 '수수료정보안내에서 "…" 검색' → 사이드 패널을 열고 검색
   · 주소창에 fee + 스페이스 + 검색어 → 사이트를 탭으로 열고 검색 */
const SITE = 'https://todayplus.github.io/IP-Office-Fee-Schedule/';
const MENU_ID = 'fee-search-selection';

// 툴바 아이콘을 누르면 사이드 패널이 열리도록 (브라우저를 다시 켰을 때도 확실히 적용)
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  chrome.contextMenus.create({
    id: MENU_ID,
    title: '수수료정보안내에서 "%s" 검색',
    contexts: ['selection']
  });
});

// 패널이 읽어 갈 검색어를 남겨 둔다 (패널이 이미 열려 있으면 바로 받아서 검색)
function queueSearch(q) {
  return chrome.storage.session.set({ pendingQuery: { q, at: Date.now() } });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  const q = (info.selectionText || '').trim().slice(0, 200);
  if (!q) return;
  // sidePanel.open은 사용자 동작 직후에만 허용되므로 저장보다 먼저 호출한다
  const opening = tab && tab.windowId !== undefined
    ? chrome.sidePanel.open({ windowId: tab.windowId })
    : Promise.reject(new Error('no window'));
  opening
    .then(() => queueSearch(q))
    .catch(() => chrome.tabs.create({ url: SITE + '?q=' + encodeURIComponent(q) }));
});

chrome.omnibox.setDefaultSuggestion({
  description: '수수료정보안내에서 검색식으로 찾기: %s  (예: PCT*조사료, 감면*!상표)'
});

chrome.omnibox.onInputEntered.addListener((text, disposition) => {
  const q = text.trim();
  const url = SITE + (q ? '?q=' + encodeURIComponent(q) : '');
  if (disposition === 'currentTab') chrome.tabs.update({ url });
  else chrome.tabs.create({ url, active: disposition !== 'newBackgroundTab' });
});
