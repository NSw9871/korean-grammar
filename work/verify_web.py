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
import urllib.parse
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
RANK_API_URL = ("https://script.google.com/macros/s/"
                "AKfycbxBJ9--8iGxRm_krUa_k_tVaCus8TYi4lQ8g31UpENiqTfVNFTCkVn98wj0oPJYU9aIUg/exec")
RANK_SHEET_ID = "1RQ0a8bIaWpRpdLLZhO389jaHtwt3zRwwwKXJTELLo44"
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
# 2-1. 실시간 순위표 UI·스크립트 (정적)
# ============================================================
check("footer에 🏆 순위표 버튼 + 의견 남기기 버튼 나란히",
      'id="wg-rank-open"' in html and '>🏆 순위표</button>' in html
      and 'class="webfoot-actions"' in html and 'id="wg-fb-open"' in html
      and html.index('wg-rank-open') < html.index('wg-fb-open') and 'webfoot' in html)
check("순위표 버튼: dialog 연결·44px 터치 영역",
      'aria-haspopup="dialog" aria-controls="wg-rank"' in html
      and re.search(r"\.wg-rk-btn\{[^}]*min-height:44px", style) is not None)
check("순위표 창: dialog 역할 + aria-modal + 제목",
      'id="wg-rank"' in html and 'role="dialog" aria-modal="true" aria-labelledby="wg-rk-title"' in html
      and 'id="wg-rk-title">🏆 실시간 순위표</h3>' in html)
check("순위표 창: 닫기 44px",
      re.search(r"\.wg-rk-sheet \.close\{[^}]*width:44px;height:44px", style) is not None)
check("순위표 창 구성: 내 순위·TOP 목록·닉네임/PIN 입력·제출·오류",
      all(x in html for x in ('id="wg-rk-me"', 'id="wg-rk-list"', 'id="wg-rk-form"',
                              'id="wg-rk-nick"', 'id="wg-rk-pin"', 'id="wg-rk-err"',
                              'id="wg-rk-submit"', 'id="wg-rk-total"')))
check("입력 제약: 닉네임 maxlength=12, PIN 숫자 4자리(inputmode numeric·maxlength 4)",
      'id="wg-rk-nick" type="text" maxlength="12"' in html
      and 'id="wg-rk-pin" type="tel" inputmode="numeric" maxlength="4"' in html
      and '>순위표에 올리기</button>' in html)
check("입력칸·제출 버튼 44px 이상",
      re.search(r"\.wg-rk-input\{[^}]*min-height:44px", style) is not None
      and re.search(r"\.wg-rk-submit\{[^}]*min-height:46px", style) is not None)
check("로그인 없이 등록 안내 문구",
      '로그인 없이 바로 풀고' in html and '순위표에 오르고 싶을 때만' in html
      and '숫자 4자리 PIN' in html)
check("RANK_API: 배포된 Apps Script 웹 앱 주소 주입(자리표시자 없음)",
      RANK_API_URL in web_script and '__RANK_API__' not in html and 'var RANK_API = "' in web_script)
check("순위표 저장 키는 kg.rank.v1 (kg.v1.* 학습 기록 지우기와 분리)",
      'var RANK_KEY = "kg.rank.v1"' in web_script and 'kg.rank.v1' in web_script)
check("PIN은 기기에 저장하지 않고 해시(rankPinHash)만 전송",
      'function rankPinHash(' in web_script and 'Math.imul' in web_script
      and 'pinHash: pinHash' in web_script and 'rankSaveProfile({ nick: savedNick, pinHash: pinHash' in web_script)
check("보내는 요청: GET action=rank / POST text/plain(JSON 본문) + JSONP 대비",
      'action: "rank"' in web_script and '"Content-Type": "text/plain;charset=utf-8"' in web_script
      and 'function rankJsonp(' in web_script and 'callback=' in web_script)
check("문제 세트 완료(result) 시 자동 올리기 훅 + 순위표 열 때 갱신",
      'if(v === "result") rankOnViewChange();' in web_script
      and 'rankRefresh(true);' in web_script)
