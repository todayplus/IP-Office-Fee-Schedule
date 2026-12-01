/* 수수료정보안내 확장 — 배경 스크립트 (크롬·엣지·웨일 공용)
   · 툴바 아이콘(또는 Alt+Shift+F) → 사이드 패널(크롬) / 팝업(웨일 툴바형) / 사이드바(웨일 사이드바형) 열기
   · 마우스 오른쪽 메뉴 '수수료정보안내에서 "…" 검색' → 패널을 열고 검색
   · 주소창에 fee + 스페이스 + 검색어 → 사이트를 탭으로 열고 검색
   크롬은 chrome.sidePanel, 웨일 사이드바형은 whale.sidebarAction, 웨일 툴바형은 툴바 팝업을 쓴다.
   어느 것도 안 되면 탭으로 연다. */
const SITE = 'https://todayplus.github.io/IP-Office-Fee-Schedule/';
const MENU_ID = 'fee-search-selection';

const hasSidePanel = !!(chrome.sidePanel && chrome.sidePanel.open);
const whaleSidebar = (typeof whale !== 'undefined' && whale.sidebarAction) ? whale.sidebarAction : null;

// 크롬: 툴바 아이콘을 누르면 사이드 패널이 열리도록 (브라우저를 다시 켰을 때도 확실히 적용)
if (hasSidePanel) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
}

// 툴바 아이콘이 있는데 크롬 사이드 패널이 없는 브라우저: 아이콘을 누르면 사이드바(또는 탭)로 연다.
// 웨일용 패키지는 사이드바 아이콘만 쓰고 툴바 아이콘(action)이 없으므로 이 부분을 건너뛴다.
if (!hasSidePanel && chrome.action) {
  chrome.action.onClicked.addListener((tab) => {
    openPanel(tab).catch(() => chrome.tabs.create({ url: SITE }));
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: '수수료정보안내에서 "%s" 검색',
    contexts: ['selection']
  });
});

// 패널(사이드바)을 연다. 사용자 동작 직후에 바로 불러야 한다.
function openPanel(tab) {
  if (hasSidePanel) {
    if (!tab || tab.windowId === undefined) return Promise.reject(new Error('no window'));
    return chrome.sidePanel.open({ windowId: tab.windowId });
  }
  if (whaleSidebar) {
    return new Promise((resolve, reject) => {
      try {
        whaleSidebar.show(() => {
          const err = chrome.runtime.lastError;
          if (err) reject(err); else resolve();
        });
      } catch (e) {
        reject(e);
      }
    });
  }
  // 웨일 툴바형: 툴바 아이콘 팝업을 연다 (지원하지 않는 브라우저면 실패 → 탭으로 대체)
  if (chrome.action && chrome.action.openPopup) {
    try {
      return Promise.resolve(chrome.action.openPopup());
    } catch (e) {
      return Promise.reject(e);
    }
  }
  return Promise.reject(new Error('no side panel'));
}

// 패널이 읽어 갈 검색어를 남겨 둔다 (패널이 이미 열려 있으면 바로 받아서 검색)
function queueSearch(q) {
  return chrome.storage.session.set({ pendingQuery: { q, at: Date.now() } });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  const q = (info.selectionText || '').trim().slice(0, 200);
  if (!q) return;
  openPanel(tab)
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
