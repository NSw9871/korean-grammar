#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""고등 국어 문법 미니앱 검증 스크립트
- HTML/CSS 정적 검사 (외부 리소스 금지, safe-area, 접근성 대비, 새 UI 클래스)
- JS 문법 검사 (esprima) + quickjs 가상 DOM 실행 검사
- 문항 데이터 22단계·110문항 무결성, kg.v1.* 저장 키 구조, migrateV2 보존 검사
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
            ".placed.wrong.shake", "@media (prefers-reduced-motion: reduce)"]:
    check("CSS 존재: " + sel, sel in style)

check("사운드 토글 터치 영역 44px",
      re.search(r"\.sndbtn\{[^}]*width:44px;height:44px", style) is not None)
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
check("하드코딩 흰 글자색 잔존 없음(버튼/배지/번호)",
      not re.search(r"(\.btn\.(primary|coral)|\.node-wrap\.done \.node|\.opt\.(right|wrong) \.n|\.placed \.no|\.condbox \.ck)\{[^}]*color:#fff", style))

# 저장 키 문서 문자열 검사
for key_literal in ['xp:"kg.v1.xp"', 'allOpen:"kg.v1.allopen"', 'mute:"kg.v1.mute"', 'sound:"kg.v1.sound"',
                    'return "kg.v1.stage."+n+".done"', 'return "kg.v1.stage."+n+".best"',
                    'return "kg.v1.stage."+n+".streak"', 'return "kg.v1.item."+id+".seen"',
                    'return "kg.v1.item."+id+".wrong"', 'const MIG_KEY = "kg.mig.v2"']:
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


def make_ctx(seed=None, fake_ac=False):
    ctx = quickjs.Context()
    ctx.eval(PRELUDE.replace("__SEED__", json.dumps(seed or {}, ensure_ascii=False)))
    if fake_ac:
        ctx.eval(FAKE_AC)
    ctx.eval(script)
    return ctx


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
check("지도 화면 렌더", "국어 문법 52단계" in map_html and "pathwrap" in map_html)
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
check("오답 판정", s["last"]["correct"] is False and s["run"]["hearts"] == 2)
check("오답 선택지 shake 클래스", "opt wrong shake" in scr)
check("하트 감소 연출( lost + hurt )", " lost" in sts and "chip hurt" in sts)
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
check("기존 2단원 첫 단계(id 11)는 새 40단계(뒤 id 52) 완료 전까지 잠김",
      state(ctx_g)["sheet"] and state(ctx_g)["sheet"]["type"] == "locked", state(ctx_g)["sheet"])
seed_g2 = dict(seed_g)
seed_g2["kg.v1.stage.23.done"] = "1"
ctx_g2 = make_ctx(seed_g2)
click(ctx_g2, {"data-act": "open-stage", "data-n": 24})
check("11단계(id 23) 완료 뒤 12단계(id 24) 열림", state(ctx_g2)["sheet"] and state(ctx_g2)["sheet"]["type"] == "stage")
map_g = ctx_g.eval("__html('screen')")
check("지도에 새 단계 표시 번호 11과 기존 2단원 시작 41", 'data-n="23"' in map_g and 'data-n="11"' in map_g and ">41<" in map_g)

# ---------- 데이터 무결성 (Python 쪽에서 원본 데이터 직접 검사) ----------
m = re.search(r"const STAGES = (\[.*?\n\]);\n", html, re.S)
data = json.loads(m.group(1))
check("단계 수 52", len(data) == 52, len(data))
check("총 문항 수 260 (1단원 200 + 2~4단원 60)", sum(len(s["items"]) for s in data) == 260)
u1 = [s for s in data if s["unit"] == 1]
check("1단원(품사) 40단계 · 200문항", len(u1) == 40 and sum(len(s["items"]) for s in u1) == 200,
      (len(u1), sum(len(s["items"]) for s in u1)))
check("단원 구성 1:1~40 / 2:41~44 / 3:45~48 / 4:49~52 (배열 순서)",
      [s["unit"] for s in data] == [1] * 40 + [2] * 4 + [3] * 4 + [4] * 4)
check("기존 단계 id 보존(1~10, 11~14, 15~18, 19~22) + 새 단계 id 23~52",
      [s["id"] for s in data] == list(range(1, 11)) + list(range(23, 53)) + list(range(11, 23)))
all_ids = [it["id"] for s in data for it in s["items"]]
check("문항 ID 중복 없음", len(all_ids) == len(set(all_ids)) == 260)
check("기존 문항 id s1q1~s22q5 그대로 존재",
      all(("s%dq%d" % (sid, qi)) in set(all_ids) for sid in range(1, 23) for qi in range(1, 6)))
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
check("전 260문항 checkItem 정답 인식·오답 거부", not bad_chk, bad_chk[:10])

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

# ---------- 요약 ----------
failed = [r for r in RESULTS if not r[1]]
print("\n" + "=" * 60)
print(f"총 {len(RESULTS)}개 검사 · 통과 {len(RESULTS) - len(failed)} · 실패 {len(failed)}")
if failed:
    for name, _, detail in failed:
        print("FAIL:", name, detail)
    sys.exit(1)
print("ALL PASS")
