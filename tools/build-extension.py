#!/usr/bin/env python3
"""수수료정보안내 확장 프로그램 패키지 만들기 (크롬용·웨일용 zip)

    python3 tools/build-extension.py [출력 폴더]   # 기본: dist/

- 크롬·엣지용: chrome-extension/ 그대로 (side_panel + sidePanel 권한)
- 웨일용: manifest에서 side_panel·sidePanel 권한과 action(툴바 버튼)·_execute_action 단축키를 빼고
  웨일 사이드바(sidebar_action)를 넣는다(웨일은 action과 sidebar_action을 함께 쓸 수 없음).
  나머지 파일(background.js 등)은 같다 — background.js가 브라우저를 구분해 동작한다.
"""
import json
import pathlib
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'chrome-extension'
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'dist'


def whale_manifest(m):
    m = json.loads(json.dumps(m))
    m.pop('side_panel', None)
    # 웨일은 sidebar_action을 툴바 버튼과 같은 종류로 보므로 action과 함께 쓸 수 없다
    # ("Only one of 'browser_action', 'page_action', and 'app' can be specified").
    # 사이드바 아이콘으로 열고, action에 묶인 단축키(_execute_action)도 뺀다.
    m.pop('action', None)
    cmds = {k: v for k, v in m.get('commands', {}).items() if k != '_execute_action'}
    if cmds:
        m['commands'] = cmds
    else:
        m.pop('commands', None)
    m['permissions'] = [p for p in m.get('permissions', []) if p != 'sidePanel']
    m['sidebar_action'] = {
        'default_page': 'panel.html',
        'default_title': '수수료정보안내',
        'default_icon': {'16': 'icons/icon-16.png', '32': 'icons/icon-32.png'},
        'use_navigation_bar': False,
    }
    return m


def build(name, manifest):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f'{name}-{manifest["version"]}.zip'
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(SRC.rglob('*')):
            if f.is_dir() or f.name.startswith('.'):
                continue
            rel = f.relative_to(SRC).as_posix()
            if rel == 'manifest.json':
                z.writestr(rel, json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
            else:
                z.write(f, rel)
    print('만듦:', path)


if __name__ == '__main__':
    base = json.loads((SRC / 'manifest.json').read_text(encoding='utf-8'))
    build('fee-schedule-chrome-extension', base)
    build('fee-schedule-whale-extension', whale_manifest(base))
