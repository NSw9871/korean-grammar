#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""고등 국어 문법 웹앱(PWA) — 웹 전용 기능 검증 스크립트

- 원본 미니앱 검사 244개는 work/verify.py가 담당하고,
  이 스크립트는 웹에서만 추가된 기능을 검사한다:
  방문자 수 카운터(abacus), 의견 남기기 창(Google Form), SEO(메타·JSON-LD·sitemap·robots),
  동기화 스크립트(korean-grammar-web-sync.py)의 재현성·원본 불변.
- 정적 검사 + esprima 문법 검사 + quickjs 가상 DOM 실행(네트워크 모의 포함).
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

import esprima
import quickjs

HERE = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.dirname(HERE)
HTML_PATH = os.path.join(WEB_DIR, "index.html")
SYNC_PATH = os.path.join(os.path.dirname(WEB_DIR), "korean-grammar-web-sync.py")
ORIG_PATH = os.path.join(os.path.dirname(WEB_DIR), "korean-grammar", "index.html")

SITE_URL = "https://nsw9871.github.io/korean-grammar/"
FORM_URL = ("https://docs.google.com/forms/d/e/"
            "1FAIpQLSeZaHY5DbaukFyjNwPc3AE969OYwCFloTEDoYC0PBiFpauSnA/viewform")
DESCRIPTION = "국어 문법 퀴즈로 배우자 1단계 품사 — 품사 40단계 200문항 무료 국어 문법 학습"
SEO_TITLE = "국어 문법 퀴즈로 배우자 — 1단계 품사 40단계 200문항"

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append((name, ok, detail))
    print(("PASS  " if ok else "FAIL  ") + name + (("  :: " + str(detail)) if (detail and not ok) else ""))
    return ok


html = open(HTML_PATH, encoding="utf-8").read()
style = re.search(r"<style>(.*?)</style>", html, re.S).group(1)
scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
main_script = scripts[0] if scripts else ""
web_script = next((s for s in scripts if "__KG_WEB" in s), "")

# ============================================================
# 1. SEO 정적 검사
# ============================================================
_title_txt = re.search(r"<title>([^<]*)</title>", html).group(1)
check("검색용 <title> 이 새 제목·1단계 품사·40단계 200문항",
      _title_txt == SEO_TITLE and "국어 문법 퀴즈로 배우자" in _title_txt and "1단계 품사" in _title_txt
      and "40단계 200문항" in _title_txt
      and all(t not in _title_txt for t in ("고등 국어 문법", "형태소", "44단계", "220문항", "단어의 형성")))
check("meta description 정확히 일치",
      f'<meta name="description" content="{DESCRIPTION}">' in html)
km = re.search(r'<meta name="keywords" content="([^"]*)">', html)
check("meta keywords 존재(품사·새 제목, 제외된 단원 없음)",
      km and all(w in km.group(1) for w in ("품사", "국어 문법 퀴즈로 배우자", "1단계 품사"))
      and all(w not in km.group(1) for w in ("형태소", "단어의 형성", "용언의 활용")))
check("Open Graph: og:type=website",
      '<meta property="og:type" content="website">' in html)
check("Open Graph: og:title", '<meta property="og:title" content="' in html and "국어 문법 퀴즈로 배우자" in re.search(r'<meta property="og:title" content="([^"]*)">', html).group(1)
      and "40단계 200문항" in re.search(r'<meta property="og:title" content="([^"]*)">', html).group(1))
check("Open Graph: og:description", f'<meta property="og:description" content="{DESCRIPTION}">' in html)
check("Open Graph: og:site_name = 새 제목",
      '<meta property="og:site_name" content="국어 문법 퀴즈로 배우자">' in html)
check("Open Graph: og:url = 게시 예정 URL",
      f'<meta property="og:url" content="{SITE_URL}">' in html)
check("Open Graph: og:image = icon-512.png 절대 주소",
      f'<meta property="og:image" content="{SITE_URL}icon-512.png">' in html)
check("twitter:card 존재", '<meta name="twitter:card" content="summary">' in html)
check("canonical 링크(상대 주소)", '<link rel="canonical" href="./">' in html)

