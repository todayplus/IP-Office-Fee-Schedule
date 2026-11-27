/* =========================================================
   11) 해외 주요국 특허 연차료 비교 – 국가 탭
   - main.js의 검색은 섹션 innerHTML을 다시 그리므로 이벤트 위임만 사용하고,
     'fee:searched' 이벤트를 받아 탭 상태를 복원한다.
   - 검색어가 다른 탭 안에만 있으면 그 탭을 자동으로 연다.
========================================================= */
(function () {
    'use strict';

    var SECTION_ID = 'sec-annuity';
    var activeId = 'kr';

    function section() { return document.getElementById(SECTION_ID); }

    function activate(id, opts) {
        var sec = section();
        if (!sec) return;
        var tab = sec.querySelector('.ann-tab[data-ann-tab="' + id + '"]');
        if (!tab) return;
        activeId = id;
        sec.querySelectorAll('.ann-tab').forEach(function (t) {
            var on = t === tab;
            t.setAttribute('aria-selected', on ? 'true' : 'false');
            t.tabIndex = on ? 0 : -1;
        });
        sec.querySelectorAll('.ann-panel').forEach(function (p) {
            p.hidden = p.id !== 'ann-panel-' + id;
        });
        if (opts && opts.focus) tab.focus();
        if (opts && opts.scroll) {
            var tabs = sec.querySelector('.ann-tabs');
            if (tabs) tabs.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    // 탭 클릭, 비교표·타임라인의 나라 이름 클릭
    document.addEventListener('click', function (e) {
        var el = e.target.closest('[data-ann-tab]');
        if (!el || !el.closest('#' + SECTION_ID)) return;
        e.preventDefault();
        activate(el.getAttribute('data-ann-tab'), { scroll: el.classList.contains('ann-jump') });
    });

    // 키보드: 좌우 화살표, Home, End
    document.addEventListener('keydown', function (e) {
        var tab = e.target.closest && e.target.closest('.ann-tab');
        if (!tab) return;
        var tabs = Array.prototype.slice.call(tab.parentNode.querySelectorAll('.ann-tab'));
        var i = tabs.indexOf(tab);
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        e.preventDefault();
        activate(next.getAttribute('data-ann-tab'), { focus: true });
    });

    // 검색 후 상태 복원 + 일치 항목이 있는 탭 표시
    document.addEventListener('fee:searched', function (e) {
        var sec = section();
        if (!sec) return;
        var keyword = e.detail && e.detail.keyword;
        var target = activeId;
        if (keyword) {
            var hitIds = [];
            sec.querySelectorAll('.ann-panel').forEach(function (p) {
                if (p.querySelector('mark.search-hit')) hitIds.push(p.id.replace('ann-panel-', ''));
            });
            sec.querySelectorAll('.ann-tab').forEach(function (t) {
                t.classList.toggle('has-hit', hitIds.indexOf(t.getAttribute('data-ann-tab')) !== -1);
            });
            if (hitIds.length && hitIds.indexOf(activeId) === -1) target = hitIds[0];
        }
        activate(target);
    });

    // 주소에 #ann-panel-xx 가 있으면 해당 탭으로
    function fromHash() {
        var m = /^#ann-panel-([a-z]+)$/.exec(location.hash);
        if (m) activate(m[1], { scroll: true });
    }
    window.addEventListener('hashchange', fromHash);
    fromHash();
})();