check("TOP 10 표시 상수(서버 TOP 20 중 상위 10명)",
      'var RANK_TOP_UI = 10;' in web_script and 'var RANK_DONE_MAX = 40;' in web_script)
check("닉네임 HTML 이스케이프(저장형 XSS 방지)", 'function rankEsc(' in web_script and 'rankEsc(r.nick)' in web_script)
check("README에 순위표 시트–Apps Script 구성 문서화",
      os.path.isfile(os.path.join(WEB_DIR, "README.md"))
      and RANK_SHEET_ID in open(os.path.join(WEB_DIR, "README.md"), encoding="utf-8").read()
      and "순위표" in open(os.path.join(WEB_DIR, "README.md"), encoding="utf-8").read())
check("Apps Script 코드 파일(work/rank-apps-script.gs) 존재·시트 ID 일치",
      os.path.isfile(os.path.join(HERE, "rank-apps-script.gs"))
      and RANK_SHEET_ID in open(os.path.join(HERE, "rank-apps-script.gs"), encoding="utf-8").read()
      and "function doGet(e)" in open(os.path.join(HERE, "rank-apps-script.gs"), encoding="utf-8").read()
      and "function doPost(e)" in open(os.path.join(HERE, "rank-apps-script.gs"), encoding="utf-8").read())

# ============================================================
# 2-2. 상단 바로가기 칩 — 🏆 순위표 · 💬 의견 (정적)
# ============================================================
_tpos = html.find('id="wgtop"')
check("상단 칩 묶음(#wgtop)이 상태바 바로 뒤·#screen 앞 (첫 화면 상단)",
      _tpos > 0 and html.index('<div id="status"></div>') < _tpos < html.index('<div id="screen"></div>')
      and html.count('id="wgtop"') == 1)
check("상단 버튼 두 개: 🏆 순위표(wg-rank-top) · 💬 의견(wg-fb-top), footer와 다른 id",
      'id="wg-rank-top"' in html and '>🏆 순위표</button>' in html
      and 'id="wg-fb-top"' in html and '>💬 의견</button>' in html
      and html.count('id="wg-rank-top"') == 1 and html.count('id="wg-fb-top"') == 1
      and _tpos < html.index('id="wg-rank-top"') < html.index('id="wg-fb-top"') < html.index('id="webfoot"'))
check("상단 버튼: dialog 연결(aria-haspopup·aria-controls)",
      'id="wg-rank-top" aria-haspopup="dialog" aria-controls="wg-rank"' in html
      and 'id="wg-fb-top" aria-haspopup="dialog" aria-controls="wg-fb"' in html)
check("상단 칩 CSS: 작은 알약형(36px)·한 줄 고정·홈이 아니면 숨김",
      re.search(r"\.wgtop\{[^}]*justify-content:flex-end", style) is not None
      and ".wgtop[hidden]{display:none}" in style
      and re.search(r"\.wgtop-btn\{[^}]*min-height:36px", style) is not None
      and re.search(r"\.wgtop-btn\{[^}]*white-space:nowrap", style) is not None)
