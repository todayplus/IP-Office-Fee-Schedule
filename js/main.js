/* =========================================================
   특허청 수수료정보안내 - 메인 스크립트
   기능: 테마전환, 검색, 즐겨찾기, TOC, 글자크기, 맨위로, 인쇄
   ========================================================= */
(function () {
    'use strict';

    var LS_THEME = 'fee_theme';
    var LS_FAV = 'fee_favorites';
    var LS_FONT = 'fee_font_scale';

    var body = document.body;
    var sections = Array.prototype.slice.call(document.querySelectorAll('.fee-section'));

    /* ---------------------------------------------------
       1) 테마 전환 (화이트 / 아이보리 / 블랙)
    --------------------------------------------------- */
    function applyTheme(theme) {
        body.setAttribute('data-theme', theme);
        document.querySelectorAll('.theme-btn').forEach(function (btn) {
            var isActive = btn.getAttribute('data-theme') === theme;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
        try { localStorage.setItem(LS_THEME, theme); } catch (e) {}
    }

    document.querySelectorAll('.theme-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            applyTheme(btn.getAttribute('data-theme'));
        });
    });

    (function initTheme() {
        var saved = null;
        try { saved = localStorage.getItem(LS_THEME); } catch (e) {}
        if (saved === 'white' || saved === 'ivory' || saved === 'black') {
            applyTheme(saved);
        } else {
            applyTheme('white');
        }
    })();

    /* ---------------------------------------------------
       2) 글자 크기 조절
    --------------------------------------------------- */
    var fontScale = 1;
    function applyFontScale() {
        document.documentElement.style.setProperty('--font-scale', fontScale.toFixed(2));
        try { localStorage.setItem(LS_FONT, String(fontScale)); } catch (e) {}
    }
    (function initFont() {
        var saved = null;
        try { saved = parseFloat(localStorage.getItem(LS_FONT)); } catch (e) {}
        if (!isNaN(saved) && saved >= 0.85 && saved <= 1.3) {
            fontScale = saved;
        }
        applyFontScale();
    })();
    var fontUpBtn = document.getElementById('fontUpBtn');
    var fontDownBtn = document.getElementById('fontDownBtn');
    if (fontUpBtn) fontUpBtn.addEventListener('click', function () {
        fontScale = Math.min(1.3, fontScale + 0.1);
        applyFontScale();
    });
    if (fontDownBtn) fontDownBtn.addEventListener('click', function () {
        fontScale = Math.max(0.85, fontScale - 0.1);
        applyFontScale();
    });

    /* ---------------------------------------------------
       3) TOC(목차) 자동 생성 + 활성 항목 추적 + 모바일 토글
    --------------------------------------------------- */
    var tocList = document.getElementById('tocList');
    var tocLinks = [];
    sections.forEach(function (sec) {
        var title = sec.getAttribute('data-title') || sec.querySelector('h2').textContent.trim();
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + sec.id;
        a.textContent = title;
        a.dataset.target = sec.id;
        li.appendChild(a);
        tocList.appendChild(li);
        tocLinks.push(a);

        a.addEventListener('click', function (e) {
            closeTocMobile();
        });
    });

    function setActiveToc(id) {
        tocLinks.forEach(function (a) {
            a.classList.toggle('active', a.dataset.target === id);
        });
    }

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                setActiveToc(entry.target.id);
            }
        });
    }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });
    sections.forEach(function (sec) { observer.observe(sec); });

    var tocNav = document.getElementById('tocNav');
    var tocOverlay = document.getElementById('tocOverlay');
    var mobileMenuBtn = document.getElementById('mobileMenuBtn');
    var tocCloseBtn = document.getElementById('tocCloseBtn');

    function openTocMobile() {
        tocNav.classList.add('open');
        tocOverlay.hidden = false;
        mobileMenuBtn.setAttribute('aria-expanded', 'true');
    }
    function closeTocMobile() {
        tocNav.classList.remove('open');
        tocOverlay.hidden = true;
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }
    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', function () {
        if (tocNav.classList.contains('open')) closeTocMobile();
        else openTocMobile();
    });
    if (tocCloseBtn) tocCloseBtn.addEventListener('click', closeTocMobile);
    if (tocOverlay) tocOverlay.addEventListener('click', closeTocMobile);

    /* ---------------------------------------------------
       4) 인쇄
    --------------------------------------------------- */
    var printLink = document.getElementById('printLink');
    if (printLink) {
        printLink.addEventListener('click', function (e) {
            e.preventDefault();
            window.print();
        });
    }

    /* ---------------------------------------------------
       5) 즐겨찾기 (localStorage)
    --------------------------------------------------- */
    function getFavorites() {
        try {
            var raw = localStorage.getItem(LS_FAV);
            return raw ? JSON.parse(raw) : [];
        } catch (e) { return []; }
    }
    function saveFavorites(list) {
        try { localStorage.setItem(LS_FAV, JSON.stringify(list)); } catch (e) {}
    }

    var favToggleBtn = document.getElementById('favToggleBtn');
    var favPanel = document.getElementById('favPanel');
    var favOverlay = document.getElementById('favOverlay');
    var favPanelClose = document.getElementById('favPanelClose');
    var favList = document.getElementById('favList');
    var favCountEl = document.getElementById('favCount');

    function updateFavStars() {
        var favs = getFavorites();
        var favIds = favs.map(function (f) { return f.id; });
        document.querySelectorAll('.fee-section').forEach(function (sec) {
            var starBtn = sec.querySelector('.fav-star');
            if (!starBtn) return;
            var isFav = favIds.indexOf(sec.id) !== -1;
            starBtn.classList.toggle('active', isFav);
            var icon = starBtn.querySelector('i');
            if (icon) icon.className = isFav ? 'fa-solid fa-star' : 'fa-regular fa-star';
        });
        favCountEl.textContent = String(favs.length);
        favCountEl.hidden = favs.length === 0;
    }

    function renderFavList() {
        var favs = getFavorites();
        favList.innerHTML = '';
        if (favs.length === 0) {
            var emptyLi = document.createElement('li');
            emptyLi.className = 'fav-empty';
            emptyLi.innerHTML = '즐겨찾기한 항목이 없습니다.<br>각 항목 제목 옆의 <i class="fa-regular fa-star"></i> 버튼을 눌러 추가해 보세요.';
            favList.appendChild(emptyLi);
            return;
        }
        favs.forEach(function (f) {
            var li = document.createElement('li');
            var item = document.createElement('div');
            item.className = 'fav-item';
            var a = document.createElement('a');
            a.href = '#' + f.id;
            a.textContent = f.title;
            a.addEventListener('click', function () {
                closeFavPanel();
            });
            var delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.setAttribute('aria-label', '즐겨찾기 삭제: ' + f.title);
            delBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
            delBtn.addEventListener('click', function () {
                toggleFavorite(f.id, f.title, true);
            });
            item.appendChild(a);
            item.appendChild(delBtn);
            li.appendChild(item);
            favList.appendChild(li);
        });
    }

    function toggleFavorite(id, title, forceRemove) {
        var favs = getFavorites();
        var idx = favs.findIndex(function (f) { return f.id === id; });
        if (idx !== -1 || forceRemove) {
            if (idx !== -1) favs.splice(idx, 1);
        } else {
            favs.push({ id: id, title: title });
        }
        saveFavorites(favs);
        updateFavStars();
        renderFavList();
    }

    document.querySelectorAll('.fav-star').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var sec = btn.closest('.fee-section');
            var title = sec.getAttribute('data-title') || sec.querySelector('h2').textContent.trim();
            toggleFavorite(sec.id, title);
        });
    });

    function openFavPanel() {
        favPanel.hidden = false;
        favOverlay.hidden = false;
        favToggleBtn.setAttribute('aria-expanded', 'true');
        favToggleBtn.classList.add('active');
        renderFavList();
    }
    function closeFavPanel() {
        favPanel.hidden = true;
        favOverlay.hidden = true;
        favToggleBtn.setAttribute('aria-expanded', 'false');
        favToggleBtn.classList.remove('active');
    }
    if (favToggleBtn) favToggleBtn.addEventListener('click', function () {
        if (favPanel.hidden) openFavPanel();
        else closeFavPanel();
    });
    if (favPanelClose) favPanelClose.addEventListener('click', closeFavPanel);
    if (favOverlay) favOverlay.addEventListener('click', closeFavPanel);

    updateFavStars();

    /* ---------------------------------------------------
       6) 검색 (제목/본문 텍스트 대상, 하이라이트 + 표시/숨김)
    --------------------------------------------------- */
    var searchInput = document.getElementById('searchInput');
    var searchBox = document.querySelector('.search-box');
    var searchClearBtn = document.getElementById('searchClearBtn');
    var searchStatusBar = document.getElementById('searchStatusBar');
    var searchStatusText = document.getElementById('searchStatusText');
    var searchStatusClose = document.getElementById('searchStatusClose');
    var noResultsEl = document.getElementById('noResults');

    // 검색 대상이 될 최소 블록 단위를 미리 수집 (h3 + 그 다음 형제들을 그룹으로 취급하지 않고,
    // 섹션 전체에서 텍스트 매칭 여부로 섹션 표시/숨김을 결정하는 단순하고 안전한 방식 사용)
    var originalHTML = {};
    sections.forEach(function (sec) {
        originalHTML[sec.id] = sec.innerHTML;
    });

    function clearHighlights(sec) {
        sec.innerHTML = originalHTML[sec.id];
        // 이벤트 재바인딩 (fav-star, 클릭 등)
        rebindSection(sec);
    }

    function rebindSection(sec) {
        var starBtn = sec.querySelector('.fav-star');
        if (starBtn) {
            starBtn.addEventListener('click', function () {
                var title = sec.getAttribute('data-title') || sec.querySelector('h2').textContent.trim();
                toggleFavorite(sec.id, title);
            });
        }
        updateFavStars();
    }

    /* ----- 검색식 -----
       +  또는(OR)    *  그리고(AND)    !  제외(NOT)    ( ) 묶기    "…" 구절    띄어쓰기 = 그리고
       영문 대문자 AND · OR · NOT 도 같은 뜻. 계산 순서는 ! → * → + (특허 검색식과 같음).
       띄어쓰기와 쉼표는 무시하고 찾음(46000 → 46,000 / 심사청구 → 심사 청구).
       입력 중인 식(끝에 남은 연산자, 안 닫은 괄호·따옴표)은 고쳐 읽고 안내만 띄운다. */
    var QSEP = /[\s+*!()"“”]/;
    var QUOTES = '"“”';

    function norm(str) {
        return str.toLowerCase().replace(/[\s,]+/g, '');
    }

    function lexQuery(src, warns) {
        var toks = [], i = 0, n = src.length;
        while (i < n) {
            var c = src.charAt(i);
            if (/\s/.test(c)) { i++; continue; }
            if ('+*!()'.indexOf(c) !== -1) { toks.push({ t: c }); i++; continue; }
            if (QUOTES.indexOf(c) !== -1) {
                var j = i + 1;
                while (j < n && QUOTES.indexOf(src.charAt(j)) === -1) j++;
                if (j >= n) warns.push('따옴표가 닫히지 않아 끝까지 한 구절로 찾습니다');
                var phrase = src.slice(i + 1, j).trim();
                if (phrase) toks.push({ t: 'w', w: phrase });
                i = j + 1; continue;
            }
            var k = i;
            while (k < n && !QSEP.test(src.charAt(k))) k++;
            var w = src.slice(i, k);
            if (w === 'AND') toks.push({ t: '*' });
            else if (w === 'OR') toks.push({ t: '+' });
            else if (w === 'NOT') toks.push({ t: '!' });
            else toks.push({ t: 'w', w: w });
            i = k;
        }
        return toks;
    }

    function parseQuery(src) {
        var warns = [], toks = lexQuery(src, warns), k = 0;
        function eat(t) { if (toks[k] && toks[k].t === t) { k++; return true; } return false; }
        function AND(a, b) { return a && b ? { and: [a, b] } : (a || b); }
        function OR(a, b) { return a && b ? { or: [a, b] } : (a || b); }
        function prim() {
            var x = toks[k];
            if (!x) return null;
            if (x.t === 'w') {
                k++;
                var ns = norm(x.w);
                return ns ? { w: x.w, ns: ns } : null;
            }
            if (x.t === '(') {
                k++;
                var e = orExpr();
                if (!eat(')')) warns.push("닫는 괄호 ')'가 없어 식 끝에서 닫았습니다");
                return e;
            }
            return null;
        }
        function notExpr() {
            if (eat('!')) { var e = notExpr(); return e ? { not: e } : null; }
            return prim();
        }
        function andExpr() {
            var l = notExpr();
            for (;;) {
                var x = toks[k];
                if (!x || x.t === '+' || x.t === ')') return l;
                eat('*');
                l = AND(l, notExpr());
            }
        }
        function orExpr() {
            var l = andExpr();
            while (eat('+')) l = OR(l, andExpr());
            return l;
        }
        var e = orExpr();
        while (k < toks.length) {
            k++;
            warns.push("여는 괄호 없는 ')'는 빼고 찾습니다");
            e = AND(e, orExpr());
        }
        var hasOps = toks.some(function (x) { return x.t !== 'w'; }) || toks.length > 1;
        return { e: e, warns: warns, hasOps: hasOps };
    }

    function evalQuery(e, hay) {
        if (e.w !== undefined) return hay.indexOf(e.ns) !== -1;
        if (e.not) return !evalQuery(e.not, hay);
        if (e.and) return evalQuery(e.and[0], hay) && evalQuery(e.and[1], hay);
        return evalQuery(e.or[0], hay) || evalQuery(e.or[1], hay);
    }

    // 사람이 읽는 해석 결과: (A OR B) AND NOT C
    function showQuery(e, parent) {
        if (e.w !== undefined) return /\s/.test(e.w.trim()) ? '"' + e.w.trim() + '"' : e.w;
        if (e.not) return 'NOT ' + showQuery(e.not, 'not');
        var s;
        if (e.and) {
            s = showQuery(e.and[0], 'and') + ' AND ' + showQuery(e.and[1], 'and');
            return parent === 'not' ? '(' + s + ')' : s;
        }
        s = showQuery(e.or[0], 'or') + ' OR ' + showQuery(e.or[1], 'or');
        return parent === 'and' || parent === 'not' ? '(' + s + ')' : s;
    }

    // 하이라이트할 단어: 제외(!) 쪽에 있는 단어는 빼고 모은다
    function positiveTerms(e, neg, out) {
        if (!e) return out;
        if (e.w !== undefined) { if (!neg && out.indexOf(e.ns) === -1) out.push(e.ns); return out; }
        if (e.not) return positiveTerms(e.not, !neg, out);
        var kids = e.and || e.or;
        positiveTerms(kids[0], neg, out);
        positiveTerms(kids[1], neg, out);
        return out;
    }

    function escapeRegExp(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function termsRegex(terms) {
        if (!terms.length) return null;
        var parts = terms.slice().sort(function (a, b) { return b.length - a.length; }).map(function (t) {
            return Array.from(t).map(escapeRegExp).join('[\\s,]*');
        });
        return new RegExp('(' + parts.join('|') + ')', 'gi');
    }

    function highlightText(root, regex) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
        var nodes = [];
        var node;
        while ((node = walker.nextNode())) {
            if (node.nodeValue.trim() === '') continue;
            if (node.parentNode.closest('script,style')) continue;
            nodes.push(node);
        }
        nodes.forEach(function (n) {
            regex.lastIndex = 0;
            if (!regex.test(n.nodeValue)) { regex.lastIndex = 0; return; }
            regex.lastIndex = 0;
            var frag = document.createDocumentFragment();
            var lastIndex = 0;
            var match;
            var text = n.nodeValue;
            while ((match = regex.exec(text))) {
                if (match[0] === '') { regex.lastIndex++; continue; }
                if (match.index > lastIndex) {
                    frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
                }
                var mark = document.createElement('mark');
                mark.className = 'search-hit';
                mark.textContent = match[0];
                frag.appendChild(mark);
                lastIndex = match.index + match[0].length;
            }
            if (lastIndex < text.length) {
                frag.appendChild(document.createTextNode(text.slice(lastIndex)));
            }
            n.parentNode.replaceChild(frag, n);
        });
    }

    // 섹션 안의 소제목(h3) 묶음: h3 와 다음 h3 전까지의 형제 요소
    function sectionBlocks(sec) {
        var blocks = [], cur = null;
        Array.prototype.forEach.call(sec.children, function (el) {
            if (el.tagName === 'H3') { cur = [el]; blocks.push(cur); }
            else if (cur) cur.push(el);
        });
        return blocks;
    }

    function escapeHTML(str) {
        return str.replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }

    var SYNTAX_HELP = '<b>검색식</b> <code>+</code> 또는 · <code>*</code> 그리고 · <code>!</code> 제외 · <code>( )</code> 묶기 · <code>"…"</code> 구절 · 띄어쓰기 = 그리고 &nbsp;예) <code>(출원료+심사청구료)*!상표</code>';

    function setStatus(html, warn) {
        searchStatusText.innerHTML = html;
        searchStatusBar.classList.toggle('warn', !!warn);
        searchStatusBar.hidden = false;
    }

    var searchDebounceTimer = null;
    function runSearch(keyword) {
        keyword = keyword.trim();
        var parsed = keyword ? parseQuery(keyword) : null;
        var hasKeyword = !!(parsed && parsed.e);
        searchBox.classList.toggle('has-value', keyword.length > 0);

        if (!hasKeyword) {
            sections.forEach(function (sec) {
                clearHighlights(sec);
                sec.classList.remove('is-hidden-by-search');
            });
            noResultsEl.hidden = true;
            if (keyword) setStatus('검색할 단어가 없습니다. ' + SYNTAX_HELP, true);
            else if (document.activeElement === searchInput) setStatus(SYNTAX_HELP);
            else searchStatusBar.hidden = true;
            notifySearched('');
            return;
        }

        var expr = parsed.e;
        var regex = termsRegex(positiveTerms(expr, false, []));
        var matchCount = 0, blockCount = 0;

        sections.forEach(function (sec) {
            clearHighlights(sec);
            // 소제목(h3) 묶음마다 식을 맞춰 본다(섹션 제목을 함께 넣어 'PCT*조사료' 같은 식이 맞도록).
            // 맞는 소제목이 있으면 그 소제목만 보여 주고, 식이 여러 소제목에 걸쳐서만 맞으면
            // 섹션 전체를 보여 준다. 제외(!)도 소제목 단위로 적용된다.
            var title = sec.getAttribute('data-title') || '';
            var blocks = sectionBlocks(sec);
            var hits = blocks.filter(function (b) {
                var txt = title + ' ' + b.map(function (el) { return el.textContent; }).join(' ');
                return evalQuery(expr, norm(txt));
            });
            var isMatch = hits.length > 0 || evalQuery(expr, norm(sec.textContent));
            sec.classList.toggle('is-hidden-by-search', !isMatch);
            if (!isMatch) return;
            matchCount++;
            if (hits.length && hits.length < blocks.length) {
                blocks.forEach(function (b) {
                    if (hits.indexOf(b) !== -1) return;
                    b.forEach(function (el) { el.classList.add('is-hidden-by-search'); });
                });
            }
            blockCount += hits.length || blocks.length;
            if (regex) highlightText(sec, regex);
        });

        var html = '<b>' + matchCount + '</b>개 항목' + (matchCount ? ' · 소제목 <b>' + blockCount + '</b>개' : '') + '에서 발견됨';
        if (parsed.hasOps) html = '해석: <code>' + escapeHTML(showQuery(expr)) + '</code> → ' + html;
        else html = '"' + escapeHTML(expr.w !== undefined ? expr.w.trim() : keyword) + '" 검색 결과: ' + html;
        if (parsed.warns.length) html += '<span class="search-warn"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ' + escapeHTML(parsed.warns.join(' · ')) + '</span>';
        setStatus(html, parsed.warns.length > 0);
        noResultsEl.hidden = matchCount !== 0;
        notifySearched(keyword);
    }

    // 검색 뒤 섹션 innerHTML이 다시 그려지므로, 탭 등 섹션 내부 상태를 복원할 수 있게 알린다.
    function notifySearched(keyword) {
        document.dispatchEvent(new CustomEvent('fee:searched', { detail: { keyword: keyword } }));
    }

    if (searchInput) {
        searchInput.addEventListener('input', function () {
            clearTimeout(searchDebounceTimer);
            var value = searchInput.value;
            searchDebounceTimer = setTimeout(function () { runSearch(value); }, 200);
        });
        searchInput.addEventListener('focus', function () {
            if (!searchInput.value.trim()) setStatus(SYNTAX_HELP);
        });
        searchInput.addEventListener('blur', function () {
            if (!searchInput.value.trim()) searchStatusBar.hidden = true;
        });
        searchInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                var firstVisible = sections.find(function (s) { return !s.classList.contains('is-hidden-by-search'); });
                if (firstVisible) {
                    firstVisible.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
            if (e.key === 'Escape') {
                searchInput.value = '';
                runSearch('');
                searchInput.blur();
            }
        });
    }
    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', function () {
            searchInput.value = '';
            runSearch('');
            searchInput.focus();
        });
    }
    if (searchStatusClose) {
        searchStatusClose.addEventListener('click', function () {
            searchStatusBar.hidden = true;
        });
    }

    /* ---------------------------------------------------
       7) 맨 위로 버튼
    --------------------------------------------------- */
    var backToTopBtn = document.getElementById('backToTopBtn');
    window.addEventListener('scroll', function () {
        backToTopBtn.hidden = window.scrollY < 400;
    }, { passive: true });
    if (backToTopBtn) {
        backToTopBtn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

})();