m = re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
ld = None
try:
    ld = json.loads(m.group(1)) if m else None
except Exception as e:
    ld = None
check("JSON-LD LearningResource 파싱",
      isinstance(ld, dict) and ld.get("@type") == "LearningResource"
      and ld.get("@context") == "https://schema.org")
check("JSON-LD 제목·설명·한국어·무료·고등학생 audience",
      ld and "국어 문법 퀴즈로 배우자" in ld.get("name", "") and "40단계 200문항" in ld.get("description", "")
      and ld.get("inLanguage") == "ko" and ld.get("isAccessibleForFree") is True
      and (ld.get("offers") or {}).get("price") == "0"
      and (ld.get("audience") or {}).get("@type") == "EducationalAudience"
      and ld.get("url") == SITE_URL)
check("JSON-LD teaches/featureList가 1단계 품사 40단계 200문항에 맞음",
      ld and ld.get("teaches") == ["품사"]
      and any("40단계 200문항" in f for f in (ld.get("featureList") or []))
      and all("형태소" not in str(x) and "단어의 형성" not in str(x) and "용언의 활용" not in str(x)
              for x in (ld.get("teaches") or []) + (ld.get("featureList") or [])))
check("크롤러용 정적 h1·소개문 존재(새 제목·1단계 품사·40단계 200문항)",
      "<h1>국어 문법 퀴즈로 배우자 — 1단계 품사 40단계 200문항</h1>" in html
      and "국어 문법 퀴즈로 배우자 1단계 품사는 품사 40단계 200문항으로" in html
      and "고등 국어 문법의 품사 개념을 무료로 연습하는 학습 앱입니다" in html
      and "44단계" not in html and "220문항" not in html
      and "형태소 4단계" not in html)
check("웹 버전에도 단원별 색상 테마 포함(1단원 에메랄드, 2·3·4 팔레트는 재추가용 유지)",
      '[data-unit="1"]{--u-main:#2F6B4F' in style
      and ".screen[data-unit] .btn.primary" in style)
_manifest_txt = open(os.path.join(WEB_DIR, "manifest.json"), encoding="utf-8").read()
check("manifest 이름·설명이 새 제목과 1단계 품사 40단계 200문항에 맞음",
      "국어 문법 퀴즈로 배우자" in _manifest_txt
      and "1단계 품사" in _manifest_txt and "40단계 200문항" in _manifest_txt
      and all(t not in _manifest_txt for t in ("형태소", "단어의 형성", "용언의 활용")))
check("서비스 워커 캐시 이름 v3로 갱신", 'const CACHE = "korean-grammar-v3";' in open(os.path.join(WEB_DIR, "sw.js"), encoding="utf-8").read())
check("정적 h1·소개문은 시각적으로 숨김(.seo-intro)", ".seo-intro{" in style and "clip-path:inset(50%)" in style)

# robots / sitemap
robots_path = os.path.join(WEB_DIR, "robots.txt")
sitemap_path = os.path.join(WEB_DIR, "sitemap.xml")
check("robots.txt 존재", os.path.isfile(robots_path))
if os.path.isfile(robots_path):
    rb = open(robots_path, encoding="utf-8").read()
    check("robots.txt 크롤 허용 + Sitemap 절대 주소",
          "User-agent: *" in rb and "Allow: /" in rb
          and f"Sitemap: {SITE_URL}sitemap.xml" in rb)
check("sitemap.xml 존재", os.path.isfile(sitemap_path))
if os.path.isfile(sitemap_path):
    try:
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        root = ET.parse(sitemap_path).getroot()
        locs = [e.text for e in root.findall("sm:url/sm:loc", ns)]
    except Exception as e:  # noqa
        locs = []
    check("sitemap.xml 유효 + 게시 예정 URL 1개", locs == [SITE_URL], locs)

# ============================================================
# 2. 방문자 수 카운터 · 의견 창 (정적)
# ============================================================
check("방문자 표시 요소(id=wg-visits, 처음엔 숨김)",
      'id="wg-visits"' in html and 'id="wg-visits" class="wg-visits" hidden' in html)