check("상단 칩 스크립트: 같은 openFb/openRank에 연결 · 홈(map) 화면에서만 표시",
      'topFbBtn.addEventListener("click", openFb)' in web_script
      and 'topRankBtn.addEventListener("click", openRank)' in web_script
      and 'function syncTop(' in web_script and 'currentView() !== "map"' in web_script
      and 'syncFoot();\nsyncTop();' in web_script)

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
  createElement: function(tag){ return { tagName: tag, style: {}, classList: __mkClassList(), _attrs: {}, getAttribute: function(n){ return this._attrs[n] || null; }, setAttribute: function(n, v){ this._attrs[n] = String(v); }, parentNode: null } },
  body: { appendChild: function(el){ __scripts.push(el); if(el){ el.parentNode = { removeChild: function(){} }; } } }
};
var window = { addEventListener: function(){}, scrollTo: function(){}, scrollY: 0 };
__els["status"] = __mkEl("status");
__els["screen"] = __mkEl("screen");
__els["overlay"] = __mkEl("overlay");
__els["webfoot"] = __mkEl("webfoot", {}, true);
__els["wgtop"] = __mkEl("wgtop", {}, false);
__els["wg-rank-top"] = __mkEl("wg-rank-top");
__els["wg-fb-top"] = __mkEl("wg-fb-top");
__els["wg-visits"] = __mkEl("wg-visits", {}, true);
__els["wg-fb-open"] = __mkEl("wg-fb-open");
__els["wg-fb"] = __mkEl("wg-fb", {}, true);
__els["wg-fb"] ._close = __mkEl("wg-close");
__els["wg-fb-frame"] = __mkEl("wg-fb-frame", {"data-src": __EMBED_URL__});
__els["wg-fb-link"] = __mkEl("wg-fb-link", {"href": __FORM_URL__});
__els["wg-rank-open"] = __mkEl("wg-rank-open");
__els["wg-rank"] = __mkEl("wg-rank", {}, true);
__els["wg-rank"]._close = __mkEl("wg-rk-close");
__els["wg-rk-list"] = __mkEl("wg-rk-list");
__els["wg-rk-me"] = __mkEl("wg-rk-me");
__els["wg-rk-form"] = __mkEl("wg-rk-form", {}, true);
__els["wg-rk-nick"] = __mkEl("wg-rk-nick");
__els["wg-rk-pin"] = __mkEl("wg-rk-pin");
__els["wg-rk-err"] = __mkEl("wg-rk-err", {}, true);
__els["wg-rk-submit"] = __mkEl("wg-rk-submit");
__els["wg-rk-total"] = __mkEl("wg-rk-total");

