/* 사이드 패널: 배포된 수수료 사이트를 iframe으로 띄우고, 배경 스크립트가 남긴 검색어를 전달한다.
   사이트의 비밀번호 잠금은 그대로 동작한다(처음 한 번 입력, '이 기기에서 기억하기'면 다음부터 바로 열림). */
const SITE = 'https://todayplus.github.io/IP-Office-Fee-Schedule/';
const SITE_ORIGIN = new URL(SITE).origin;
const frame = document.getElementById('site');
let frameReady = false;
let lastAt = 0;

function siteUrl(q) {
  return SITE + (q ? '?q=' + encodeURIComponent(q) : '');
}

// 사이트 안의 bridge.js(콘텐츠 스크립트)에 검색어 전달
function sendSearch(q) {
  if (frameReady && frame.contentWindow) {
    frame.contentWindow.postMessage({ type: 'fee-ext-search', q }, SITE_ORIGIN);
  } else {
    frame.src = siteUrl(q);
  }
}

async function takePending() {
  const { pendingQuery } = await chrome.storage.session.get('pendingQuery');
  if (pendingQuery && pendingQuery.at > lastAt && Date.now() - pendingQuery.at < 60000) {
    lastAt = pendingQuery.at;
    await chrome.storage.session.remove('pendingQuery');
    return pendingQuery.q;
  }
  return '';
}

(async () => {
  const q = await takePending();
  frame.addEventListener('load', () => { frameReady = true; });
  frame.src = siteUrl(q);
})();

// 패널이 열려 있는 동안 새로 들어온 검색어
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'session' || !changes.pendingQuery || !changes.pendingQuery.newValue) return;
  const q = await takePending();
  if (q) sendSearch(q);
});

document.getElementById('reload').addEventListener('click', () => {
  frameReady = false;
  frame.src = SITE + '?r=' + Date.now();
});
document.getElementById('openTab').addEventListener('click', () => {
  chrome.tabs.create({ url: SITE });
});

const offline = document.getElementById('offline');
const syncOnline = () => { offline.hidden = navigator.onLine; };
addEventListener('online', syncOnline);
addEventListener('offline', syncOnline);
syncOnline();