check("의견 남기기 버튼 문구", "💬 의견 남기기" in html and 'id="wg-fb-open"' in html
      and 'aria-haspopup="dialog"' in html)
check("의견 창: dialog 역할 + aria-modal",
      'role="dialog" aria-modal="true"' in html and 'aria-labelledby="wg-fb-title"' in html)
check("의견 창: iframe 은 Google Form embedded 주소(지연 로드 data-src)",
      f'data-src="{FORM_URL}?embedded=true"' in html and 'id="wg-fb-frame"' in html
      and 'id="wg-fb-frame" title="국어 문법 퀴즈로 배우자 의견 설문지"' in html)
check("의견 창: 새 창 링크(target=_blank, noopener)",
      f'href="{FORM_URL}" target="_blank" rel="noopener noreferrer"' in html)
check("카운터 설정: abacus 서비스·namespace·key",
      "https://abacus.jasoncameron.dev" in web_script
      and "nsw9871-korean-grammar" in web_script
      and ('"visits"' in web_script or "'visits'" in web_script))
check("카운터는 hit로 올리고 실패 시 get으로 한 번 더 시도",
      '"hit/"' in web_script and '"get/"' in web_script)
check("접근성: 새 버튼·닫기·링크 44px 이상",
      re.search(r"\.wg-fb-btn\{[^}]*min-height:44px", style) is not None
      and re.search(r"\.wg-fb-sheet \.close\{[^}]*width:44px;height:44px", style) is not None
      and re.search(r"\.wg-fb-link\{[^}]*min-height:44px", style) is not None)
check("웹 추가 링크·스크립트에 외부 http 리소스 없음(원본과 같은 오프라인 원칙)",
      not re.search(r"<(script|link)[^>]+(src|href)\s*=\s*[\"']https?", html))
check("일반 웹에서 동작하지 않는 Pickle 전용 prompt: 링크는 숨김", ".asklink{display:none}" in style)
check("메인 앱 스크립트는 여전히 첫 번째 <script> (원본 검사 대상 유지)",
      "const STAGES" in main_script)
check("원본 미니앱 파일은 건드리지 않음(웹 전용 표시 없음)",
      os.path.isfile(ORIG_PATH)
      and all(t not in open(ORIG_PATH, encoding="utf-8").read()
              for t in ("webfoot", "wg-fb", "application/ld+json", "seo-intro")))

# ============================================================
# 3. JS 문법 검사
# ============================================================
try:
    esprima.parseScript(main_script)
    esprima.parseScript(web_script)
    check("esprima JS 문법 검사(메인 + 웹 전용)", True)
except Exception as e:  # noqa
    check("esprima JS 문법 검사(메인 + 웹 전용)", False, str(e))

