#!/usr/bin/env python3
"""수수료정보안내 확장 프로그램 패키지 만들기

    python3 tools/build-extension.py [출력 폴더]   # 기본: dist/

만드는 zip (소스는 모두 chrome-extension/ 하나, manifest만 다름)
- fee-schedule-chrome-extension        : 크롬·엣지용. 툴바 아이콘 → 사이드 패널(side_panel + sidePanel 권한)
- fee-schedule-whale-extension         : 웨일 툴바형(권장). 주소창 옆 확장앱 목록에 아이콘 → 팝업(popup.html)
- fee-schedule-whale-sidebar-extension : 웨일 사이드바형. 웨일 사이드바에 아이콘 → 사이드바(sidebar_action)

웨일은 sidebar_action을 툴바 버튼(action/browser_action)과 같은 종류로 보아 한 확장에 둘 다 넣을 수 없다
("Only one of 'browser_action', 'page_action', and 'app' can be specified"). 그래서 웨일은 두 가지로 나눈다.
두 웨일 패키지를 함께 설치하면 오른쪽 클릭 메뉴·주소창 fee 키워드가 겹치므로 하나만 설치한다.
background.js 등 나머지 파일은 공용 — background.js가 브라우저와 패키지 종류를 구분해 동작한다.
"""
import json
import pathlib
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'chrome-extension'
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'dist'


def copy(m):
    return json.loads(json.dumps(m))


def without_side_panel(m):
    m = copy(m)
    m.pop('side_panel', None)
    m['permissions'] = [p for p in m.get('permissions', []) if p != 'sidePanel']
    return m


def whale_toolbar_manifest(base):
    """주소창 옆 확장앱 목록에 아이콘을 두고, 누르면 팝업으로 연다."""
    m = without_side_panel(base)
    m['action']['default_popup'] = 'popup.html'
    m['action']['default_title'] = '수수료정보안내 (Alt+Shift+F)'
    return m


def whale_sidebar_manifest(base):
    """웨일 사이드바에 아이콘을 둔다. action과 함께 쓸 수 없어 action·_execute_action 단축키를 뺀다."""
    m = without_side_panel(base)
    m.pop('action', None)
    cmds = {k: v for k, v in m.get('commands', {}).items() if k != '_execute_action'}
    if cmds:
        m['commands'] = cmds
    else:
        m.pop('commands', None)
    m['sidebar_action'] = {
        'default_page': 'panel.html',
        'default_title': '수수료정보안내',
        'default_icon': {'16': 'icons/icon-16.png', '32': 'icons/icon-32.png'},
        'use_navigation_bar': False,
    }
    return m


def build(name, manifest, skip=()):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f'{name}-{manifest["version"]}.zip'
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(SRC.rglob('*')):
            if f.is_dir() or f.name.startswith('.'):
                continue
            rel = f.relative_to(SRC).as_posix()
            if rel in skip:
                continue
            if rel == 'manifest.json':
                z.writestr(rel, json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
            else:
                z.write(f, rel)
    print('만듦:', path)


if __name__ == '__main__':
    base = json.loads((SRC / 'manifest.json').read_text(encoding='utf-8'))
    build('fee-schedule-chrome-extension', base, skip={'popup.html'})
    build('fee-schedule-whale-extension', whale_toolbar_manifest(base))
    build('fee-schedule-whale-sidebar-extension', whale_sidebar_manifest(base), skip={'popup.html'})