var __fetchLog = [];
var __fetchMode = "hit-ok";
var __rankCalls = [];
var __rankHandler = null;
var __scripts = [];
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
function fetch(url, opts){
  __fetchLog.push(String(url));
  var __u = String(url);
  if(__u.indexOf("script.google.com/macros/s/") >= 0){
    opts = opts || {};
    __rankCalls.push({ url: __u, method: opts.method || "GET", body: opts.body || "", contentType: (opts.headers && opts.headers["Content-Type"]) || "" });
    if(typeof __rankHandler === "function"){
      var r = __rankHandler(__u, opts) || {};
      if(r.networkFail) return __resp(false, 503, null);
      return __resp(r.ok !== false, r.status || 200, r.body === undefined ? null : r.body);
    }
    return __resp(false, 500, null);
  }
  if(__fetchMode === "hit-ok"){ return __resp(true, 200, {value: 1234}); }
  if(__fetchMode === "hit-fail-get-ok"){
    if(__u.indexOf("/hit/") >= 0) return __resp(false, 429, null);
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
    topHidden: __els["wgtop"].hidden,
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
check("지도 화면에서 상단 바로가기 칩 표시", s1["topHidden"] is False)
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

# 상단 바로가기 칩: footer 버튼과 같은 창을 연다
c1.eval("__els['wg-fb-top']._listeners['click'][0]()")
s = wstate(c1)
check("상단 💬 의견 클릭 → 의견 창 열림·iframe 로드·스크롤 잠금",
      s["modalOpen"] is True and s["frameSrc"] == FORM_URL + "?embedded=true" and s["noscroll"] is True, s)
c1.eval("__fireDoc('keydown', {key:'Escape'})")
check("상단 의견 창 Esc → 닫힘", wstate(c1)["modalOpen"] is False and wstate(c1)["noscroll"] is False)
def _rank_open(ctx):
    return json.loads(ctx.eval("JSON.stringify(window.__KG_WEB.rankState())"))["open"]


c1.eval("__els['wg-rank-top']._listeners['click'][0]()")
check("상단 🏆 순위표 클릭 → 순위표 창 열림·스크롤 잠금",
      _rank_open(c1) is True and c1.eval("__docEl.classList.contains('wg-noscroll')") is True)
c1.eval("window.__KG_WEB.rankClose()")
check("상단 순위표 창 닫힘", _rank_open(c1) is False)

# 문제 풀이 중에는 footer 숨김 (뷰 상태가 quiz일 때)
c1.eval("window.__KG.setView('quiz'); window.__KG_WEB.syncFoot(); window.__KG_WEB.syncTop();")
check("퀴즈 화면에서는 footer 숨김", wstate(c1)["footHidden"] is True)
check("퀴즈 화면에서는 상단 칩도 숨김", wstate(c1)["topHidden"] is True)
c1.eval("window.__KG.setView('result'); window.__KG_WEB.syncFoot(); window.__KG_WEB.syncTop();")
check("결과 화면에서는 상단 칩 숨김·footer 표시", wstate(c1)["topHidden"] is True and wstate(c1)["footHidden"] is False)
c1.eval("window.__KG.setView('map'); window.__KG_WEB.syncFoot(); window.__KG_WEB.syncTop();")
check("지도로 돌아오면 footer 다시 표시", wstate(c1)["footHidden"] is False)
check("지도로 돌아오면 상단 칩 다시 표시", wstate(c1)["topHidden"] is False)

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
# 4-1. 실시간 순위표 실행 검사 (quickjs + 모의 Apps Script 응답)
# ============================================================
def rank_state(ctx):
    return json.loads(ctx.eval("JSON.stringify(window.__KG_WEB.rankState())"))


def rank_calls(ctx):
    return json.loads(ctx.eval("JSON.stringify(__rankCalls)"))


TOP_SAMPLE = [
    {"rank": 1, "nick": "문법왕", "xp": 1240, "doneCount": 12, "streak": 11, "updatedAt": "2026-12-20 14:00:00"},
    {"rank": 2, "nick": "테스트유저", "xp": 300, "doneCount": 4, "streak": 7, "updatedAt": "2026-12-20 13:50:00"},
    {"rank": 3, "nick": "<b>xss</b>", "xp": 50, "doneCount": 1, "streak": 2, "updatedAt": "2026-12-20 13:40:00"},
]
RANK_TOP_RESP = {"ok": True, "top": TOP_SAMPLE, "total": 3, "me": None}

# (1) 프로필 없이 순위표 열기 → GET 조회 · TOP 10 목록 · 등록 폼 표시
r1 = make_ctx("hit-ok")
r1.eval("__rankHandler = function(u, o){ if((o.method || 'GET') === 'GET') return {ok:true, body: " + json.dumps(RANK_TOP_RESP) + "}; return {ok:true, body:{ok:true,top:[],total:0,me:null}}; };")
r1.eval("__els['wg-rank-open']._listeners['click'][0]()")
rs = rank_state(r1)
check("순위표 버튼 클릭 → 창 열림·배경 스크롤 잠금·등록 폼 표시",
      rs["open"] is True and r1.eval("__docEl.classList.contains('wg-noscroll')") is True
      and rs["formHidden"] is False, rs)
check("순위표 열면 닫기 버튼에 초점", r1.eval("document.activeElement === __els['wg-rank']._close") is True)
check("순위표 열기: GET action=rank 1회 호출", len(rank_calls(r1)) == 1 and rank_calls(r1)[0]["method"] == "GET"
      and "action=rank" in rank_calls(r1)[0]["url"], rank_calls(r1))
check("TOP 목록: 닉네임·XP(천단위 구분)·완료 12/40·연속·메달 표시",
      all(t in rs["listHtml"] for t in ("문법왕", "1,240", "12/40", "🔥11", "🥇", "🥈", "🥉"))
      and 'class="wg-rk-row wg-rk-head"' in rs["listHtml"])
check("닉네임 HTML 이스케이프(&lt;b&gt;xss&lt;/b&gt;)",
      "&lt;b&gt;xss&lt;/b&gt;" in rs["listHtml"] and "<b>xss</b>" not in rs["listHtml"])
check("참여자 수 표시: '참여자 3명 · 상위 3명 표시'", rs["total"] == "참여자 3명 · 상위 3명 표시", rs["total"])
check("TOP 10명만 표시(서버가 20명을 줘도 10행)",
      len([m for m in rs["listHtml"].split('class="wg-rk-row') if "rk-pos" in m]) <= 11)
check("로그인 없이 등록 안내 문구 표시", "로그인 없이 바로 풀고" in rs["meHtml"])

# (2) 입력 검증: 짧은 닉네임 / 4자리가 아닌 PIN → 요청 보내지 않고 안내
r1.eval("__els['wg-rk-nick'].value = '가'; __els['wg-rk-pin'].value = '1234';")
r1.eval("__els['wg-rk-submit']._listeners['click'][0]()")
rs = rank_state(r1)
check("닉네임 1자 → '닉네임은 2~12자' 안내·요청 없음",
      "2~12자" in rs["err"] and rs["errHidden"] is False and len(rank_calls(r1)) == 1, rs["err"])
r1.eval("__els['wg-rk-nick'].value = '테스트유저'; __els['wg-rk-pin'].value = '12';")
r1.eval("__els['wg-rk-submit']._listeners['click'][0]()")
rs = rank_state(r1)
check("PIN 2자리 → '숫자 4자리' 안내·요청 없음",
      "4자리" in rs["err"] and len(rank_calls(r1)) == 1, rs["err"])
check("PIN 입력칸: 숫자만 남기고 4자리로 제한",
      r1.eval("__els['wg-rk-pin'].value = 'a12b345'; __els['wg-rk-pin']._listeners['input'][0](); __els['wg-rk-pin'].value") == "1234")

# (3) 등록 성공: PIN해시 전송 · kg.rank.v1 저장 · 내 순위 카드 · 목록 강조
r1.eval("localStorage.setItem('kg.v1.xp', '300');"
        "var st = window.__KG.STAGES;"
        "for(var i = 0; i < 4; i++) localStorage.setItem('kg.v1.stage.' + st[i].id + '.done', '1');"
        "localStorage.setItem('kg.v1.stage.' + st[0].id + '.streak', '7');")
reg_resp = {"ok": True, "top": [
    {"rank": 1, "nick": "문법왕", "xp": 1240, "doneCount": 12, "streak": 11},
    {"rank": 2, "nick": "테스트유저", "xp": 300, "doneCount": 4, "streak": 7},
], "total": 3, "me": {"rank": 2, "nick": "테스트유저", "xp": 300, "doneCount": 4, "streak": 7}}
r1.eval("__rankHandler = function(u, o){ if((o.method || 'GET') === 'POST') return {ok:true, body: " + json.dumps(reg_resp) + "}; return {ok:true, body: " + json.dumps(RANK_TOP_RESP) + "}; };")
r1.eval("__els['wg-rk-nick'].value = '테스트유저'; __els['wg-rk-pin'].value = '1234';")
r1.eval("__els['wg-rk-submit']._listeners['click'][0]()")
rs = rank_state(r1)
cs = rank_calls(r1)
post_body = json.loads(cs[-1]["body"]) if cs[-1]["method"] == "POST" else {}
pin_hash = r1.eval("window.__KG_WEB.rankPinHash('1234')")
check("등록: POST text/plain으로 nick·pinHash·xp·doneCount·streak 전송",
      cs[-1]["method"] == "POST" and cs[-1]["contentType"].startswith("text/plain")
      and post_body.get("nick") == "테스트유저" and post_body.get("xp") == 300
      and post_body.get("doneCount") == 4 and post_body.get("streak") == 7
      and post_body.get("pinHash") == pin_hash, post_body)
check("PIN해시: 16자리 16진수·PIN마다 다름·기기에 PIN 원문 저장 안 함",
      re.fullmatch(r"[0-9a-f]{16}", pin_hash or "") is not None
      and pin_hash != r1.eval("window.__KG_WEB.rankPinHash('1235')")
      and "1234" not in (rs["profile"] or {}).values())
check("등록 성공 → kg.rank.v1에 {nick, pinHash, last} 저장",
      rs["profile"] and rs["profile"]["nick"] == "테스트유저" and rs["profile"]["pinHash"] == pin_hash
      and rs["profile"]["last"] == "300:4:7", rs["profile"])
check("등록 성공 → 내 순위 카드(2위·테스트유저·300 XP·완료 4/40·🔥7)",
      all(t in rs["meHtml"] for t in ("2위", "테스트유저", "300 XP", "완료 4/40", "🔥 7", "지금 점수로 갱신")), rs["meHtml"][:200])
check("등록 성공 → 목록에서 내 행 강조(me)·폼 숨김·PIN칸 비움·오류 숨김",
      'wg-rk-row me' in rs["listHtml"] and '<em>나</em>' in rs["listHtml"]
      and rs["formHidden"] is True and r1.eval("__els['wg-rk-pin'].value") == ""
      and rs["errHidden"] is True and rs["busy"] is False)

# (4) 닉네임 중복/PIN 불일치 → 서버 메시지 그대로 안내
r2 = make_ctx("hit-ok")
r2.eval("__rankHandler = function(u, o){ if((o.method || 'GET') === 'POST') return {ok:true, body:{ok:false, error:'nick_taken', message:'이미 사용 중인 닉네임이거나 PIN이 달라요'}}; return {ok:true, body:{ok:true, top:[], total:0, me:null}}; };")
r2.eval("window.__KG_WEB.rankOpen(); __els['wg-rk-nick'].value = '테스트유저'; __els['wg-rk-pin'].value = '9999';")
r2.eval("__els['wg-rk-submit']._listeners['click'][0]()")
rs2 = rank_state(r2)
check("PIN 불일치 → '이미 사용 중인 닉네임이거나 PIN이 달라요' 표시·프로필 저장 안 함",
      rs2["err"] == "이미 사용 중인 닉네임이거나 PIN이 달라요" and rs2["errHidden"] is False
      and rs2["profile"] is None, rs2["err"])

# (5) 문제 세트 완료(result) 시 자동 갱신 · 같은 기록은 다시 올리지 않음
r3 = make_ctx("hit-ok")
r3.eval("__rankHandler = function(u, o){ if((o.method || 'GET') === 'POST') return {ok:true, body:{ok:true, top:[], total:1, me:{rank:1, nick:'문법왕', xp:450, doneCount:2, streak:5}}}; return {ok:true, body:{ok:true, top:[], total:1, me:null}}; };")
r3.eval("localStorage.setItem('kg.rank.v1', JSON.stringify({nick:'문법왕', pinHash:'aaaaaaaaaaaaaaaa', last:'300:1:5'}));"
        "localStorage.setItem('kg.v1.xp', '450');"
        "var st = window.__KG.STAGES;"
        "localStorage.setItem('kg.v1.stage.' + st[0].id + '.done', '1');"
        "localStorage.setItem('kg.v1.stage.' + st[1].id + '.done', '1');"
        "localStorage.setItem('kg.v1.stage.' + st[0].id + '.streak', '5');")
stats = json.loads(r3.eval("JSON.stringify(window.__KG_WEB.rankStats())"))
check("rankStats: kg.v1.xp·완료 단계 수·최고 연속 정답 집계", stats == {"xp": 450, "doneCount": 2, "streak": 5}, stats)
r3.eval("window.__KG.setView('quiz'); window.__KG_WEB.screenChanged();")
check("퀴즈 시작 시에는 순위표로 올리지 않음", len(rank_calls(r3)) == 0, rank_calls(r3))
r3.eval("window.__KG.setView('result'); window.__KG_WEB.screenChanged();")
cs3 = rank_calls(r3)
pb3 = json.loads(cs3[-1]["body"]) if cs3 and cs3[-1]["method"] == "POST" else {}
check("문제 세트 완료(result) → 자동 POST(450 XP·완료 2·연속 5)",
      len(cs3) == 1 and cs3[0]["method"] == "POST" and pb3.get("xp") == 450
      and pb3.get("doneCount") == 2 and pb3.get("streak") == 5 and pb3.get("nick") == "문법왕", pb3)
rs3 = rank_state(r3)
check("자동 갱신 후 프로필 last=450:2:5 (같은 기록은 다시 안 올림)",
      rs3["profile"]["last"] == "450:2:5", rs3["profile"])
r3.eval("window.__KG.setView('map'); window.__KG_WEB.screenChanged(); window.__KG.setView('result'); window.__KG_WEB.screenChanged();")
check("같은 점수로 다시 result가 되어도 POST 반복 안 함", len(rank_calls(r3)) == 1, rank_calls(r3))

# (6) 순위표 열 때: 등록된 기기면 최신으로 갱신 후 순위 · 내 순위 표시 · 연결 해제
me_resp = {"ok": True, "top": [
    {"rank": 1, "nick": "문법왕", "xp": 450, "doneCount": 2, "streak": 5},
], "total": 1, "me": {"rank": 1, "nick": "문법왕", "xp": 450, "doneCount": 2, "streak": 5}}
r3.eval("localStorage.setItem('kg.rank.v1', JSON.stringify({nick:'문법왕', pinHash:'aaaaaaaaaaaaaaaa', last:'1:0:0'}));"
        "__rankHandler = function(u, o){ if((o.method || 'GET') === 'POST') return {ok:true, body: " + json.dumps(me_resp) + "}; return {ok:true, body: " + json.dumps(me_resp) + "}; };")
r3.eval("__els['wg-rank-open']._listeners['click'][0]()")
rs3 = rank_state(r3)
cs3 = rank_calls(r3)
check("순위표 열기: 점수가 바뀌었으면 먼저 POST 갱신 → 이어서 GET 조회",
      len(cs3) == 3 and cs3[1]["method"] == "POST" and cs3[2]["method"] == "GET"
      and "action=rank&nick=" in cs3[2]["url"], [(c["method"], c["url"][-60:]) for c in cs3])
check("순위표 열기: 내 순위 카드·내 행 강조 표시",
      rs3["open"] is True and "1위" in rs3["meHtml"] and "문법왕" in rs3["meHtml"]
      and 'wg-rk-row me' in rs3["listHtml"] and rs3["formHidden"] is True)
r3.eval("window.__KG_WEB.rankAction('unlink')")
rs3 = rank_state(r3)
check("'다른 닉네임으로 바꾸기' → 기기 연결 해제·등록 폼 다시 표시",
      rs3["profile"] is None and rs3["formHidden"] is False)
r3.eval("__els['wg-rank']._listeners['click'][0]({target:{closest:function(sel){ return sel === '[data-wg-rk-close]' ? {} : null; }}})")
rs3 = rank_state(r3)
check("바깥(scrim)/닫기 클릭 → 순위표 창 닫힘·스크롤 잠금 해제",
      rs3["open"] is False and r3.eval("__docEl.classList.contains('wg-noscroll')") is False)

# (7) fetch 실패(네트워크·CORS) 시 JSONP(<script>)로 재시도
r4 = make_ctx("hit-ok")
r4.eval("__rankHandler = function(){ return {networkFail:true}; };"
        "localStorage.setItem('kg.rank.v1', JSON.stringify({nick:'문법왕', pinHash:'bbbbbbbbbbbbbbbb', last:''}));"
        "localStorage.setItem('kg.v1.xp', '120');")
r4.eval("window.__KG_WEB.rankPush(false, function(){});")
src4 = r4.eval("__scripts.length ? __scripts[0].src : ''")
check("POST 실패 시 JSONP 재시도: action=submit·callback·점수 파라미터",
      "action=submit" in src4 and "callback=__kgRankCb" in src4 and "nick=" in src4
      and "pinHash=bbbbbbbbbbbbbbbb" in src4 and "xp=120" in src4, src4[:160])
if src4 and "callback=" in src4:
    cb_name = urllib.parse.parse_qs(urllib.parse.urlparse(src4).query)["callback"][0]
    r4.eval("window[" + json.dumps(cb_name) + "]({ok:true, top:[], total:1, me:{rank:1, nick:'문법왕', xp:120, doneCount:0, streak:0}})")
    rs4 = rank_state(r4)
    check("JSONP 응답으로도 프로필 last 갱신(120:0:0)", rs4["profile"]["last"] == "120:0:0", rs4["profile"])
else:
    check("JSONP 응답으로도 프로필 last 갱신(120:0:0)", False, "script 없음")
r4.eval("__scripts.length = 0; window.__KG_WEB.rankRefresh(false);")
src4b = r4.eval("__scripts.length ? __scripts[0].src : ''")
check("GET 실패 시 JSONP로 순위 조회 재시도",
      "action=rank" in src4b and "callback=__kgRankCb" in src4b and "nick=" in src4b, src4b[:160])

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