# ============================================================
# 4. quickjs 가상 DOM 실행 — 네트워크 성공/실패·창 열기/닫기
# ============================================================
PRELUDE = r"""
var __ls = {};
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
var __docListeners = {};
function __mkClassList(){ return { _s:{}, add:function(c){ this._s[c]=1; }, remove:function(c){ delete this._s[c]; }, contains:function(c){ return !!this._s[c]; } }; }
function __mkEl(id, attrs, hidden){
  var el = {
    id: id, hidden: !!hidden, textContent: "", innerHTML: "", _attrs: attrs || {}, _listeners: {},
    classList: __mkClassList(),
    getAttribute: function(n){ return Object.prototype.hasOwnProperty.call(this._attrs, n) ? this._attrs[n] : null; },
    setAttribute: function(n, v){ this._attrs[n] = String(v); },
    addEventListener: function(t, fn){ (this._listeners[t] = this._listeners[t] || []).push(fn); },
    querySelector: function(sel){ return (sel === ".close") ? (this._close || null) : null; },
    focus: function(){ document.activeElement = this; },
    closest: function(sel){ return null; }
  };
  return el;
}
var __els = {};
var __docEl = { classList: __mkClassList() };
var document = {
  documentElement: __docEl,
  activeElement: null,
  addEventListener: function(type, fn){ (__docListeners[type] = __docListeners[type] || []).push(fn); },
  getElementById: function(id){ return __els[id] || null; },
  querySelector: function(){ return null; },
  querySelectorAll: function(){ return []; },
  createElement: function(tag){ return { tagName: tag, style: {}, classList: __mkClassList() }; },
  body: { appendChild: function(){} }
};
var window = { addEventListener: function(){}, scrollTo: function(){}, scrollY: 0 };
__els["status"] = __mkEl("status");
__els["screen"] = __mkEl("screen");
__els["overlay"] = __mkEl("overlay");
__els["webfoot"] = __mkEl("webfoot", {}, true);
__els["wg-visits"] = __mkEl("wg-visits", {}, true);
__els["wg-fb-open"] = __mkEl("wg-fb-open");
__els["wg-fb"] = __mkEl("wg-fb", {}, true);
__els["wg-fb"] ._close = __mkEl("wg-close");
__els["wg-fb-frame"] = __mkEl("wg-fb-frame", {"data-src": __EMBED_URL__});
__els["wg-fb-link"] = __mkEl("wg-fb-link", {"href": __FORM_URL__});

var __fetchLog = [];
var __fetchMode = "hit-ok";
function __Thenable(state, value){ this.state = state; this.value = value; }
__Thenable.prototype.then = function(onFul, onRej){
  var cb = (this.state === "fulfilled") ? onFul : onRej;
  if (typeof cb !== "function") return this;
  try {
    var r = cb(this.value);
    if (r && typeof r.then === "function") return r;
    return new __Thenable("fulfilled", r);
  } catch(e){ return new __Thenable("rejected", e); }
};
__Thenable.prototype.catch = function(onRej){ return this.then(null, onRej); };
function __resp(ok, status, body){ return new __Thenable("fulfilled", { ok: ok, status: status, json: function(){ return new __Thenable("fulfilled", body); } }); }
function fetch(url){
  __fetchLog.push(String(url));
  if(__fetchMode === "hit-ok"){ return __resp(true, 200, {value: 1234}); }
  if(__fetchMode === "hit-fail-get-ok"){
    if(String(url).indexOf("/hit/") >= 0) return __resp(false, 429, null);
    return __resp(true, 200, {value: 777});
  }
  return __resp(false, 503, null);
}
function __fireDoc(type, ev){ var hs = __docListeners[type] || []; for(var i=0;i<hs.length;i++) hs[i](ev || {}); }
function __state(){
  return JSON.parse(JSON.stringify({
    visits: window.__KG_WEB.visits(),
    modalOpen: window.__KG_WEB.modalOpen(),
    frameSrc: window.__KG_WEB.frameSrc(),
    footHidden: __els["webfoot"].hidden,
    noscroll: __docEl.classList.contains("wg-noscroll"),
    fetchLog: __fetchLog
  }));
}
"""


def make_ctx(mode):
    ctx = quickjs.Context()
    pre = (PRELUDE
           .replace("__EMBED_URL__", json.dumps(FORM_URL + "?embedded=true"))
           .replace("__FORM_URL__", json.dumps(FORM_URL)))
    ctx.eval(pre)
    ctx.eval(main_script)
    ctx.eval("__fetchMode = " + json.dumps(mode) + "; __fetchLog = [];")
    ctx.eval(web_script)
    return ctx


def wstate(ctx):
    return json.loads(ctx.eval("JSON.stringify(__state())"))


hit_url = "https://abacus.jasoncameron.dev/hit/nsw9871-korean-grammar/visits"
get_url = "https://abacus.jasoncameron.dev/get/nsw9871-korean-grammar/visits"

# 성공: hit 한 번, 숫자 표시
c1 = make_ctx("hit-ok")
s1 = wstate(c1)
check("카운터 성공: hit 1회 호출", s1["fetchLog"] == [hit_url], s1["fetchLog"])
check("카운터 성공: '지금까지 1,234명이 방문했어요' 표시",
      s1["visits"] == {"hidden": False, "text": "지금까지 1,234명이 방문했어요"}, s1["visits"])
