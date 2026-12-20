#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""고등 국어 문법 미니앱 검증 스크립트
- HTML/CSS 정적 검사 (외부 리소스 금지, safe-area, 접근성 대비, 새 UI 클래스)
- JS 문법 검사 (esprima) + quickjs 가상 DOM 실행 검사
- 문항 데이터 40단계·200문항(1단계 품사 40단계 200문항) 무결성
- kg.v1.* 저장 키 구조, migrateV2 보존 검사
- 단원별 색상 테마(data-unit·--u-* 변수) 라이트/다크 명암비 4.5 이상 검사, 2·3·4단원 제외 백업 검사
- 퀴즈 흐름·효과음(Web Audio)·사운드 토글 동작 검사
"""
import json
import os
import re
import sys

import esprima
import quickjs

HERE = os.path.dirname(os.path.abspath(__file__))
HTML_PATH = os.path.join(HERE, "..", "index.html")

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append((name, ok, detail))
    print(("PASS  " if ok else "FAIL  ") + name + (("  :: " + str(detail)) if (detail and not ok) else ""))
    return ok


html = open(HTML_PATH, encoding="utf-8").read()
style = re.search(r"<style>(.*?)</style>", html, re.S).group(1)
script = re.search(r"<script>(.*?)</script>", html, re.S).group(1)

# ============================================================
# 1. 정적 검사 — 외부 리소스·구조·접근성
# ============================================================
check("외부 스크립트/스타일/폰트 없음 (오프라인 동작)",
      not re.search(r"<(script|link)[^>]+(src|href)\s*=\s*[\"']https?:", html)
      and "url(http" not in style and "@import" not in style)
check("safe-area-inset-bottom 유지", html.count("env(safe-area-inset-bottom)") >= 3,
      html.count("env(safe-area-inset-bottom)"))
check("뷰포트 메타 유지", 'width=device-width' in html and 'viewport-fit=cover' in html)

for sel in [".sndbtn", ".xpfloat", "@keyframes xpfloat", "@keyframes combopulse",
            "@keyframes heartlost", "@keyframes chiphurt", "@keyframes barfill",
            "@keyframes barshimmer", ".confetti", "@keyframes conffall",
            ".opt.wrong.shake", ".oxb.wrong.shake", ".slot.wrong.shake",
            ".placed.wrong.shake", "@media (prefers-reduced-motion: reduce)",
            ".chip.hearts-chip", ".hearts-timer", ".hearts-note", ".heartbox", ".btn.waiting"]:
    check("CSS 존재: " + sel, sel in style)

check("사운드 토글 터치 영역 44px",
      re.search(r"\.sndbtn\{[^}]*width:44px;height:44px", style) is not None)

# ---------- order(카드 배열) 가로 문장형 배치 CSS ----------
def css_rule(sel):
    mm = re.search(r"(?m)^" + re.escape(sel) + r"\{([^}]*)\}", style)
    return mm.group(1) if mm else ""

_tray_css = css_rule(".tray")
check("order 가로 배치: .tray 가 flex-wrap 가로 흐름",
      "display:flex" in _tray_css and "flex-wrap:wrap" in _tray_css
      and "align-items:center" in _tray_css and "gap:" in _tray_css, _tray_css)
_placed_css = css_rule(".placed")
check("order 가로 배치: .placed 가 내용 폭 인라인 칩",
      "inline-flex" in _placed_css and "width:auto" in _placed_css
      and "flex:0 0 auto" in _placed_css, _placed_css)
check("order 가로 배치: 세로 번호 배지(.placed .no) 제거", ".placed .no{" not in style)
check("order 가로 배치: 끼워 넣기 인디케이터가 좌우 세로 바",
      ".placed.ins::before" in style and ".placed.insend::after" in style
      and "left:-5px" in style and "right:-5px" in style)
check("order 가로 배치: 선택 풀 .chips 도 flex-wrap 가로 흐름",
      re.search(r"\.chips\{[^}]*display:flex[^}]*flex-wrap:wrap", style) is not None)
check("match 라벨 래퍼 .mtxt + flex gap", ".mbtn .mtxt{" in style
      and re.search(r"\.mbtn\{[^}]*display:flex[^}]*\bgap:", style) is not None)

# ---------- 단원별 색상 테마 CSS ----------
for sel in ['[data-unit="1"]{--u-main:#2F6B4F', '[data-unit="2"]{--u-main:#2E5392',
            '[data-unit="3"]{--u-main:#8A5A12', '[data-unit="4"]{--u-main:#96406B',
            '--u-main:#6FD3A4', '--u-main:#84AAE6',
            ".statusbar[data-unit]{border-bottom-color", ".statusbar[data-unit] .brand em{color:var(--u-main)}",
            ".pathwrap svg.trail path.on{stroke:var(--u-main)",
            ".node-wrap.locked .node{background:var(--wash);color:var(--muted);border-style:dashed;border-color:color-mix(in srgb, var(--u-main) 32%, var(--line))}",
            ".node-wrap.open .node{border:2.5px solid var(--u-main);color:var(--u-main)}",
            ".node-wrap.done .node{background:var(--u-main);border:2.5px solid var(--u-main);color:var(--u-on);box-shadow:0 3px 0 var(--u-main-d)}",
            "border:2px solid var(--u-main);opacity:.32;animation:halo",
            "border:1.5px solid var(--u-main);border-radius:6px",
            ".stop:not(.locked) .tag{background:var(--u-soft);color:var(--u-main)}",
            ".dots i.on{background:var(--u-main)}",
            ".km.on{border-color:var(--u-main);background:var(--u-soft)}",
            ".unitband .tag{", "color:var(--u-on);", "background:var(--u-main);padding:5px 10px",
            "box-shadow:0 2px 0 var(--u-main-d);flex:0 0 auto",
            ".unitband .rule{flex:1;min-width:10px;height:0;border-top:2px dashed color-mix(in srgb, var(--u-main) 45%, var(--line))}",
            ".unitband .sub{font-size:11px;font-weight:700;color:var(--u-main)",
            ".screen[data-unit] .btn.primary,.sheet[data-unit] .btn.primary{background:var(--u-main);color:var(--u-on);box-shadow:0 3px 0 var(--u-main-d)}",
            ".sheet[data-unit] .stat b{color:var(--u-main)}",
            "linear-gradient(170deg,var(--u-hero-a),var(--u-hero-b))",
            ".bar i.cur{background:color-mix(in srgb, var(--u-main) 26%, var(--wash))",
            "background-color:var(--u-main);background-repeat:no-repeat;background-size:260% 100%",
            ".tag.unit{background:var(--u-soft);color:var(--u-main)}",
            "background:var(--u-soft);border-radius:14px;padding:13px 13px",
            "margin:0 0 3px;border-left:3px solid var(--u-main)",
            "margin:8px 0 2px;color:var(--u-main);animation:bigpop"]:
    check("단원 테마 CSS: " + sel, sel in style)

check("단원 테마: .ccard가 단원 그라디언트 변수를 씀(고정 초록 오버라이드 제거)",
      ".ccard{background:" not in style)
check("단원 테마: 개념 카드 밝은 글자 고정 팔레트(#E6EEF5/#DCE8F5)",
      "color:#E6EEF5" in style and "color:#DCE8F5" in style)
check("상태바 브랜드 말줄임 구조", ".bt{" in style)
check("작은 화면 상태바 미디어쿼리", "@media (max-width:400px)" in style)

# 대비(contrast) 검사
def parse_vars(block):
    return dict(re.findall(r"--([\w-]+)\s*:\s*(#[0-9A-Fa-f]{6})\s*;", block))

root_block = re.search(r":root\s*\{(.*?)\n\}", style, re.S).group(1)
dark_block = re.search(r"@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{(.*?)\}\s*\}", style, re.S).group(1)
light = parse_vars(root_block)
dark = dict(light)
dark.update(parse_vars(dark_block))


def lum(h):
    h = h.lstrip("#")
    r, g, b = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


PAIRS = [
    ("ink", "bg"), ("ink", "paper"), ("muted", "bg"), ("muted", "paper"), ("muted", "wash"),
    ("chalk", "bg"), ("chalk", "paper"), ("chalk", "chalk-soft"),
    ("coral", "bg"), ("coral", "paper"), ("coral", "coral-soft"),
    ("gold", "bg"), ("gold", "paper"),
    ("on-chalk", "chalk"), ("on-coral", "coral"), ("bg", "ink"),
]
for mode, pal in (("라이트", light), ("다크", dark)):
    for fg, bg in PAIRS:
        if fg not in pal or bg not in pal:
            check(f"대비 {mode} {fg}/{bg}", False, "변수 없음")
            continue
        ratio = contrast(pal[fg], pal[bg])
        check(f"대비 {mode} {fg} on {bg} >= 4.5 ({ratio:.2f})", ratio >= 4.5, f"{ratio:.2f}")

check("다크 primary 버튼 글자(var(--on-chalk))", "color:var(--on-chalk)" in style and "--on-chalk:#0C1F17" in dark_block)

# ---------- 단원별 팔레트 명암비 (라이트/다크, 1~4단원 변수 모두 검사) ----------
def dark_media_ranges(css):
    """@media (prefers-color-scheme: dark){...} 블록의 [시작, 끝) 구간 목록."""
    out = []
    for mm in re.finditer(r"@media\s*\(prefers-color-scheme:\s*dark\)\s*\{", css):
        depth = 0
        for j in range(mm.end() - 1, len(css)):
            if css[j] == "{":
                depth += 1
            elif css[j] == "}":
                depth -= 1
                if depth == 0:
                    out.append((mm.start(), j + 1))
                    break
    return out

DARK_RANGES = dark_media_ranges(style)

def unit_palette(unit):
    light_p, dark_p = {}, {}
    for mm in re.finditer(r'\[data-unit="' + str(unit) + r'"\]\s*\{([^}]*)\}', style):
        vals = parse_vars(mm.group(1))
        if any(a <= mm.start() < b for a, b in DARK_RANGES):
            dark_p.update(vals)
        else:
            light_p.update(vals)
    return light_p, dark_p

UNIT_KEYS = ("u-main", "u-main-d", "u-soft", "u-on", "u-hi", "u-hero-a", "u-hero-b")
CARD_INKS = ("#FFFDF4", "#EAF0E4", "#E6EEF5", "#F6DFA0")
check("단원 테마 기본 :root 변수(라이트·다크)", all(k in light for k in UNIT_KEYS) and all(k in dark for k in UNIT_KEYS),
      [k for k in UNIT_KEYS if k not in light or k not in dark])
for unit in (1, 2, 3, 4):
    lp, dp = unit_palette(unit)
    check(f"단원 {unit} 팔레트: 라이트·다크 7개 변수 정의", all(k in lp for k in UNIT_KEYS) and all(k in dp for k in UNIT_KEYS),
          (sorted(lp.keys()), sorted(dp.keys())))
    if not (all(k in lp for k in UNIT_KEYS) and all(k in dp for k in UNIT_KEYS)):
        continue
    for mode, pal, base in (("라이트", lp, light), ("다크", dp, dark)):
        problems, worst = [], 999.0
        for surf in ("bg", "paper", "wash"):
            r = contrast(pal["u-main"], base[surf])
            worst = min(worst, r)
            if r < 4.5:
                problems.append(f"u-main/{surf}={r:.2f}")
        r = contrast(pal["u-on"], pal["u-main"])
        worst = min(worst, r)
        if r < 4.5:
            problems.append(f"u-on/u-main={r:.2f}")
        r = contrast(pal["u-main"], pal["u-soft"])
        worst = min(worst, r)
        if r < 4.5:
            problems.append(f"u-main/u-soft={r:.2f}")
        for ink in CARD_INKS:
            for hk in ("u-hero-a", "u-hero-b"):
                r = contrast(ink, pal[hk])
                worst = min(worst, r)
                if r < 4.5:
                    problems.append(f"{ink}/{hk}={r:.2f}")
        check(f"단원 {unit} 테마 {mode} 명암비 전부 >= 4.5 (최솟값 {worst:.2f})", not problems, problems)
check("하드코딩 흰 글자색 잔존 없음(버튼/배지/번호)",
      not re.search(r"(\.btn\.(primary|coral)|\.node-wrap\.done \.node|\.opt\.(right|wrong) \.n|\.placed \.no|\.condbox \.ck)\{[^}]*color:#fff", style))

# 저장 키 문서 문자열 검사
for key_literal in ['xp:"kg.v1.xp"', 'allOpen:"kg.v1.allopen"', 'mute:"kg.v1.mute"', 'sound:"kg.v1.sound"',
                    'return "kg.v1.stage."+n+".done"', 'return "kg.v1.stage."+n+".best"',
                    'return "kg.v1.stage."+n+".streak"', 'return "kg.v1.item."+id+".seen"',
                    'return "kg.v1.item."+id+".wrong"', 'const MIG_KEY = "kg.mig.v2"',
                    'hearts:"kg.v1.hearts"', 'heartTs:"kg.v1.heartTs"']:
    check("저장 키 정의 유지: " + key_literal, key_literal in script)

# ============================================================
# 2. JS 문법 검사 (esprima)
# ============================================================
try:
    esprima.parseScript(script)
    check("esprima JS 문법 검사", True)
except Exception as e:  # noqa
    check("esprima JS 문법 검사", False, str(e))

# ============================================================
# 3. quickjs 가상 DOM 실행
# ============================================================
PRELUDE = r"""
var __ls = __SEED__;
var localStorage = {
  getItem: function(k){ return Object.prototype.hasOwnProperty.call(__ls, k) ? __ls[k] : null; },
  setItem: function(k, v){ __ls[k] = String(v); },
  removeItem: function(k){ delete __ls[k]; },
  key: function(i){ var ks = Object.keys(__ls); return i < ks.length ? ks[i] : null; },
  get length(){ return Object.keys(__ls).length; }
};
var __timers = [], __tid = 1;
function setTimeout(fn, ms){ __timers.push({ id: __tid, ms: ms || 0, fn: fn }); return __tid++; }
function clearTimeout(id){ for(var i=0;i<__timers.length;i++){ if(__timers[i].id === id){ __timers.splice(i,1); return; } } }
var __intervals = [];
function setInterval(fn, ms){ __intervals.push({ id: __tid, ms: ms || 0, fn: fn }); return __tid++; }
function clearInterval(id){ for(var i=0;i<__intervals.length;i++){ if(__intervals[i].id === id){ __intervals.splice(i,1); return; } } }
function __flushTimers(max){
  var n = 0;
  while(__timers.length && n++ < (max || 300)){ var t = __timers.shift(); t.fn(); }
}
var __handlers = {};
var __elements = {};
var document = {
  addEventListener: function(type, fn, opts){
    (__handlers[type] = __handlers[type] || []).push({ fn: fn, capture: !!(opts === true || (opts && opts.capture)) });
  },
  getElementById: function(id){ return __elements[id] || (__elements[id] = { innerHTML: "" }); },
  querySelector: function(sel){ return null; },
  querySelectorAll: function(sel){ return []; },
  createElement: function(tag){ return { tagName: tag, style: {}, classList: { add: function(){}, remove: function(){} } }; },
  body: { appendChild: function(){} }
};
var window = { addEventListener: function(){}, scrollTo: function(){}, scrollY: 0 };
function __click(attrs){
  var el = {
    getAttribute: function(n){ return Object.prototype.hasOwnProperty.call(attrs, n) ? String(attrs[n]) : null; },
    closest: function(sel){ return sel === "[data-act]" ? el : null; }
  };
  var ev = { target: el, stopPropagation: function(){}, preventDefault: function(){} };
  var hs = __handlers.click || [];
  for(var i=0;i<hs.length;i++){ if(!hs[i].capture) hs[i].fn(ev); }
}
function __fire(type, ev){
  var hs = __handlers[type] || [];
  for(var i=0;i<hs.length;i++) hs[i].fn(ev || {});
}
function __html(id){ return (__elements[id] && __elements[id].innerHTML) || ""; }
"""

FAKE_AC = r"""
var __lastAC = null;
function __FakeAC(){
  __lastAC = this;
  this.state = "suspended";
  this.currentTime = 0;
  this.resumed = 0;
  this.oscs = [];
  this.destination = {};
  this.resume = function(){ this.resumed++; this.state = "running"; };
}
__FakeAC.prototype.createOscillator = function(){
  var ac = this;
  var o = { type: "sine", _f: 0, _t0: 0,
    frequency: { setValueAtTime: function(f, t){ o._f = f; o._t0 = t; }, exponentialRampToValueAtTime: function(){} },
    connect: function(){}, start: function(){ ac.oscs.push({ type: o.type, f: o._f, t: o._t0 }); }, stop: function(){} };
  return o;
};
__FakeAC.prototype.createGain = function(){
  return { gain: { setValueAtTime: function(){}, exponentialRampToValueAtTime: function(){} }, connect: function(){} };
};
window.AudioContext = __FakeAC;
"""


def make_ctx(seed=None, fake_ac=False, now=None):
    ctx = quickjs.Context()
    ctx.eval(PRELUDE.replace("__SEED__", json.dumps(seed or {}, ensure_ascii=False)))
    if now is not None:
        ctx.eval("Date.now = function(){ return " + str(now) + "; };")
    if fake_ac:
        ctx.eval(FAKE_AC)
    ctx.eval(script)
    return ctx


def set_now(ctx, t):
    ctx.eval("Date.now = function(){ return " + str(t) + "; };")


def text_only(html_str):
    return re.sub(r"<[^>]+>", "", html_str)


def ls(ctx):
    return json.loads(ctx.eval("JSON.stringify(__ls)"))


def state(ctx):
    return json.loads(ctx.eval("JSON.stringify(window.__KG.state())"))


def click(ctx, attrs):
    ctx.eval("__click(" + json.dumps(attrs, ensure_ascii=False) + ")")


def oscs(ctx):
    return json.loads(ctx.eval("JSON.stringify(__lastAC ? __lastAC.oscs : [])"))


# ---------- 컨텍스트 A: 신규 사용자 + 효과음 ON + 가짜 AudioContext ----------
ctx = make_ctx(fake_ac=True)
after_load = ls(ctx)
check("첫 로드에는 마이그레이션 표시만 기록(덮어쓰기 없음)", after_load == {"kg.mig.v2": "1"}, after_load)
check("초기 사운드 ON", ctx.eval("window.__KG.sound()") is True)
map_html = ctx.eval("__html('screen')")
status_html = ctx.eval("__html('status')")
check("지도 화면 렌더(40단계·200문항·새 제목)",
      "국어 문법 퀴즈로 배우자" in map_html and "40 COURSE" in map_html
      and "<h1>국어 문법 퀴즈로 배우자</h1>" in map_html
      and "1단계 품사" in map_html and "pathwrap" in map_html
      and "품사 40단계 200문항" in map_html
      and "문항 200개" in map_html and "완료 0/40단계" in map_html)
check("지도 상단 헤더: 새 제목·1단계 품사",
      '<span class="bt">국어 문법 퀴즈로 배우자</span><em>1단계 품사</em>' in status_html)
check("지도: 단원 배너 1개(data-unit 1)만 표시",
      map_html.count('class="unitband"') == 1
      and 'class="unitband" data-unit="1"' in map_html
      and 'class="unitband" data-unit="2"' not in map_html)
check("지도: 1단원 40개 노드에 data-unit=1",
      len(re.findall(r'class="node-wrap[^"]*" data-unit="1"', map_html)) == 40
      and len(re.findall(r'class="node-wrap[^"]*" data-unit="2"', map_html)) == 0)
check("지도: stop 카드 40개에 data-unit=1",
      len(re.findall(r'class="stop[^"]*" data-act="open-stage" data-n="\d+" data-unit="1"', map_html)) == 40
      and len(re.findall(r'class="stop[^"]*" data-act="open-stage" data-n="\d+" data-unit="2"', map_html)) == 0)
check("지도: 커넥터 path.seg·km 39개가 모두 data-unit=1",
      'data-seg="0" data-unit="1"' in map_html and 'data-seg="38" data-unit="1"' in map_html
      and 'data-seg="39"' not in map_html
      and len(re.findall(r'class="seg[^"]*" data-seg="\d+" data-unit="1"', map_html)) == 39
      and len(re.findall(r'class="seg[^"]*" data-unit="2"', map_html)) == 0
      and len(re.findall(r'class="km[^"]*" data-unit="1"', map_html)) == 39)
check("지도: 2·3·4단원 이름·배지 없음",
      all(t not in map_html for t in ("형태소", "단어의 형성", "용언의 활용", "단원 2", "단원 3", "단원 4")))
check("지도 하단 합계 '40단계 · 200문항'", "40단계 · 200문항" in map_html)
check("헤더 사운드 토글 존재", 'data-act="sound"' in status_html and 'class="sndbtn on"' in status_html
      and 'aria-pressed="true"' in status_html and 'aria-label="효과음 끄기"' in status_html)
check("지도 하단 효과음 버튼 문구", "효과음 켜짐" in map_html)

# 첫 제스처에서 resume()
ctx.eval("__fire('pointerdown', {})")
check("첫 포인터 제스처에 AudioContext.resume()", ctx.eval("__lastAC.resumed") >= 1 and ctx.eval("__lastAC.state") == "running")

# 단계 1 시작
click(ctx, {"data-act": "open-stage", "data-n": 1})
check("단계 시트 열림", state(ctx)["sheet"] and state(ctx)["sheet"]["type"] == "stage")
click(ctx, {"data-act": "start", "data-n": 1})
st = state(ctx)
check("퀴즈 시작", st["view"] == "quiz" and st["run"]["len"] == 5 and st["run"]["i"] == 0)

stages = json.loads(ctx.eval("JSON.stringify(window.__KG.STAGES)"))
s1 = stages[0]
items = s1["items"]
check("1단계 문항 5개 유형 확인", [it["type"] for it in items] == ["mc", "ox", "blank", "order", "match"])

qhtml = ctx.eval("__html('screen')")
qstatus = ctx.eval("__html('status')")
check("1단원(품사) 문제 화면 data-unit=1·단원 배지", 'class="screen" data-unit="1"' in qhtml
      and '<span class="tag unit">단원 1 · 품사</span>' in qhtml)
check("1단원 문제 상태바에 단원 색 data-unit=1", '<div class="statusbar" data-unit="1">' in qstatus)
check("진행 바 현재 문항 표시(cur)", 'class="cur"' in qhtml)
check("진행 바 shimmer 클래스 규칙", ".bar i.on" in style and "barshimmer" in style)

# --- 1번 문항(mc) 오답 ---
osc_before = len(oscs(ctx))
click(ctx, {"data-act": "answer", "data-v": 0})   # s1q1 정답은 2
s = state(ctx)
after_wrong = ls(ctx)
scr = ctx.eval("__html('screen')")
sts = ctx.eval("__html('status')")
ov = ctx.eval("__html('overlay')")
check("오답 판정 — 글로벌 하트 3→2 저장", s["last"]["correct"] is False
      and ls(ctx).get("kg.v1.hearts") == "2" and ls(ctx).get("kg.v1.heartTs") not in (None, "", "0"), ls(ctx).get("kg.v1.hearts"))
check("오답 선택지 shake 클래스", "opt wrong shake" in scr)
check("하트 감소 연출( lost + hurt )", " lost" in sts and "chip hurt" in sts)
check("상태바 글로벌 하트 칩: 남은 시간 10:00 카운트다운 표시", 'chip hearts-chip' in sts
      and 'hearts-timer js-heart-remain' in sts and "10:00" in sts)
check("오답 피드백 시트", 'class="fb wrong"' in ov and "아쉬워요" in ov)
check("오답 저장 키 kg.v1.item.s1q1.wrong=1", after_wrong.get("kg.v1.item.s1q1.wrong") == "1")
check("오답에는 XP 미지급", "kg.v1.xp" not in after_wrong)
w_osc = oscs(ctx)[osc_before:]
check("오답 효과음 = 틱 1음 + 낮은 두 음(349→261)", len(w_osc) == 3 and abs(w_osc[0]["f"] - 1180) < 1
      and abs(w_osc[1]["f"] - 349.23) < 1 and abs(w_osc[2]["f"] - 261.63) < 1, w_osc)

click(ctx, {"data-act": "continue"})
s = state(ctx)
check("계속하기 → 2번 문항", s["run"]["i"] == 1 and s["last"] is None)
sts = ctx.eval("__html('status')")
check("다음 문항에서 하트 연출 해제", " lost" not in sts and "chip hurt" not in sts)

# --- 2번 문항(ox) 정답 ---
q2 = items[1]
click(ctx, {"data-act": "answer", "data-v": "o" if q2["a"] else "x"})
s = state(ctx)
sts = ctx.eval("__html('status')")
check("2번 정답", s["last"]["correct"] is True and s["run"]["streak"] == 1)
check("정답 +XP 플로팅", 'class="xpfloat"' in sts and "+10 XP" in sts)
check("연속 1에서는 콤보 펄스 없음", "chip fire pulse" not in sts)
check("XP 저장 kg.v1.xp=10", ls(ctx).get("kg.v1.xp") == "10")
r_osc = [o for o in oscs(ctx) if abs(o["f"] - 659.25) < 1 or abs(o["f"] - 880) < 1]
check("정답 효과음 = 밝은 두 음(659→880)", len(r_osc) == 2, r_osc)

click(ctx, {"data-act": "continue"})

# --- 3번 문항(blank) 정답 ---
q3 = items[2]
used = set()
for want in q3["a"]:
    idx = next(i for i, c in enumerate(q3["chips"]) if c == want and i not in used)
    used.add(idx)
    click(ctx, {"data-act": "chip", "data-i": idx})
click(ctx, {"data-act": "blank-check"})
s = state(ctx)
check("3번 빈칸 정답", s["last"]["correct"] is True and s["run"]["streak"] == 2)
check("XP 누적 22", ls(ctx).get("kg.v1.xp") == "22", ls(ctx).get("kg.v1.xp"))
click(ctx, {"data-act": "continue"})

# --- 4번 문항(order) 정답 → 3연속 콤보 ---
q4 = items[3]
osc_before_combo = len(oscs(ctx))
for ci in q4["answer"]:
    click(ctx, {"data-act": "ocard", "data-i": ci})
click(ctx, {"data-act": "order-check"})
s = state(ctx)
sts = ctx.eval("__html('status')")
check("4번 조립 정답", s["last"]["correct"] is True and s["run"]["streak"] == 3)
check("3연속 콤보 펄스", "chip fire pulse" in sts)
check("콤보 +14 XP 플로팅", "+14 XP" in sts)
combo_osc = oscs(ctx)[osc_before_combo:]
combo_tones = [o for o in combo_osc if o["f"] in (880, 1108.73, 1318.51, 1760)]
check("콤보 효과음 = 높은 화음 4음", [round(o["f"], 2) for o in combo_tones] == [880, 1108.73, 1318.51, 1760], combo_osc)
check("XP 누적 36", ls(ctx).get("kg.v1.xp") == "36")
click(ctx, {"data-act": "continue"})

# --- 5번 문항(match) 라벨 렌더: flex 직속 노드로 쪼개지지 않고 .mtxt 한 덩어리 안에 밑줄·공백 유지 ---
match_html = ctx.eval("__html('screen')")
check("match 라벨: [[새]] 옷 공백 유지(한 덩어리 .mtxt span)",
      '<span class="mtxt"><u>새</u> 옷</span>' in match_html
      and '<span class="mtxt"><u>먹다</u></span>' in match_html
      and '<span class="mtxt">학생<u>이다</u></span>' in match_html
      and match_html.count('class="mtxt"') == 8, match_html.count('class="mtxt"'))
check("match 왼쪽 라벨이 .mtxt span 안에 들어가 flex 직속으로 쪼개지지 않음",
      re.search(r'data-act="mleft"[^>]*><span class="mtxt"', match_html) is not None
      and re.search(r'data-act="mleft"[^>]*><u>', match_html) is None
      and re.search(r'data-act="mleft"[^>]*>[^<]', match_html) is None)

# --- 5번 문항(match) 정답 ---
q5 = items[4]
order = json.loads(ctx.eval("JSON.stringify(window.__KG.rightOrder({id:" + json.dumps(q5["id"]) + ",pairs:" + json.dumps(q5["pairs"]) + "}))"))
used_ri = set()
for li in range(len(q5["pairs"])):
    j = next(j for j, ri in enumerate(order) if ri not in used_ri and q5["pairs"][ri][1] == q5["pairs"][li][1])
    used_ri.add(order[j])
    click(ctx, {"data-act": "mleft", "data-i": li})
    click(ctx, {"data-act": "mright", "data-i": j})
ctx.eval("__flushTimers()")
s = state(ctx)
check("5번 짝짓기 정답", s["last"] and s["last"]["correct"] is True and s["run"]["streak"] == 4)
check("XP 누적 52 (10+12+14+16)", ls(ctx).get("kg.v1.xp") == "52", ls(ctx).get("kg.v1.xp"))
click(ctx, {"data-act": "continue"})
s = state(ctx)
res = ctx.eval("__html('screen')")
check("결과 화면 전환", s["view"] == "result")
check("스테이지 클리어 축하 파티클", 'class="confetti"' in res and res.count("<i style=") >= 18)
check("결과 타이틀/점수", "아주 좋아요" in res and "80" in res)
check("결과 화면 메인 '다음 단계로 →' 버튼(미완료 다음 단계·하트 있음)",
      'data-act="next-stage"' in res and "다음 단계로 →" in res
      and res.index("다음 단계로 →") < res.index("이 단계 다시 풀기"))
check("결과 화면 기존 '이 단계 다시 풀기'·'지도로' 버튼 유지",
      'data-act="start" data-n="1"' in res and "이 단계 다시 풀기" in res
      and 'data-act="back-map"' in res and ">지도로</button>" in res)
after_finish = ls(ctx)
check("완료 저장 키 kg.v1.stage.1.done=1", after_finish.get("kg.v1.stage.1.done") == "1")
check("최고 점수 kg.v1.stage.1.best=80", after_finish.get("kg.v1.stage.1.best") == "80", after_finish.get("kg.v1.stage.1.best"))
check("최고 연속 kg.v1.stage.1.streak=4", after_finish.get("kg.v1.stage.1.streak") == "4", after_finish.get("kg.v1.stage.1.streak"))
check("푼 문항 seen 저장", all(after_finish.get("kg.v1.item.s1q%d.seen" % i) == "1" for i in range(1, 6)))
check("맞힌 문항 wrong 해제(1번만 남음)",
      after_finish.get("kg.v1.item.s1q1.wrong") == "1" and "kg.v1.item.s1q2.wrong" not in after_finish)
fin_osc = [o for o in oscs(ctx) if abs(o["f"] - 523.25) < 1 or abs(o["f"] - 1046.5) < 1]
check("클리어 팡파레(523→1046 포함)", len(fin_osc) >= 2, fin_osc)
check("총 효과음 6종 이내로 과하지 않음", 10 <= len(oscs(ctx)) <= 45, len(oscs(ctx)))

# --- 사운드 토글 ---
click(ctx, {"data-act": "sound"})
check("사운드 OFF 저장 kg.v1.sound=0", ls(ctx).get("kg.v1.sound") == "0" and ls(ctx).get("kg.v1.mute") == "1")
check("사운드 OFF 상태 반영", ctx.eval("window.__KG.sound()") is False
      and 'sndbtn off' in ctx.eval("__html('status')") and 'aria-pressed="false"' in ctx.eval("__html('status')"))
osc_n = len(oscs(ctx))
ctx.eval("window.__KG.render()")
click(ctx, {"data-act": "back-map"})
maph = ctx.eval("__html('screen')")
check("지도 하단 버튼 '효과음 꺼짐'", "효과음 꺼짐" in maph and 'data-act="sound"' in maph)
click(ctx, {"data-act": "sound"})
check("사운드 ON 재전환 저장 kg.v1.sound=1", ls(ctx).get("kg.v1.sound") == "1" and ls(ctx).get("kg.v1.mute") == "0")
check("OFF 중에는 효과음 미재생", len(oscs(ctx)) == osc_n + 1, (osc_n, len(oscs(ctx))))  # 켤 때 확인 틱 1음만

# ---------- 컨텍스트 B: kg.v1.sound 저장값 우선 ----------
ctx_b = make_ctx({"kg.v1.sound": "0"})
check("저장된 kg.v1.sound=0 이면 OFF로 시작", ctx_b.eval("window.__KG.sound()") is False)
ctx_b2 = make_ctx({"kg.v1.sound": "1", "kg.v1.mute": "1"})
check("kg.v1.sound=1 이 예전 mute=1 보다 우선", ctx_b2.eval("window.__KG.sound()") is True)
# 예전 kg.v1.mute 이어받기
ctx_c = make_ctx({"kg.v1.mute": "1"})
check("구 키 kg.v1.mute=1 이면 OFF로 이어받음", ctx_c.eval("window.__KG.sound()") is False)
click(ctx_c, {"data-act": "sound"})
check("토글 시 kg.v1.sound 기록 + 구 키 동기화",
      ls(ctx_c).get("kg.v1.sound") == "1" and ls(ctx_c).get("kg.v1.mute") == "0", ls(ctx_c))

# ---------- 컨텍스트 D: 기존 진행 데이터 보존 ----------
seed_d = {"kg.mig.v2": "1", "kg.v1.xp": "120", "kg.v1.stage.1.done": "1", "kg.v1.stage.1.best": "100",
          "kg.v1.stage.1.streak": "5", "kg.v1.item.s1q1.seen": "1", "kg.v1.item.s1q1.wrong": "1",
          "kg.v1.allopen": "1"}
ctx_d = make_ctx(seed_d)
got_d = ls(ctx_d)
check("기존 저장값 덮어쓰기 없음", all(got_d.get(k) == v for k, v in seed_d.items()), {k: got_d.get(k) for k in seed_d})
check("기존 XP 표시", "⚡ 120" in ctx_d.eval("__html('status')"))

# ---------- 컨텍스트 E: migrateV2 마이그레이션 ----------
seed_e = {"kg.v1.stage.5.done": "1", "kg.v1.stage.16.best": "80",
          "kg.v1.item.s5q1.seen": "1", "kg.v1.item.s16q5.wrong": "1",
          "kg.v1.stage.16.streak": "3", "kg.v1.stage.22.streak": "7"}
ctx_e = make_ctx(seed_e)
got_e = ls(ctx_e)
check("migrateV2: 옛 단계 키가 새 번호로 이동",
      got_e.get("kg.v1.stage.11.done") == "1" and got_e.get("kg.v1.stage.22.best") == "80"
      and got_e.get("kg.v1.item.s11q1.seen") == "1" and got_e.get("kg.v1.item.s22q5.wrong") == "1")
check("migrateV2: 옛 키 삭제", "kg.v1.stage.5.done" not in got_e and "kg.v1.item.s5q1.seen" not in got_e)
check("migrateV2: 대상 키(22.streak)가 이미 있으면 덮어쓰지 않음",
      got_e.get("kg.v1.stage.22.streak") == "7" and "kg.v1.stage.16.streak" not in got_e, got_e)
check("migrateV2: 완료 표시", got_e.get("kg.mig.v2") == "1")
ctx_e2 = make_ctx(got_e)
check("migrateV2: 1회성(재실행 시 변화 없음)", ls(ctx_e2) == got_e)

# ---------- 컨텍스트 F: AudioContext 미지원 환경에서도 무오류 ----------
ctx_f = make_ctx()
ctx_f.eval("__click(" + json.dumps({"data-act": "open-stage", "data-n": 1}) + ")")
ctx_f.eval("__click(" + json.dumps({"data-act": "start", "data-n": 1}) + ")")
ctx_f.eval("__click(" + json.dumps({"data-act": "answer", "data-v": 0}) + ")")
ctx_f.eval("__click(" + json.dumps({"data-act": "sound"}) + ")")
ctx_f.eval("__click(" + json.dumps({"data-act": "sound"}) + ")")
s_f = state(ctx_f)
check("AudioContext 없는 환경에서도 오류 없이 동작", s_f["view"] == "quiz" and s_f["last"]["correct"] is False)

# ---------- 컨텍스트 G: 표시 순서 기반 단계 열림 (기존 id 유지 + 새 단계 끼워 넣기) ----------
seed_g = {"kg.mig.v2": "1"}
for _n in range(1, 11):
    seed_g["kg.v1.stage.%d.done" % _n] = "1"
ctx_g = make_ctx(seed_g)
click(ctx_g, {"data-act": "open-stage", "data-n": 23})
check("10단계 완료 뒤 새 11단계(id 23) 열림", state(ctx_g)["sheet"] and state(ctx_g)["sheet"]["type"] == "stage"
      and state(ctx_g)["sheet"]["stage"] == 23)
click(ctx_g, {"data-act": "open-stage", "data-n": 24})
check("새 12단계(id 24)는 앞 단계(23) 전까지 잠김", state(ctx_g)["sheet"] and state(ctx_g)["sheet"]["type"] == "locked", state(ctx_g)["sheet"])
click(ctx_g, {"data-act": "open-stage", "data-n": 11})
check("제외된 2단원 단계(id 11)는 목록에 없어 열 수 없음",
      state(ctx_g)["sheet"] and state(ctx_g)["sheet"]["type"] == "locked"
      and state(ctx_g)["sheet"].get("stage") == 11, state(ctx_g)["sheet"])
seed_g2 = dict(seed_g)
seed_g2["kg.v1.stage.23.done"] = "1"
ctx_g2 = make_ctx(seed_g2)
click(ctx_g2, {"data-act": "open-stage", "data-n": 24})
check("11단계(id 23) 완료 뒤 12단계(id 24) 열림", state(ctx_g2)["sheet"] and state(ctx_g2)["sheet"]["type"] == "stage")
map_g = ctx_g.eval("__html('screen')")
check("지도에 새 단계 표시 번호 11(id 23)·마지막 40단계(id 52)",
      'data-n="23"' in map_g and 'data-n="52"' in map_g and 'data-n="11"' not in map_g
      and 'aria-label="수사 ② — 수사와 관형사 심화"' in map_g)

# ---------- 컨텍스트 H: 2단원 제외 후 1단원만 남은 상태 ----------
ctx_h = make_ctx({"kg.mig.v2": "1", "kg.v1.allopen": "1"})
map_h = ctx_h.eval("__html('screen')")
check("2단원 제외: 지도에 형태소 단원·id 11~14 노드 없음",
      'data-unit="2"' not in map_h
      and all(('data-n="%d"' % n) not in map_h for n in (11, 12, 13, 14))
      and 'data-n="52"' in map_h and 'data-n="1"' in map_h)
check("2단원 제외: 남은 단계는 모두 1단원 품사 40단계",
      len(re.findall(r'class="node-wrap[^"]*" data-unit="1"', map_h)) == 40)
ctx_h_r = make_ctx({"kg.mig.v2": "1", "kg.v1.allopen": "1", "kg.v1.item.s1q1.wrong": "1"})
click(ctx_h_r, {"data-act": "review"})
status_hr = ctx_h_r.eval("__html('status')")
check("오답 복습 상태바는 특정 단원 색을 입히지 않음", 'class="statusbar"' in status_hr and 'class="statusbar" data-unit' not in status_hr)

# ---------- 컨텍스트 I: order(카드 배열) 가로 문장형 UI·2차원 끼워 넣기 ----------
ctx_o = make_ctx({"kg.mig.v2": "1"})
click(ctx_o, {"data-act": "open-stage", "data-n": 1})
click(ctx_o, {"data-act": "start", "data-n": 1})
click(ctx_o, {"data-act": "answer", "data-v": 2})
click(ctx_o, {"data-act": "continue"})
click(ctx_o, {"data-act": "answer", "data-v": "o" if items[1]["a"] else "x"})
click(ctx_o, {"data-act": "continue"})
used_o = set()
for want in q3["a"]:
    idx = next(i for i, c in enumerate(q3["chips"]) if c == want and i not in used_o)
    used_o.add(idx)
    click(ctx_o, {"data-act": "chip", "data-i": idx})
click(ctx_o, {"data-act": "blank-check"})
click(ctx_o, {"data-act": "continue"})
s_o = state(ctx_o)
check("order 문항 도달", s_o["run"]["i"] == 3, s_o.get("run"))
html_o = ctx_o.eval("__html('screen')")
check("order 초기: 빈 문장 트레이 + 안내 문구(세로 번호 배지 없음)",
      'class="tray"' in html_o and 'class="emptyline"' in html_o
      and "문장처럼" in html_o and 'class="no"' not in html_o)
click(ctx_o, {"data-act": "ocard", "data-i": 0})
html_o = ctx_o.eval("__html('screen')")
check("order 카드 배치: .tray.has 가로 칩(.placed)·.w 래퍼, 번호 배지 없음",
      'class="tray has"' in html_o and 'class="placed"' in html_o
      and '<span class="w">' in html_o and 'data-act="oplace"' in html_o
      and 'class="no"' not in html_o)

rects_o = [
    {"top": 100, "bottom": 138, "left": 20, "right": 76},
    {"top": 100, "bottom": 138, "left": 84, "right": 140},
    {"top": 100, "bottom": 138, "left": 148, "right": 220},
    {"top": 146, "bottom": 184, "left": 20, "right": 76},
    {"top": 146, "bottom": 184, "left": 84, "right": 150},
]
def drop_o(x, y):
    return ctx_o.eval("window.__KG.dropIndexFrom(" + json.dumps(rects_o) + "," + str(x) + "," + str(y) + ")")
check("2차원 끼워 넣기: 첫 줄 왼쪽 절반/오른쪽 절반", drop_o(30, 118) == 0 and drop_o(60, 118) == 1)
check("2차원 끼워 넣기: 첫 줄 카드 사이·오른쪽 끝(줄바꿈 앞)",
      drop_o(80, 118) == 1 and drop_o(144, 118) == 2 and drop_o(225, 118) == 3)
check("2차원 끼워 넣기: 둘째 줄 안 한가운데/끝",
      drop_o(30, 165) == 3 and drop_o(88, 165) == 4 and drop_o(200, 165) == 5)
check("2차원 끼워 넣기: 위로 벗어나면 처음, 아래로 벗어나면 끝",
      drop_o(200, 60) == 0 and drop_o(30, 230) == 5)
check("2차원 끼워 넣기: 카드가 없으면 0", ctx_o.eval("window.__KG.dropIndexFrom([], 10, 10)") == 0)

for ci in (1, 2, 3):
    click(ctx_o, {"data-act": "ocard", "data-i": ci})
check("order 카드 4장 배치", state(ctx_o)["draft"]["placed"] == [0, 1, 2, 3], state(ctx_o)["draft"]["placed"])
ctx_o.eval("window.__KG.drag.begin(0)")
idx_o = ctx_o.eval("window.__KG.drag.over(144, 118, " + json.dumps(rects_o) + ")")
end_o = json.loads(ctx_o.eval("JSON.stringify(window.__KG.drag.end())"))
check("드래그 over(x,y) 2차원 삽입 자리 + end 시 순서 변경",
      idx_o == 2 and end_o["swallowed"] is True and end_o["placed"] == [1, 0, 2, 3], (idx_o, end_o))
check("reorderPlaced: 첫 카드를 끝으로", ctx_o.eval("window.__KG.reorderPlaced(0, 4)") == 3
      and state(ctx_o)["draft"]["placed"] == [0, 2, 3, 1], state(ctx_o)["draft"]["placed"])

# ---------- 데이터 무결성 (Python 쪽에서 원본 데이터 직접 검사) ----------
m = re.search(r"const STAGES = (\[.*?\n\]);\n", html, re.S)
data = json.loads(m.group(1))
check("단계 수 40 (1단계 품사만)", len(data) == 40, len(data))
check("총 문항 수 200 (1단계 품사 40단계 200문항)", sum(len(s["items"]) for s in data) == 200,
      sum(len(s["items"]) for s in data))
u1 = [s for s in data if s["unit"] == 1]
check("1단원(품사) 40단계 · 200문항", len(u1) == 40 and sum(len(s["items"]) for s in u1) == 200,
      (len(u1), sum(len(s["items"]) for s in u1)))
check("2·3·4단원 제외(모든 단계가 unit 1)", all(s["unit"] == 1 for s in data))
check("단원 구성 1:1~40 (배열 순서)", [s["unit"] for s in data] == [1] * 40)
check("단계 id 보존(1~10, 23~52) — 기존 저장 키 유지",
      [s["id"] for s in data] == list(range(1, 11)) + list(range(23, 53)))
all_ids = [it["id"] for s in data for it in s["items"]]
check("문항 ID 중복 없음", len(all_ids) == len(set(all_ids)) == 200, len(all_ids))
check("문항 id sNqM 유지(1~10·23~52 각 5문항)",
      all(("s%dq%d" % (sid, qi)) in set(all_ids)
          for sid in list(range(1, 11)) + list(range(23, 53)) for qi in range(1, 6)))

by_id = {it["id"]: it for s in data for it in s["items"]}

# ---------- 관형사 / 수관형사 출제 기준 통일 ----------
# 수관형사는 관형사의 세부 갈래(성상·지시·수관형사)를 묻는 35단계 문항에서만 선지·답·조건으로 쓰고,
# 그 밖의 일반 품사 문항은 품사명인 '관형사'를 쓴다(해설 exp 에서 부연하는 것은 허용).
SOO_ALLOWED = {"s35q1", "s35q2", "s35q3", "s35q4", "s35q5"}
soo_bad = []
for _id, it in by_id.items():
    if _id in SOO_ALLOWED:
        continue
    for k in ("q", "options", "chips", "cards", "pairs", "a", "cond", "base", "tag"):
        if k in it and "수관형사" in json.dumps(it[k], ensure_ascii=False):
            soo_bad.append(_id + ":" + k)
check("수관형사는 관형사 세 갈래 문항(35단계)의 선지·답에만 사용", not soo_bad, soo_bad)
check("35단계 관형사 세 갈래 문항은 수관형사 선지·답 유지",
      "수관형사" in by_id["s35q1"]["options"] and "수관형사" in by_id["s35q2"]["q"]
      and "수관형사" in by_id["s35q3"]["chips"]
      and any(p[1].startswith("수관형사") for p in by_id["s35q5"]["pairs"]))
check("일반 품사 문항 s2q1: '세'의 품사 선지가 관형사",
      by_id["s2q1"]["options"][by_id["s2q1"]["a"]] == "관형사"
      and "수관형사" not in by_id["s2q1"]["options"])
check("일반 품사 문항 s2q5: '두 사람'의 짝이 관형사이고 중복 라벨 없음",
      dict((p[0], p[1]) for p in by_id["s2q5"]["pairs"]).get("[[두]] 사람") == "관형사"
      and len(set(p[1] for p in by_id["s2q5"]["pairs"])) == len(by_id["s2q5"]["pairs"]))
check("일반 품사 문항 s30q3: '세'의 품사 답이 관형사",
      by_id["s30q3"]["a"][0] == "관형사" and "수관형사" not in by_id["s30q3"]["chips"])
check("일반 품사 문항 s30q5: 수 표현 품사 라벨이 관형사·수사",
      [p[1] for p in by_id["s30q5"]["pairs"]] == ["관형사 '한'", "수사 '하나'", "관형사 '넉'", "수사 '스물'"])
check("관형사 세 갈래 직전 2·9·25·29·46단계 일반 문항에 수관형사 선지 없음",
      all("수관형사" not in json.dumps(by_id[i].get(k), ensure_ascii=False)
          for i in ("s9q1", "s9q5", "s25q2", "s25q4", "s29q1", "s29q3", "s29q5", "s46q2", "s46q5", "s51q2")
          for k in ("q", "options", "chips", "pairs", "a", "cond", "base") if k in by_id[i]))

# ---------- 띄어쓰기 실제 문자열 점검 ----------
_ws_bad = []
for _id, it in by_id.items():
    for k in ("q", "sent", "options", "chips", "cards", "exp", "base", "cond"):
        v = it.get(k)
        vals = [v] if isinstance(v, str) else (v if isinstance(v, list) else [])
        for x in vals:
            if isinstance(x, str) and any(t in x for t in ("두사람", "새옷", "아주밝다", "한번 해")):
                _ws_bad.append(_id + ":" + k)
            if isinstance(x, str) and ("  " in x or x != x.strip()):
                _ws_bad.append(_id + ":" + k + ":ws")
    if it["type"] == "match":
        for p in it["pairs"]:
            for x in p:
                if any(t in x for t in ("두사람", "새옷", "아주밝다")):
                    _ws_bad.append(_id + ":pairs")
check("붙어 쓴 띄어쓰기 오류(두사람·새옷·아주밝다·한번 해) 없음", not _ws_bad, _ws_bad)
all_pairs_blob = json.dumps([p for it in by_id.values() if it["type"] == "match" for p in it["pairs"]], ensure_ascii=False)
check("match 라벨 [[두]] 사람·[[새]] 옷·[[아주]] 밝다 원문 공백 유지",
      "[[두]] 사람" in json.dumps(by_id["s2q5"]["pairs"], ensure_ascii=False)
      and "[[새]] 옷" in all_pairs_blob
      and "[[아주]] 밝다" in json.dumps(by_id["s2q5"]["pairs"], ensure_ascii=False))
check("'한번 해' 띄어쓰기 수정('한 번 해') 반영",
      "한 번 해" in by_id["s8q1"]["sent"][0] and "한번 해" not in by_id["s8q1"]["sent"][0])

# ---------- 체언+조사 결합 어절 단일 품사 오인 방지 검사 ----------
# 국어 교사 지적(2026-12-20): "'지민아'는 명사+조사라서 '지민아'는 감탄사이다.(X)로 물어야 한다."
# 밑줄([[ ]])·카드·선지·답안·OX 문장에서 체언(명사·대명사·수사)과 조사가 붙은 어절 전체를
# 조사 없는 단일 품사로 취급하지 않는다. (예: '꽃이'를 밑줄 치고 '주격 조사'라 하거나,
# '지민아'를 '명사'라고 단정하는 경우)
# 체언 어휘 목록은 order_design.json 의 카드 품사 주석과 match 라벨의 "명사 'X'" 표기에서 모은다.
PARTICLE_SUFFIXES = sorted([
    "으로부터", "에게서", "으로", "에서", "에게", "한테", "께서", "보다", "처럼", "만큼", "까지",
    "조차", "마저", "밖에", "하고", "이랑", "이나", "이며", "이고", "이니", "이면", "이었다",
    "이었습니다", "입니다", "이시다", "이습니까", "으로서", "으로써", "께", "도", "만", "와", "과",
    "로", "아", "야", "에", "의", "을", "를", "은", "는", "이", "가", "랑", "나", "이다", "다",
], key=len, reverse=True)
PARTICLE_WORDS = {
    "이", "가", "은", "는", "을", "를", "에", "의", "도", "만", "와", "과", "로", "아", "야",
    "으로", "에서", "에게", "께", "께서", "보다", "처럼", "만큼", "까지", "조차", "마저", "밖에",
    "하고", "이나", "이랑", "랑", "이다", "이시다", "입니다", "이었다", "다", "이고", "이니", "이면",
    "었습니다", "습니다", "에게도", "에서도", "까지도", "이지만", "인데", "니까", "니", "고", "은/는",
}
PARTICLE_FORM_RE = re.compile(r"^(이|였|이었)(고|니|면|다|습니다|었습니다|어요|지|지만|는데|니까|시다|십니다)$")
ORDER_DESIGN_PATH = os.path.join(HERE, "order_design.json")
order_design = json.load(open(ORDER_DESIGN_PATH, encoding="utf-8")) if os.path.isfile(ORDER_DESIGN_PATH) else {"items": {}}
NOMINAL_LEXICON = set()
for _d in order_design.get("items", {}).values():
    for _c, _a in zip(_d.get("cards", []), _d.get("ann", [])):
        _prim = _a.split("|")[0].split(">")[0].strip()
        if _prim in ("명사", "대명사", "수사"):
            NOMINAL_LEXICON.add(_c)
for _s in data:
    for _it in _s["items"]:
        for _l, _r in (_it.get("pairs") or []):
            for _mm in re.finditer(r"(?:명사|대명사|수사)\s*'([^']+)'", _r):
                NOMINAL_LEXICON.add(_mm.group(1))
        for _k in ("exp", "q"):
            _v = _it.get(_k, "")
            if isinstance(_v, str):
                for _mm in re.finditer(r"(?:명사|대명사|수사)\s*'([^']+)'", _v):
                    NOMINAL_LEXICON.add(_mm.group(1))

def noun_particle(word):
    """'꽃이' → ('꽃','이') 처럼 체언+조사 결합으로 보이면 (어간, 조사)를 돌려준다."""
    if word in PARTICLE_WORDS or PARTICLE_FORM_RE.match(word):
        return None
    for _suf in PARTICLE_SUFFIXES:
        if word.endswith(_suf) and len(word) > len(_suf):
            _stem = word[:-len(_suf)]
            if _stem in NOMINAL_LEXICON:
                return (_stem, _suf)
    return None

POS_NAME_TOKENS = ("명사", "대명사", "수사", "동사", "형용사", "관형사", "부사", "감탄사", "조사")
np_bad = []
for _s in data:
    for _it in _s["items"]:
        _id = _it["id"]
        if _it["type"] == "match":
            for _l, _r in _it["pairs"]:
                _mm = re.search(r"\[\[(.*?)\]\]", _l)
                if _mm:
                    _span = _mm.group(1)
                    if " " in _span:
                        # 두 단어 이상을 밑줄 쳤으면 라벨이 결합임을 밝혀야 한다(예: '2개 · 관형사+명사')
                        if not ("+" in _r or re.search(r"\d+개", _r)):
                            np_bad.append(_id + ":밑줄 여러 단어>" + _span + ">" + _r)
                    else:
                        _np = noun_particle(_span)
                        if _np and "+" not in _r:
                            np_bad.append(_id + ":밑줄 체언+조사>" + _span + ">" + _r)
                # 답안 라벨 자체가 체언+조사 어절이면(예: '지민이') 체언만 남긴다
                if " " not in _r and "·" not in _r and "+" not in _r and "조사" not in _r:
                    if noun_particle(_r):
                        np_bad.append(_id + ":라벨 체언+조사>" + _r)
        elif _it["type"] == "order":
            _d = order_design.get("items", {}).get(_id)
            if _d:
                for _c, _a in zip(_d.get("cards", []), _d.get("ann", [])):
                    _prim = _a.split("|")[0].split(">")[0].strip()
                    if _prim != "조사" and noun_particle(_c):
                        np_bad.append(_id + ":order 카드 체언+조사>" + _c + ">" + _a)
        elif _it["type"] == "ox":
            _q = _it["q"]
            for _mm in re.finditer(r"'([^']+)'\s*(?:은|는|이|가|와|과|도|만|의)\s", _q):
                _tok = _mm.group(1)
                if " " in _tok or not noun_particle(_tok):
                    continue
                if not any(_p in _q for _p in POS_NAME_TOKENS):
                    continue
                # 참(T)으로 단정하면서 체언+조사 결합을 밝히지 않으면 오인을 만든다.
                if _it["a"] is True and "조사" not in _q and "결합" not in _q:
                    np_bad.append(_id + ":OX 체언+조사 단정>" + _tok)
        elif _it["type"] == "mc":
            _sent = " ".join(_it.get("sent") or [])
            _spans = re.findall(r"\[\[(.*?)\]\]", _sent)
            _q = _it["q"]
            if len(_spans) == 1 and "밑줄" in _q and any(_k in _q for _k in ("품사", "갈래", "설명")):
                _span = _spans[0]
                if " " not in _span and noun_particle(_span):
                    _corr = _it["options"][_it["a"]]
                    if "+" not in _corr and "조사" not in _corr:
                        np_bad.append(_id + ":mc 밑줄 체언+조사>" + _span + ">" + _corr)
        elif _it["type"] == "blank":
            _q = _it["q"]
            if any(_k in _q for _k in ("품사", "갈래")):
                _sent = " ".join(_it.get("sent") or [])
                for _span in re.findall(r"\[\[(.*?)\]\]", _sent):
                    if " " in _span or not noun_particle(_span):
                        continue
                    _blob = json.dumps(_it["a"], ensure_ascii=False) + json.dumps(_it["chips"], ensure_ascii=False)
                    if "조사" not in _blob and "조사" not in _it.get("exp", ""):
                        np_bad.append(_id + ":blank 밑줄 체언+조사>" + _span)
check("체언+조사 결합 어절 전수 점검 — 단일 품사 취급·밑줄 어긋남 없음", not np_bad, np_bad[:12])
check("'지민아' OX 문항(s3q2)은 '지민아'는 감탄사이다.(X)로 수정 — '지민'+호격 조사 '아' 결합 설명",
      by_id["s3q2"]["q"] == "'지민아'는 감탄사이다." and by_id["s3q2"]["a"] is False
      and "호격 조사 '아'" in by_id["s3q2"]["exp"] and "결합" in by_id["s3q2"]["exp"])
check("39단계 '지민아' 문항 s39q2 해설도 명사 '지민'+호격 조사 '아' 결합을 밝힘",
      "명사 '지민'" in by_id["s39q2"]["exp"] and "호격 조사 '아'" in by_id["s39q2"]["exp"])
check("39단계 개념 카드 부름말 설명: '지민아'=명사 '지민'+호격 조사 '아'",
      "명사 '지민'에 호격 조사 '아'가 붙은 말" in json.dumps([s for s in data if s["id"] == 39][0]["concept"], ensure_ascii=False))

# ---------- 서술격 조사 '이다' 표기 통일 (2026-12-20 사용자 요청) ----------
# 단독 카드·예문·해설에서 서술격 조사를 '다'로 줄여 쓴 표기(기회다·명사다·동사다·조사다 등)를 '이다'로 통일.
# 단, 받침 호응 비교 문항 s43q4('이다/다')의 함정 카드 '다'와 해설의 비교 설명은 의도된 예외로 유지한다.
_ida_tokens = [
    "1개다", "9품사다", "가변어다", "갈래다", "감탄사다", "개다", "격조사다", "경우다", "관형사다",
    "관형어다", "기회다", "다의어다", "단서다", "단어다", "대명사다", "동사다", "동음이의어다", "명사다",
    "목적어다", "문장부사다", "보조사다", "부사다", "부사어다", "불변어다", "서수사다", "서술어다",
    "수관형사다", "수사다", "원리다", "전체다", "주어다", "지시관형사다", "지시대명사다", "층위다",
    "형용사다", "하나다", "조사다", "어미다",
]
_blob_all = json.dumps(data, ensure_ascii=False)
_ida_left = [t for t in _ida_tokens
             if re.search(r"(?<![가-힣A-Za-z0-9])" + re.escape(t) + r"(?![가-힣A-Za-z0-9])", _blob_all)]
check("서술격 조사 '이다' 표기 통일 — 체언 뒤 '다' 축약형(기회다·명사다·동사다 등) 잔존 없음",
      not _ida_left, _ida_left[:10])
check("문항 문자열에 '기회다'·'___다' 같은 서술격 조사 '다' 표기 없음(기회이다·___이다)",
      "기회다" not in _blob_all and "___다" not in _blob_all)
check("s4q4 서술격 조사 카드가 '이다' — 오늘·이·좋은·기회·이다, 정답 [0,1,2,3,4] 유지",
      by_id["s4q4"]["cards"] == ["오늘", "이", "좋은", "기회", "이다", "좋다", "은"]
      and by_id["s4q4"]["answer"] == [0, 1, 2, 3, 4]
      and "'오늘이 좋은 기회이다'" in by_id["s4q4"]["exp"]
      and "'이다'는 체언 '기회' 뒤에 붙은 서술격 조사이다" in by_id["s4q4"]["exp"])
check("s43q4 받침 호응 비교 문항(이다/다) 의도 유지 — 함정 카드 '다'와 비교 해설 보존",
      by_id["s43q4"]["cards"] == ["그녀", "는", "아직", "학생", "이다", "다", "가", "을"]
      and "'다'도 서술격 조사이지만 받침이 있는 '학생' 뒤에는 '이다'를 쓰므로 호응하지 않는다." in by_id["s43q4"]["exp"]
      and by_id["s43q4"]["base"] == "서술격 조사 '이다/다'의 받침 호응")
check("서술격 조사 단독 '다' 카드는 s43q4 함정 카드 하나만 존재",
      [(it["id"], c) for s in data for it in s["items"] if it["type"] == "order"
       for c in it["cards"] if c == "다"] == [("s43q4", "다")])

# ---------- 2·3·4단원 제외 백업 파일 ----------
# 백업 파일은 원본 미니앱의 work/에 있고, 웹 저장소 사본은 work/ 안에 함께 두거나 원본 경로를 찾는다
BACKUP_CANDIDATES = [
    os.path.join(HERE, "excluded_units_2_3_4.json"),
    os.path.join(HERE, "..", "..", "korean-grammar", "work", "excluded_units_2_3_4.json"),
]
EXCLUDED_PATH = next((q for q in BACKUP_CANDIDATES if os.path.isfile(q)), BACKUP_CANDIDATES[0])
check("2·3·4단원 백업 파일 존재", os.path.isfile(EXCLUDED_PATH), EXCLUDED_PATH)
ex = json.load(open(EXCLUDED_PATH, encoding="utf-8")) if os.path.isfile(EXCLUDED_PATH) else {}
ex_stages = ex.get("stages", [])
check("백업: 12단계 60문항 · 단원 2(11~14)·3(15~18)·4(19~22) 원본 그대로",
      ex.get("stageCount") == 12 and ex.get("itemCount") == 60 and len(ex_stages) == 12
      and [s["id"] for s in ex_stages] == list(range(11, 23))
      and [s["unit"] for s in ex_stages] == [2] * 4 + [3] * 4 + [4] * 4
      and sum(len(s["items"]) for s in ex_stages) == 60,
      (ex.get("stageCount"), ex.get("itemCount"), [s.get("id") for s in ex_stages]))
check("백업: 문항 ID sNqM·5문항씩 온전",
      all(len(s["items"]) == 5 for s in ex_stages)
      and all(it["id"] == "s%dq%d" % (s["id"], qi + 1) for s in ex_stages for qi, it in enumerate(s["items"])))
check("백업: 단원 이름 2·3·4",
      [u.get("name") for u in ex.get("units", [])] == ["단원 2 · 형태소", "단원 3 · 단어의 형성", "단원 4 · 용언의 활용"])
check("백업 문항이 현재 STAGES와 겹치지 않음", not (set(all_ids) & set(it["id"] for s in ex_stages for it in s["items"])))
# 기존 3·4단원 백업 파일도 그대로 보존
OLD34 = os.path.join(HERE, "excluded_units_3_4.json")
if not os.path.isfile(OLD34):
    OLD34 = os.path.join(HERE, "..", "..", "korean-grammar", "work", "excluded_units_3_4.json")
old34 = json.load(open(OLD34, encoding="utf-8")) if os.path.isfile(OLD34) else {}
check("기존 excluded_units_3_4.json 보존(8단계 40문항)",
      os.path.isfile(OLD34) and old34.get("stageCount") == 8 and old34.get("itemCount") == 40
      and [s["id"] for s in old34.get("stages", [])] == list(range(15, 23)))
check("문항 ID 규칙 sNqM", all(it["id"] == "s%dq%d" % (s["id"], qi + 1) for s in data for qi, it in enumerate(s["items"])))
bad = []
for s in data:
    for it in s["items"]:
        t = it["type"]
        if t == "mc" and not (isinstance(it["a"], int) and 0 <= it["a"] < len(it["options"])):
            bad.append(it["id"])
        elif t == "ox" and not isinstance(it["a"], bool):
            bad.append(it["id"])
        elif t == "blank" and not (all(w in it["chips"] for w in it["a"]) and len(it["a"]) > 0):
            bad.append(it["id"])
        elif t == "order" and not (len(set(it["answer"])) == len(it["answer"]) and all(0 <= i < len(it["cards"]) for i in it["answer"])):
            bad.append(it["id"])
        elif t == "match" and not (it["pairs"] and all(len(p) == 2 for p in it["pairs"])):
            bad.append(it["id"])
        if "exp" not in it or "q" not in it:
            bad.append(it["id"] + ":missing")
check("모든 문항 정답 형식 유효", not bad, bad)

schema_bad = []
for s in data:
    for it in s["items"]:
        t = it["type"]
        if t == "mc" and (len(it["options"]) != 4 or len(set(it["options"])) != 4):
            schema_bad.append(it["id"])
        if t == "blank" and sum(line.count("___") for line in (it.get("sent") or [])) != len(it["a"]):
            schema_bad.append(it["id"])
        if t == "match" and (len(it["pairs"]) < 3 or any(len(p) != 2 for p in it["pairs"])):
            schema_bad.append(it["id"])
        if t == "order" and not it.get("cond"):
            schema_bad.append(it["id"])
check("문항 스키마 세부(선지 4개·빈칸 수·짝 3개 이상·조건)", not schema_bad, schema_bad)

# ---------- 중복답안 방지 검사 ----------
# 품사 분류의 상위 범주와 바로 아래 갈래(예: 관형사→수관형사, 명사→보통 명사,
# 조사→보격 조사, 동사→보조 동사)가 한 문항의 선택지(mc options·blank chips·match 오른쪽 라벨)에
# 함께 나오면, 하위 갈래를 물으면서 상위 범주도 정답이 되는 중복답안이 생긴다.
# 형태 기준의 가변어·불변어는 기능 기준 갈래와 축이 달라(서술격 조사 '이다'가 가변어이면서 관계언)
# 이 목록에서는 제외한다.
POS_HIERARCHY = {
    "체언": ("명사", "대명사", "수사"),
    "수식언": ("관형사", "부사"),
    "관계언": ("조사",),
    "독립언": ("감탄사",),
    "용언": ("동사", "형용사"),
    "명사": ("보통 명사", "고유 명사", "의존 명사", "구체 명사", "추상 명사", "집합 명사", "단위성 의존 명사"),
    "대명사": ("인칭 대명사", "지시 대명사", "재귀 대명사", "1인칭 대명사", "2인칭 대명사", "3인칭 대명사"),
    "수사": ("양수사", "서수사", "고유어 양수사", "한자어 양수사"),
    "관형사": ("성상 관형사", "지시 관형사", "수관형사"),
    "부사": ("성분 부사", "문장 부사", "성분부사", "문장부사", "지시 부사"),
    "조사": ("격조사", "보조사", "접속 조사", "서술격 조사"),
    "격조사": ("주격 조사", "목적격 조사", "부사격 조사", "관형격 조사", "호격 조사", "보격 조사", "서술격 조사"),
    "동사": ("보조 동사", "본용언 동사"),
    "형용사": ("보조 형용사", "본용언 형용사"),
    "보조 용언": ("보조 동사", "보조 형용사"),
    "형태소": ("자립 형태소", "의존 형태소", "실질 형태소", "형식 형태소"),
    "어미": ("선어말 어미", "어말 어미"),
    "복합어": ("합성어", "파생어"),
}
POS_HIER_EDGES = {(sup, sub) for sup, subs in POS_HIERARCHY.items() for sub in subs}

def choice_labels(it):
    t = it["type"]
    if t == "mc":
        return it["options"]
    if t == "blank":
        return it["chips"]
    if t == "match":
        return [p[1] for p in it["pairs"]]
    return []

def norm_label(s):
    return s.replace("[[", "").replace("]]", "").strip()

dup_hits = []
for s in data:
    for it in s["items"]:
        labs = [norm_label(c) for c in choice_labels(it)]
        for a in labs:
            for b in labs:
                if a != b and (a, b) in POS_HIER_EDGES:
                    dup_hits.append(it["id"] + ":" + a + ">" + b)
check("상위-하위 품사 갈래가 같은 문항 선택지에 함께 나오지 않음(중복답안 방지)",
      not dup_hits, sorted(set(dup_hits))[:10])

# ---------- 답 노출(스포일러) 방지 검사 (2026-12-20 제보 '만큼' 계기) ----------
# 1) 모든 blank 문항의 발문은 '다음 빈 칸에 들어갈 말을 채우세요.'로 통일한다.
BLANK_Q = "다음 빈 칸에 들어갈 말을 채우세요."
blank_q_bad = [it["id"] for s in data for it in s["items"] if it["type"] == "blank" and it["q"] != BLANK_Q]
check("blank 발문 통일: 모든 빈칸 문항 발문이 '다음 빈 칸에 들어갈 말을 채우세요.'",
      not blank_q_bad, blank_q_bad[:10])


def _plain_text(x):
    return x.replace("[[", "").replace("]]", "")


# 2) blank 정답 토큰이 같은 문항의 발문·지문(빈칸 자리 제외)에 그대로 적혀 있지 않아야 한다.
#    정상 예외는 '가리키는 대상'을 묻는 지시 대상 문항뿐이다. 이 문항은 대명사가 앞말을
#    가리키는 대상을 찾는 독해 문항이므로 지문 속 앞말이 그대로 정답이 되는 것이 의도된 설계다.
#    (품사 비교 문항처럼 예문에 답이 되는 낱말이 아니라, 다른 말을 언급한 경우는 정답 토큰과
#     일치하지 않으므로 걸리지 않는다. 부분 일치까지 잡도록 공백을 뺀 문자열도 함께 본다.)
BLANK_REF_OK = {"s28q3"}
blank_spoil = []
for s in data:
    for it in s["items"]:
        if it["type"] != "blank":
            continue
        q = _plain_text(it["q"])
        sent = _plain_text(" ".join(it.get("sent") or [])).replace("___", "")
        q_ns, sent_ns = q.replace(" ", ""), sent.replace(" ", "")
        for c in it["chips"]:
            if c in q or c.replace(" ", "") in q_ns:
                blank_spoil.append(it["id"] + ":q>chip:" + c)
        for a in it["a"]:
            if a in q or a.replace(" ", "") in q_ns:
                blank_spoil.append(it["id"] + ":q>" + a)
            if a in sent or a.replace(" ", "") in sent_ns:
                if it["id"] in BLANK_REF_OK and "가리키" in sent:
                    continue
                blank_spoil.append(it["id"] + ":sent>" + a)
        if len(set(it["chips"])) != len(it["chips"]):
            blank_spoil.append(it["id"] + ":chips 중복")
check("blank 정답 토큰이 발문·지문에 그대로 노출되지 않음(지시 대상 s28q3만 정상 예외)",
      not blank_spoil, blank_spoil[:12])
blank_ref_ok_valid = all("가리키" in _plain_text(" ".join(by_id[i].get("sent") or [])) for i in BLANK_REF_OK)
check("blank 지시 대상 예외(s28q3)는 실제로 '가리키는' 대상을 묻는 문항",
      BLANK_REF_OK <= set(by_id) and blank_ref_ok_valid)

# 3) mc 정답 선지 문자열이 발문·지문에 그대로 적혀 있지 않아야 한다.
#    정상 예외: ㉠~㉣ 같은 기호 선지(발문이 기호를 열거하는 방식), '가리키는 대상'을 묻는 문항.
mc_spoil = []
for s in data:
    for it in s["items"]:
        if it["type"] != "mc":
            continue
        ans = _plain_text(it["options"][it["a"]])
        q = _plain_text(it["q"])
        sent = _plain_text(" ".join(it.get("sent") or []))
        if re.fullmatch(r"[㉠-㉿]", ans):
            continue
        if "가리키는 대상" in q:
            continue
        if ans in q:
            mc_spoil.append(it["id"] + ":q>" + ans)
        if ans in sent:
            mc_spoil.append(it["id"] + ":sent>" + ans)
check("mc 정답 선지가 발문·지문에 그대로 노출되지 않음(기호 선지·지시 대상만 정상 예외)",
      not mc_spoil, mc_spoil[:12])

# 4) ox 발문·지문에 정답을 직접 밝히는 표시가 없어야 한다.
ox_spoil = []
for s in data:
    for it in s["items"]:
        if it["type"] != "ox":
            continue
        blob = _plain_text(it["q"] + " " + " ".join(it.get("sent") or []))
        if re.search(r"\(O\)|\(X\)|정답|오답", blob):
            ox_spoil.append(it["id"])
check("ox 발문·지문에 정답 표시((O)/(X)·정답 등) 없음", not ox_spoil, ox_spoil[:10])

# 5) 2026-12-20 제보 문항 s4q3('만큼') — 온전한 문장 + 빈칸 2개([의존 명사], [조사])
_s4 = by_id["s4q3"]
check("s4q3 '만큼' — 온전한 문장 '노력한 만큼 성과를 얻었다'와 두 빈칸(의존 명사·조사)으로 수정",
      "노력한 만큼 성과를 얻었다" in " ".join(_s4["sent"])
      and _s4["a"] == ["의존 명사", "조사"]
      and sum(line.count("___") for line in _s4["sent"]) == 2
      and "만큼" not in _s4["chips"])
check("s4q3 보기: 조사와 보조사를 함께 두지 않아 중복답안 없음",
      "조사" in _s4["chips"] and "보조사" not in _s4["chips"]
      and "의존 명사" in _s4["chips"] and len(set(_s4["chips"])) == len(_s4["chips"]))

ctx_all = make_ctx()
bad_chk = []
for s in data:
    for it in s["items"]:
        t = it["type"]
        if t == "mc":
            good, wrong = it["a"], (it["a"] + 1) % 4
        elif t == "ox":
            good, wrong = it["a"], not it["a"]
        elif t == "blank":
            good = it["a"]
            wrong = [it["chips"][0] if it["chips"][0] != it["a"][0] else it["chips"][1]] + it["a"][1:]
        elif t == "order":
            good, wrong = it["answer"], list(reversed(it["answer"]))
        else:
            good = [[i, p[1]] for i, p in enumerate(it["pairs"])]
            wrong = [[i, it["pairs"][(i + 1) % len(it["pairs"])][1]] for i in range(len(it["pairs"]))]
        r_ok = ctx_all.eval("window.__KG.checkItem(" + json.dumps(it, ensure_ascii=False) + "," + json.dumps(good, ensure_ascii=False) + ")")
        r_no = ctx_all.eval("window.__KG.checkItem(" + json.dumps(it, ensure_ascii=False) + "," + json.dumps(wrong, ensure_ascii=False) + ")")
        if r_ok is not True or r_no is not False:
            bad_chk.append(it["id"])
check("전 200문항 checkItem 정답 인식·오답 거부", not bad_chk, bad_chk[:10])

# checkItem 동작 검사 (quickjs)
ctx_k = make_ctx()
def ci(it, resp):
    return ctx_k.eval("window.__KG.checkItem(" + json.dumps(it, ensure_ascii=False) + "," + json.dumps(resp, ensure_ascii=False) + ")")
check("checkItem mc", ci(items[0], items[0]["a"]) is True and ci(items[0], (items[0]["a"] + 1) % 4) is False)
check("checkItem ox", ci(items[1], items[1]["a"]) is True and ci(items[1], not items[1]["a"]) is False)
check("checkItem blank", ci(items[2], items[2]["a"]) is True and ci(items[2], list(reversed(items[2]["a"]))) is False)
check("checkItem order", ci(items[3], items[3]["answer"]) is True and ci(items[3], list(reversed(items[3]["answer"]))) is False)
match_resp = [[i, p[1]] for i, p in enumerate(items[4]["pairs"])]
match_bad = [[i, ("X" if p[1] != "X" else "Y")] for i, p in enumerate(items[4]["pairs"])]
check("checkItem match", ci(items[4], match_resp) is True and ci(items[4], match_bad) is False)

# __KG.rightLabels 무결성(짝 라벨 순열)
for s in data:
    for it in s["items"]:
        if it["type"] == "match":
            labels = json.loads(ctx_k.eval("JSON.stringify(window.__KG.rightLabels({id:" + json.dumps(it["id"]) + ",pairs:" + json.dumps(it["pairs"], ensure_ascii=False) + "}))"))
            if sorted(labels) != sorted([p[1] for p in it["pairs"]]):
                check("rightLabels " + it["id"], False, labels)
                break

# ============================================================
# 글로벌 하트 3개 · 10분 자동 충전 · 새 단계/복습 구분 · 결과 '다음 단계로 →'
# ============================================================
T0 = 1770000000000
MIN = 60 * 1000


def answer_q(ctx, it, correct=True):
    t = it["type"]
    if t == "mc":
        v = it["a"] if correct else (it["a"] + 1) % 4
        click(ctx, {"data-act": "answer", "data-v": v})
    elif t == "ox":
        v = it["a"] if correct else (not it["a"])
        click(ctx, {"data-act": "answer", "data-v": "o" if v else "x"})
    elif t == "blank":
        used = set()
        if correct:
            for want in it["a"]:
                idx = next(i for i, c in enumerate(it["chips"]) if c == want and i not in used)
                used.add(idx)
                click(ctx, {"data-act": "chip", "data-i": idx})
        else:
            pool = list(range(len(it["chips"])))
            first_idx = next(i for i in pool if it["chips"][i] != it["a"][0])
            seq = [first_idx] + [i for i in pool if i != first_idx][:len(it["a"]) - 1]
            for idx in seq:
                click(ctx, {"data-act": "chip", "data-i": idx})
        click(ctx, {"data-act": "blank-check"})
    elif t == "order":
        seq = it["answer"] if correct else list(reversed(it["answer"]))
        for ci in seq:
            click(ctx, {"data-act": "ocard", "data-i": ci})
        click(ctx, {"data-act": "order-check"})
    elif t == "match":
        if not correct:
            raise ValueError("match wrong not supported")
        order = json.loads(ctx.eval("JSON.stringify(window.__KG.rightOrder({id:" + json.dumps(it["id"]) + ",pairs:" + json.dumps(it["pairs"], ensure_ascii=False) + "}))"))
        used_ri = set()
        for li in range(len(it["pairs"])):
            j = next(j for j, ri in enumerate(order) if ri not in used_ri and it["pairs"][ri][1] == it["pairs"][li][1])
            used_ri.add(order[j])
            click(ctx, {"data-act": "mleft", "data-i": li})
            click(ctx, {"data-act": "mright", "data-i": j})
        ctx.eval("__flushTimers()")


stages_by_idx = data
stage_ids = [st["id"] for st in data]
# ---------- 하트 1: 0개일 때 새 단계 시작 차단 · 개념 카드 자유 · 복습 허용 ----------
seed_h1 = {"kg.mig.v2": "1", "kg.v1.allopen": "1", "kg.v1.hearts": "0", "kg.v1.heartTs": str(T0)}
ctx_h1 = make_ctx(seed_h1, now=T0)
h1_status = ctx_h1.eval("__html('status')")
check("지도 상태바에도 글로벌 하트 칩·남은 시간 10:00", 'chip hearts-chip' in h1_status
      and 'hearts-timer js-heart-remain' in h1_status and "10:00" in h1_status)
click(ctx_h1, {"data-act": "open-stage", "data-n": 2})
ov_h1 = ctx_h1.eval("__html('overlay')")
check("하트 0개 새 단계 시트: 하트 충전 대기 안내가 보이고 시작 버튼이 대기 상태",
      "하트가 모두 떨어졌어요!" in text_only(ov_h1) and "10:00" in text_only(ov_h1)
      and "하트 충전 후 시작" in text_only(ov_h1) and "후 가능" in text_only(ov_h1),
      text_only(ov_h1)[:200])
click(ctx_h1, {"data-act": "start", "data-n": 2})
sh_h1 = state(ctx_h1)["sheet"]
ov_h1b = text_only(ctx_h1.eval("__html('overlay')"))
check("하트 0개 새 단계 시작 차단 → 하트 충전 대기 시트 + 정확한 안내 문구",
      sh_h1 and sh_h1.get("type") == "nohearts" and state(ctx_h1)["view"] == "map"
      and "하트가 모두 떨어졌어요! 10:00 뒤에 1개가 채워져요. 기다리는 동안 이미 푼 단계를 복습해 보세요!" in ov_h1b,
      (sh_h1, ov_h1b[:200]))
click(ctx_h1, {"data-act": "close-sheet"})
click(ctx_h1, {"data-act": "concept", "data-n": 2})
con_h1 = ctx_h1.eval("__html('screen')")
check("하트 0개여도 개념 카드는 자유롭게 열람", state(ctx_h1)["view"] == "concept"
      and "30초 개념 카드" in con_h1 and "ccard" in con_h1)
check("개념 화면: 하트 0개면 시작 버튼 대기 표시(10:00 후 가능)",
      "하트 충전 후 시작" in text_only(con_h1) and "10:00" in text_only(con_h1))
click(ctx_h1, {"data-act": "start", "data-n": 2})
check("개념 화면에서 시작 눌러도 하트 0개면 차단", state(ctx_h1)["sheet"]["type"] == "nohearts"
      and state(ctx_h1)["view"] == "concept")

# ---------- 하트 2: 오프라인 25분 경과 → 2개 즉시 회복, 5분 유지, 타이머 이어짐 ----------
seed_h2 = {"kg.mig.v2": "1", "kg.v1.hearts": "0", "kg.v1.heartTs": str(T0)}
ctx_h2 = make_ctx(seed_h2, now=T0 + 25 * MIN)
ls_h2 = ls(ctx_h2)
check("앱을 25분 뒤에 열면 floor(25/10)=2개 즉시 회복(0→2)",
      ls_h2.get("kg.v1.hearts") == "2" and ls_h2.get("kg.v1.heartTs") == str(T0 + 20 * MIN),
      (ls_h2.get("kg.v1.hearts"), ls_h2.get("kg.v1.heartTs")))
h2_status = ctx_h2.eval("__html('status')")
check("남은 나머지 5분이 다음 충전 타이머로 이어짐(05:00 표시)", "05:00" in h2_status and "hearts-timer" in h2_status)
check("하트 회복 후 남은 시간 계산 5분", ctx_h2.eval("window.__KG.hearts.remainMs()") == 5 * MIN)
set_now(ctx_h2, T0 + 30 * MIN)
ctx_h2.eval("window.__KG.hearts.tick()")
ls_h2b = ls(ctx_h2)
check("5분 뒤 1초 타이머가 1개 더 회복(2→3), 기준 시각 초기화",
      ls_h2b.get("kg.v1.hearts") == "3" and ls_h2b.get("kg.v1.heartTs") == "0", ls_h2b)
check("하트 3개가 되면 상태바에 카운트다운을 표시하지 않음",
      "hearts-timer" not in ctx_h2.eval("__html('status')"))
check("1초(1000ms) 간격 타이머 등록", ctx_h2.eval("__intervals.length === 1 && __intervals[0].ms === 1000") is True)
# 최대 3개 제한: 1개에서 25분 경과 → 3개에서 멈추고 초기화
ctx_h2b = make_ctx({"kg.mig.v2": "1", "kg.v1.hearts": "1", "kg.v1.heartTs": str(T0)}, now=T0 + 25 * MIN)
ls_h2b2 = ls(ctx_h2b)
check("하트는 최대 3개까지만 회복", ls_h2b2.get("kg.v1.hearts") == "3" and ls_h2b2.get("kg.v1.heartTs") == "0", ls_h2b2)
# 3개 미만 회복 때 남는 시간 이어짐: 0개에서 25분 → 2개, 기준 +20분
ctx_h2c = make_ctx({"kg.mig.v2": "1", "kg.v1.hearts": "0", "kg.v1.heartTs": str(T0)}, now=T0 + 25 * MIN)
check("타이머 기준 = 마지막 충전 시각(T0+20분), 남은 5분", ls(ctx_h2c).get("kg.v1.heartTs") == str(T0 + 20 * MIN)
      and ctx_h2c.eval("window.__KG.hearts.fmt(window.__KG.hearts.remainMs())") == "05:00")
# 10분 대기 카운트다운 MM:SS 형식
check("fmtMMSS 10분=10:00 · 9분42초=09:42 · 5분=05:00 · 1초 미만=00:01",
      ctx_h2b.eval("window.__KG.hearts.fmt(600000)") == "10:00"
      and ctx_h2b.eval("window.__KG.hearts.fmt(582000)") == "09:42"
      and ctx_h2b.eval("window.__KG.hearts.fmt(300000)") == "05:00"
      and ctx_h2b.eval("window.__KG.hearts.fmt(400)") == "00:01")

# ---------- 하트 3: 이미 완료한 단계 복습은 0개에서도 허용 · 하트 비차감 ----------
seed_h3 = {"kg.mig.v2": "1", "kg.v1.stage.1.done": "1", "kg.v1.stage.1.best": "100",
           "kg.v1.hearts": "0", "kg.v1.heartTs": str(T0)}
ctx_h3 = make_ctx(seed_h3, now=T0)
click(ctx_h3, {"data-act": "open-stage", "data-n": 1})
ov_h3 = text_only(ctx_h3.eval("__html('overlay')"))
check("완료한 단계 시트: 하트 0개여도 '다시 풀기' 가능 + 복습 안내",
      "다시 풀기 · 5문항" in ov_h3 and "하트는 차감되지 않아요" in ov_h3 and "하트 충전 후 시작" not in ov_h3)
click(ctx_h3, {"data-act": "start", "data-n": 1})
st_h3 = state(ctx_h3)
check("완료한 단계 복습 시작: 하트 0개여도 시작되고 무료 복습 모드",
      st_h3["view"] == "quiz" and st_h3["run"]["free"] is True)
sts_h3 = ctx_h3.eval("__html('status')")
scr_h3 = ctx_h3.eval("__html('screen')")
check("복습 모드 상태바: '복습 · 차감 없음' 표시 + 타이머",
      "hearts-note" in sts_h3 and "복습 · 차감 없음" in sts_h3 and "10:00" in sts_h3)
check("복습 모드 문제 카드에 '복습 · 하트 차감 없음' 배지", "복습 · 하트 차감 없음" in scr_h3)
# 1번 문항 오답 → 하트 그대로 0
answer_q(ctx_h3, data[0]["items"][0], correct=False)
st_h3b = state(ctx_h3)
ov_h3b = ctx_h3.eval("__html('overlay')")
check("복습 모드에서는 틀려도 하트가 깎이지 않음(0 유지)",
      st_h3b["last"]["correct"] is False and ls(ctx_h3).get("kg.v1.hearts") == "0"
      and st_h3b["run"]["free"] is True)
check("복습 오답 피드백에 '♥ -1' 대신 '복습' 표시", ">복습<" in ov_h3b and "♥ -1" not in ov_h3b)
click(ctx_h3, {"data-act": "continue"})
check("복습은 하트 0개여도 다음 문항으로 계속 진행", state(ctx_h3)["run"]["i"] == 1 and state(ctx_h3)["view"] == "quiz")
for k in range(1, 5):
    answer_q(ctx_h3, data[0]["items"][k], correct=True)
    click(ctx_h3, {"data-act": "continue"})
st_h3c = state(ctx_h3)
res_h3 = ctx_h3.eval("__html('screen')")
check("복습 완주 후 결과 화면(중단 없음)", st_h3c["view"] == "result" and st_h3c["run"].get("reason") is None)
check("하트 0개·다음 단계 미완료: '다음 단계 (10:00 후 가능)' 대기 버튼",
      'data-act="next-stage"' in res_h3 and "다음 단계 (" in res_h3 and "10:00" in res_h3
      and "후 가능" in res_h3 and "다음 단계로 →" not in res_h3, text_only(res_h3)[-300:])
click(ctx_h3, {"data-act": "next-stage"})
check("대기 중 '다음 단계'를 누르면 하트 충전 대기 안내", state(ctx_h3)["sheet"]["type"] == "nohearts"
      and "하트가 모두 떨어졌어요! 10:00" in text_only(ctx_h3.eval("__html('overlay')")))
click(ctx_h3, {"data-act": "close-sheet"})
# 10분 뒤 1개 충전 → 결과 화면 버튼이 활성 '다음 단계로 →'로 바뀜
set_now(ctx_h3, T0 + 10 * MIN)
ctx_h3.eval("window.__KG.hearts.tick()")
res_h3b = ctx_h3.eval("__html('screen')")
check("1개 충전되면 결과 '다음 단계로 →' 활성화(대기 문구 사라짐)",
      ls(ctx_h3).get("kg.v1.hearts") == "1" and "data-act=\"next-stage\"" in res_h3b
      and "다음 단계로 →" in res_h3b and "후 가능" not in res_h3b and "class=\"btn primary\" data-act=\"next-stage\"" in res_h3b)
click(ctx_h3, {"data-act": "next-stage"})
st_h3d = state(ctx_h3)
con_h3d = ctx_h3.eval("__html('screen')")
check("결과 화면 '다음 단계로 →' → 지도 거치지 않고 바로 다음 단계 개념 화면",
      st_h3d["view"] == "concept" and st_h3d["sheet"] is None
      and "2단계" in con_h3d and "30초 개념 카드" in con_h3d, st_h3d["view"])
click(ctx_h3, {"data-act": "start", "data-n": 2})
st_h3e = state(ctx_h3)
check("다음 단계 개념에서 바로 퀴즈 시작(하트 1개 있는 새 단계)",
      st_h3e["view"] == "quiz" and st_h3e["run"]["stageId"] == 2 and st_h3e["run"]["free"] is False)

# ---------- 하트 4: 새 단계에서 오답 3회 → 하트 0 중단 → 복습/충전 안내 ----------
ctx_h4 = make_ctx({"kg.mig.v2": "1", "kg.v1.allopen": "1", "kg.v1.hearts": "3"}, now=T0)
click(ctx_h4, {"data-act": "open-stage", "data-n": 2})
click(ctx_h4, {"data-act": "start", "data-n": 2})
s2items = data[1]["items"]
check("새 단계 시작: 하트 3개 그대로 · 무료 복습 아님", ls(ctx_h4).get("kg.v1.hearts") == "3"
      and state(ctx_h4)["run"]["free"] is False)
answer_q(ctx_h4, s2items[0], correct=False)
check("새 단계 오답 1 → 하트 2 · 충전 타이머 시작",
      ls(ctx_h4).get("kg.v1.hearts") == "2" and ls(ctx_h4).get("kg.v1.heartTs") == str(T0))
click(ctx_h4, {"data-act": "continue"})
set_now(ctx_h4, T0 + 2 * MIN)
answer_q(ctx_h4, s2items[1], correct=False)
check("2분 뒤 오답 2 → 하트 1, 충전 기준 시각은 유지(타이머 리셋 없음)",
      ls(ctx_h4).get("kg.v1.hearts") == "1" and ls(ctx_h4).get("kg.v1.heartTs") == str(T0))
click(ctx_h4, {"data-act": "continue"})
set_now(ctx_h4, T0 + 4 * MIN)
answer_q(ctx_h4, s2items[2], correct=False)
sts_h4 = ctx_h4.eval("__html('status')")
ov_h4 = ctx_h4.eval("__html('overlay')")
check("새 단계 오답 3 → 하트 0", ls(ctx_h4).get("kg.v1.hearts") == "0"
      and state(ctx_h4)["last"]["correct"] is False)
check("하트 0이 된 문항 피드백: '♥ -1' + 버튼이 '결과 보기'(새 문제 못 풂)",
      "♥ -1" in ov_h4 and ">결과 보기<" in ov_h4 and "계속하기 →" not in ov_h4)
check("하트 0 상태바: 빈 하트 3개 + 남은 시간 06:00", "06:00" in sts_h4
      and sts_h4.count('class="off') == 3 and " lost" in sts_h4)
click(ctx_h4, {"data-act": "continue"})
st_h4b = state(ctx_h4)
res_h4 = text_only(ctx_h4.eval("__html('screen')"))
check("하트 소진 시 중단 → 결과 화면 '하트를 다 썼어요' · 하트 소진으로 중단",
      st_h4b["view"] == "result" and st_h4b["run"]["reason"] == "hearts"
      and "하트를 다 썼어요" in res_h4 and "하트 소진으로 중단" in res_h4 and "다음 단계로" not in res_h4)
check("하트 소진 결과 안내: 정확한 대기 문구 + 06:00 카운트다운",
      "하트가 모두 떨어졌어요! 06:00 뒤에 1개가 채워져요. 기다리는 동안 이미 푼 단계를 복습해 보세요!" in res_h4)
click(ctx_h4, {"data-act": "resume"})
check("하트 0일 때 '계속하기'도 하트 충전 대기 시트로 막힘", state(ctx_h4)["sheet"]["type"] == "nohearts")
click(ctx_h4, {"data-act": "close-sheet"})
set_now(ctx_h4, T0 + 10 * MIN)
ctx_h4.eval("window.__KG.hearts.tick()")
res_h4b = text_only(ctx_h4.eval("__html('screen')"))
check("10분 뒤 1개 충전 → 결과 화면에 '이어서 계속하기 · 2문항 남음'",
      ls(ctx_h4).get("kg.v1.hearts") == "1" and "이어서 계속하기 · 2문항 남음" in res_h4b)
click(ctx_h4, {"data-act": "resume"})
st_h4c = state(ctx_h4)
check("이어서 계속하기 → 중단한 다음 문항부터 재개(3번째 문항)",
      st_h4c["view"] == "quiz" and st_h4c["run"]["i"] == 3 and st_h4c["run"].get("reason") is None)

# ---------- 하트 5: 오답 복습 모드도 0개에서 허용·비차감 ----------
seed_h5 = {"kg.mig.v2": "1", "kg.v1.stage.1.done": "1", "kg.v1.item.s1q1.wrong": "1",
           "kg.v1.hearts": "0", "kg.v1.heartTs": str(T0)}
ctx_h5 = make_ctx(seed_h5, now=T0)
click(ctx_h5, {"data-act": "review"})
st_h5 = state(ctx_h5)
check("하트 0개여도 '오답 복습' 시작 가능 · 무료 모드",
      st_h5["view"] == "quiz" and st_h5["run"]["mode"] == "review" and st_h5["run"]["free"] is True)
check("오답 복습 상태바에 '복습 · 차감 없음' 표시",
      "복습 · 차감 없음" in ctx_h5.eval("__html('status')") and "data-unit" not in ctx_h5.eval("__html('status')").split("class=\"statusbar\"")[1].split(">")[0])

# ---------- 하트 6: 기록 지우기 → 하트 3개로 초기화 ----------
ctx_h6 = make_ctx({"kg.mig.v2": "1", "kg.v1.xp": "120", "kg.v1.stage.1.done": "1",
                   "kg.v1.hearts": "0", "kg.v1.heartTs": str(T0)}, now=T0 + 5 * MIN)
click(ctx_h6, {"data-act": "reset"})
ov_h6 = text_only(ctx_h6.eval("__html('overlay')"))
check("기록 지우기 시트에 하트 3개 초기화 안내", "하트는 3개로 돌아갑니다" in ov_h6)
click(ctx_h6, {"data-act": "reset-yes"})
ls_h6 = ls(ctx_h6)
check("기록 지우기 → 학습 기록 삭제 + 하트 3개·타이머 초기화",
      "kg.v1.xp" not in ls_h6 and "kg.v1.stage.1.done" not in ls_h6
      and ls_h6.get("kg.v1.hearts") == "3" and ls_h6.get("kg.v1.heartTs") == "0", ls_h6)
check("기록 지우기 후 상태바 하트 3개·카운트다운 없음",
      "hearts-timer" not in ctx_h6.eval("__html('status')") and ctx_h6.eval("window.__KG.hearts.state().hearts") == 3)

# ---------- 다음 단계로: 마지막 단계(40단계) 완주 시 '지도로 돌아가기'만 ----------
last_stage = data[-1]
seed_h7 = {"kg.mig.v2": "1", "kg.v1.allopen": "1", "kg.v1.stage.%d.done" % last_stage["id"]: "1"}
ctx_h7 = make_ctx(seed_h7, now=T0)
click(ctx_h7, {"data-act": "open-stage", "data-n": last_stage["id"]})
click(ctx_h7, {"data-act": "start", "data-n": last_stage["id"]})
for k in range(len(last_stage["items"])):
    answer_q(ctx_h7, last_stage["items"][k], correct=True)
    click(ctx_h7, {"data-act": "continue"})
res_h7 = ctx_h7.eval("__html('screen')")
check("마지막 단계 완주 결과: '다음 단계로' 없이 '지도로 돌아가기'(메인 버튼)",
      state(ctx_h7)["view"] == "result" and 'data-act="next-stage"' not in res_h7
      and "다음 단계로" not in res_h7
      and '<button class="btn primary" data-act="back-map">지도로 돌아가기</button>' in res_h7,
      text_only(res_h7)[-200:])

# ---------- 요약 ----------
failed = [r for r in RESULTS if not r[1]]
print("\n" + "=" * 60)
print(f"총 {len(RESULTS)}개 검사 · 통과 {len(RESULTS) - len(failed)} · 실패 {len(failed)}")
if failed:
    for name, _, detail in failed:
        print("FAIL:", name, detail)
    sys.exit(1)
print("ALL PASS")
