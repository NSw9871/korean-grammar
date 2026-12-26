#!/usr/bin/env python3
# 배포판을 만든 뒤 점검용 흔적이 남았는지 보는 검사. 하나라도 남으면 종료 코드 1.
#   python3 v4/tools/scan_app.py app            검사만
#   python3 v4/tools/scan_app.py --strip app    빌드한 폴더에서 점검 모드 갈래를 끄고(window.KGCHK → false) 검사
# build_app.py에서는 파일을 다 만든 뒤 sys.exit(scan(폴더))로 부르면 된다. 이 폴더(tools)와 check.js, 변경 기록 파일은 배포판에 넣지 않는다.
import pathlib, re, sys

TEXT = {'.js', '.css', '.html', '.json', '.webmanifest', '.txt'}
BANNED = [
    ('점검 모드 스위치', r'KGCHK'),
    ('점검 저장 칸', r'kgchk[\w]*\.check'),
    ('점검 스크립트', r'\bcheck\.js\b'),
    ('점검 막대·창', r'\bkgc-(top|ov|btn|id)|data-kgc\b'),
    ('점검용 다이아', r'다이아 500개|KGShop\.grant'),
    ('점검 저장 키', r'kgchk_v\d'),
]
NOFILE = ('check.js', 'changelog.js', 'changelog-view.js', 'changelog.css', 'tools')

def files(root):
    return [f for f in sorted(pathlib.Path(root).rglob('*')) if f.is_file() and f.suffix in TEXT]

def strip(root):
    n = 0
    for f in files(root):
        if f.suffix not in ('.js', '.html'): continue
        t = f.read_text(encoding='utf-8'); u = re.sub(r'!!window\.KGCHK|window\.KGCHK(?!\s*=[^=])', 'false', t)
        if u != t: f.write_text(u, encoding='utf-8'); n += 1
    return n

def scan(root):
    root = pathlib.Path(root); bad = []
    if not (root / 'index.html').is_file():
        print('검사할 폴더에 index.html이 없습니다:', root); return 1
    bad += ['%s: 배포판에 들어가면 안 되는 파일' % n for n in NOFILE if (root / n).exists()]
    for f in files(root):
        for i, line in enumerate(f.read_text(encoding='utf-8').split('\n'), 1):
            for name, rx in BANNED:
                m = re.search(rx, line)
                if m: bad.append('%s:%d: %s — %s' % (f.relative_to(root), i, name, line[max(0, m.start() - 30):m.end() + 30].strip()))
    print('\n'.join(bad) if bad else '점검용 흔적 없음'); print('찾은 곳', len(bad))
    return 1 if bad else 0

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if x != '--strip']
    if len(a) != 1: sys.exit('쓰는 법: scan_app.py [--strip] 폴더')
    if '--strip' in sys.argv: print('점검 갈래를 끈 파일', strip(a[0]))
    sys.exit(scan(a[0]))