check("지도 화면에서 footer 표시", s1["footHidden"] is False)
check("의견 창은 처음엔 닫혀 있고 iframe은 아직 로드 전",
      s1["modalOpen"] is False and s1["frameSrc"] == "")

# 창 열기/닫기
c1.eval("__els['wg-fb-open']._listeners['click'][0]()")
s = wstate(c1)
check("의견 남기기 클릭 → 창 열림·iframe 로드·배경 스크롤 잠금",
      s["modalOpen"] is True and s["frameSrc"] == FORM_URL + "?embedded=true" and s["noscroll"] is True, s)
check("창 열면 닫기 버튼에 초점", c1.eval("document.activeElement === __els['wg-fb'] ._close") is True)
c1.eval("__fireDoc('keydown', {key:'Escape'})")
s = wstate(c1)
check("Esc → 창 닫힘·스크롤 잠금 해제", s["modalOpen"] is False and s["noscroll"] is False, s)
c1.eval("__els['wg-fb-open']._listeners['click'][0]()")
c1.eval("__els['wg-fb']._listeners['click'][0]({target:{closest:function(sel){ return sel === '[data-wg-close]' ? {} : null; }}})")
check("바깥(scrim) 클릭 → 창 닫힘", wstate(c1)["modalOpen"] is False)

# 문제 풀이 중에는 footer 숨김 (뷰 상태가 quiz일 때)
c1.eval("window.__KG.setView('quiz'); window.__KG_WEB.syncFoot();")
check("퀴즈 화면에서는 footer 숨김", wstate(c1)["footHidden"] is True)
c1.eval("window.__KG.setView('map'); window.__KG_WEB.syncFoot();")
check("지도로 돌아오면 footer 다시 표시", wstate(c1)["footHidden"] is False)

# 실패 1: hit 실패 → get으로 읽기만
c2 = make_ctx("hit-fail-get-ok")
s2 = wstate(c2)
check("hit 실패 시 get 재시도(총 2회)", s2["fetchLog"] == [hit_url, get_url], s2["fetchLog"])
check("get 성공 값 표시(777명)", s2["visits"] == {"hidden": False, "text": "지금까지 777명이 방문했어요"}, s2["visits"])

# 실패 2: 모두 실패 → 조용히 숨김
c3 = make_ctx("all-fail")
s3 = wstate(c3)
check("카운터 실패 시 조용히 숨김(문구 없음, 예외 없음)",
      s3["visits"] == {"hidden": True, "text": ""}, s3["visits"])
check("실패해도 앱 화면은 정상 렌더",
      "국어 문법 퀴즈로 배우자" in c3.eval("__els['screen'].innerHTML"))

# ============================================================
# 5. 동기화 스크립트 재현성 (원본 → 웹 재생성)
# ============================================================
if os.path.isfile(SYNC_PATH) and os.path.isfile(ORIG_PATH):
    def digest():
        return hashlib.sha256(open(HTML_PATH, "rb").read()).hexdigest()
    before = digest()
    r1 = subprocess.run([sys.executable, SYNC_PATH], capture_output=True, text=True)
    mid = digest()
    r2 = subprocess.run([sys.executable, SYNC_PATH], capture_output=True, text=True)
    after = digest()
    check("sync 스크립트 재실행 성공", r1.returncode == 0 and r2.returncode == 0, (r1.stderr or r2.stderr)[:200])
    check("sync 결과가 현재 index.html과 동일(재현 가능)", before == mid == after, (before[:8], mid[:8], after[:8]))
    check("sync 재실행 후에도 검사 대상 기능 유지",
          "application/ld+json" in open(HTML_PATH, encoding="utf-8").read()
          and "webfoot" in open(HTML_PATH, encoding="utf-8").read())
else:
    check("sync 스크립트·원본 존재", False, "경로 없음")

# ============================================================
failed = [r for r in RESULTS if not r[1]]
print("\n" + "=" * 60)
print(f"총 {len(RESULTS)}개 검사 · 통과 {len(RESULTS) - len(failed)} · 실패 {len(failed)}")
if failed:
    for name, _, detail in failed:
        print("FAIL:", name, detail)
    sys.exit(1)
print("ALL PASS")
