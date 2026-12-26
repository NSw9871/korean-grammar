/* 4차 베타 상점 (2026-12-26 2차) — 다이아·잠금/보유·컬렉션·테마·아이템
   - 다이아는 문제를 풀어 모은 XP로만 생긴다(누적 100 XP마다 +10). 결제·광고는 없다.
   - 저장: kgchk_v4.v1.shop.v1 {v, dia, claimedXp, owned:[열쇠], items:{streak,heart}, s7}
           kgchk_v4.v1.theme.v1 ('light' | 'mint' | 'dark'), kgchk_v4.v1.streak.prev {n, last, broke}
   - 열쇠: look:student:1, outfit:2, extra:0, theme:dark. 번호 0(기본)과 두 캐릭터, 기본 라이트는 늘 보유.
   - 지금 입고 있는 모습은 언제나 보유로 친다(예전 저장값 승계).
   - 점검 모드에서 산 것은 점검용 칸에만 남고, 점검을 끄면 사라진다(check.js). ?test 화면에서는 아예 남기지 않는다. */
(function(){
'use strict';
var P = 'kgchk_v4.v1.', KEY = P + 'shop.v1', TKEY = P + 'theme.v1', SPREV = P + 'streak.prev', AKEY = P + 'avatar.v1';
/* 점검 모드(window.KGCHK)에서는 check.js가 저장 자리를 점검용 칸으로 돌려 주므로 그대로 저장한다. 그 밖의 점검 주소(?test 등)는 메모리에만 둔다 */
var CHK = !!window.KGCHK, CHECK = /[?&]test\b/.test(location.search) || (!CHK && /[?&](allopen|mgall)\b/.test(location.search)), mem = {};
function get(k){ if(Object.prototype.hasOwnProperty.call(mem, k)) return mem[k]; try{ return localStorage.getItem(k); }catch(e){ return null; } }
function put(k, v){ if(CHECK){ mem[k] = v; return; } try{ localStorage.setItem(k, v); }catch(e){ mem[k] = v; } }
function del(k){ if(CHECK){ mem[k] = null; return; } delete mem[k]; try{ localStorage.removeItem(k); }catch(e){} }
function int(v){ v = Math.floor(Number(v)); return isFinite(v) && v > 0 ? v : 0; }
function E(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function sfxS(n){ try{ if(window.KGSfx) KGSfx.play(n); }catch(e){} }
function say(m){ var d = document.createElement('div'); d.className = 'kgs-toast'; d.setAttribute('role', 'status'); d.textContent = m; var h = document.querySelector('dialog[open]') || document.body; h.appendChild(d); setTimeout(function(){ d.remove(); }, 2200); }
function calm(){ return document.documentElement.hasAttribute('data-calm'); }

/* ---------- 물건 ---------- */
var LOOKS = ['기본', '밤색 · 호박빛 눈', '차콜 · 잿빛 눈', '애쉬 · 올리브빛 눈'];
var OUTFITS = ['기본색', '네이비', '세이지', '따뜻한 베이지'];
var EXTRAS = ['둥근 안경', '사각 안경', '둥근 반투명 선글라스', '사각 반투명 선글라스', '둥근 검정 선글라스', '사각 검정 선글라스', '반짝이 안경', '별가루'];
var PRICE = { look: [0, 40, 60, 80], outfit: [0, 60, 80, 100], extra: [80, 80, 100, 100, 120, 120, 150, 150], theme: { light: 0, mint: 100, dark: 150 }, item: { streak: 150, heart: 120 } };
var THEMES = [
  { id: 'light', name: '기본 라이트', mode: 'light', c: ['#F5F6FB', '#FFFFFF', '#5B5AE6', '#1E2030', '#E5E8F1'] },
  { id: 'mint', name: '민트', mode: 'light', c: ['#EAF7F2', '#FFFFFF', '#0B7F70', '#1E2030', '#D3EBE3'] },
  { id: 'dark', name: '밤하늘 다크', mode: 'dark', c: ['#12141F', '#20232F', '#7B7AF5', '#ECEDF5', '#343848'] }
];
var ITEMS = [
  { id: 'streak', name: '연속 학습 복구권', ic: '🔥', help: '하루를 빼먹어 연속 학습이 끊겼을 때 한 번 써서 이어 붙여요.' },
  { id: 'heart', name: '하트 충전권', ic: '❤️', help: '하트를 3개 채워요. 가득 차 있으면 쓸 수 없어요.' }
];

/* ---------- 상태 ---------- */
function avatar(){ try{ return JSON.parse(get(AKEY) || 'null'); }catch(e){ return null; } }
function read(){
  var s = null; try{ s = JSON.parse(get(KEY) || 'null'); }catch(e){}
  if(!s || typeof s !== 'object') return null;
  return { v: 1, dia: int(s.dia), claimedXp: int(s.claimedXp), owned: Array.isArray(s.owned) ? s.owned.filter(function(k){ return typeof k === 'string'; }) : [], items: { streak: int(s.items && s.items.streak), heart: int(s.items && s.items.heart) }, s7: typeof s.s7 === 'string' ? s.s7 : '' };
}
function save(s){ s.dia = int(s.dia); put(KEY, JSON.stringify(s)); }
function worn(){
  var a = avatar(), out = []; if(!a) return out;
  if(a.look) out.push('look:' + a.gender + ':' + a.look);
  if(a.outfit) out.push('outfit:' + a.outfit);
  (a.extra || []).slice(0, 1).forEach(function(n){ out.push('extra:' + (a.version === 1 ? n - 1 : n)); });
  return out;
}
/* 상태를 읽으면서 처음 30다이아, XP 보상, 입고 있는 것 승계를 한 번에 맞춘다 */
function sync(){
  var s = read(), fresh = !s, got = 0, ch = fresh;
  if(fresh) s = { v: 1, dia: 30, claimedXp: 0, owned: [], items: { streak: 0, heart: 0 }, s7: '' };
  worn().forEach(function(k){ if(s.owned.indexOf(k) < 0){ s.owned.push(k); ch = true; } });
  var x = 0; try{ x = int(window.xp()); }catch(e){}
  var steps = Math.floor(x / 100) - Math.floor(s.claimedXp / 100);
  if(steps > 0){ got = steps * 10; s.dia += got; s.claimedXp = Math.floor(x / 100) * 100; ch = true; }
  try{
    var today = dayKey(Date.now()), sd = streakDays();
    if(sd > 0 && sd % 7 === 0 && store.get(P + 'streak.last', '') === today && s.s7 !== today){ s.s7 = today; s.dia += 20; got += 20; ch = true; }
  }catch(e){}
  if(ch) save(s);
  s.got = got; s.fresh = fresh; return s;
}
function isFree(k){ return /^(look:\w+:0|outfit:0|theme:light)$/.test(k); }
function owns(k, s){ return isFree(k) || (s || sync()).owned.indexOf(k) >= 0; }
function priceOf(k){ var p = k.split(':'); return p[0] === 'look' ? PRICE.look[+p[2]] : p[0] === 'theme' ? PRICE.theme[p[1]] : p[0] === 'item' ? PRICE.item[p[1]] : PRICE[p[0]][+p[1]]; }
/* 여러 개를 한 번에 산다. 모자라면 아무것도 바꾸지 않는다 */
function buy(keys){
  var s = sync(), need = keys.filter(function(k){ return k.indexOf('item:') === 0 || !owns(k, s); });
  var sum = need.reduce(function(a, k){ return a + priceOf(k); }, 0);
  if(!need.length) return true;
  if(!(sum >= 0) || sum > s.dia) return false;
  s.dia -= sum;
  need.forEach(function(k){ if(k.indexOf('item:') === 0) s.items[k.slice(5)]++; else s.owned.push(k); });
  save(s); sfxS('unlock'); return true;
}

/* ---------- 학습과 이어 붙이기: XP가 늘면 다이아, 연속이 끊기면 끊긴 기록 보관 ---------- */
function hook(){
  if(typeof window.addXP === 'function' && !window.addXP.__shop){
    var a0 = window.addXP;
    window.addXP = function(n){ sync(); var r = a0(n); var s = sync(); if(s.got && window.run) window.run.dia = (window.run.dia || 0) + s.got; return r; };
    window.addXP.__shop = 1;
  }
  if(typeof window.markPlayDay === 'function' && !window.markPlayDay.__shop){
    var m0 = window.markPlayDay;
    window.markPlayDay = function(){
      try{
        var now = Date.now(), last = store.get(P + 'streak.last', ''), n = num(P + 'streak.n');
        if(last && n >= 2 && last !== dayKey(now) && last !== dayKey(now - 864e5)) put(SPREV, JSON.stringify({ n: n, last: last, broke: dayKey(now) }));
      }catch(e){}
      return m0();
    };
    window.markPlayDay.__shop = 1;
  }
}
/* 복구할 수 있는 끊긴 기록: 아직 안 풀었으면 지금 저장값, 오늘 이미 풀었으면 보관해 둔 값 */
function broken(){
  try{
    var now = Date.now(), t = dayKey(now), y = dayKey(now - 864e5), last = store.get(P + 'streak.last', ''), n = num(P + 'streak.n');
    if(last && last !== t && last !== y) return n >= 2 ? { n: n, today: false } : null;
    if(last === t && n === 1){ var pv = JSON.parse(get(SPREV) || 'null'); if(pv && pv.broke === t && int(pv.n) >= 2) return { n: int(pv.n), today: true }; }
  }catch(e){}
  return null;
}
function useItem(id){
  var s = sync(); if(!s.items[id]) return '먼저 사야 쓸 수 있어요.';
  var now = Date.now();
  if(id === 'streak'){
    var b = broken(); if(!b) return '지금은 끊긴 연속 학습이 없어요.';
    store.set(P + 'streak.n', String(b.today ? b.n + 1 : b.n)); store.set(P + 'streak.last', dayKey(b.today ? now : now - 864e5)); del(SPREV);
  } else {
    var h = heartsSync(now); if(h.free || h.hearts >= HEART_MAX) return '하트가 이미 가득 차 있어요.';
    var n = Math.min(HEART_MAX, h.hearts + 3); store.set(K.hearts, n); if(n >= HEART_MAX) store.set(K.heartTs, 0);
  }
  s.items[id]--; save(s); sfxS('unlock'); return '';
}

/* ---------- 테마 ---------- */
function theme(){ var t = get(TKEY); return THEMES.some(function(x){ return x.id === t; }) ? t : 'light'; }
function paint(){ var t = theme(), r = document.documentElement; if(t === 'light') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', t); }
function setTheme(t){ if(!owns('theme:' + t)) return false; put(TKEY, t); paint(); return true; }

/* ---------- 상점 화면 ---------- */
var host = null, opener = null, U = { tab: 'char', who: 'student', mode: 'all', sel: null, only: false, ask: null, help: false };
var HANG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9V7.6a2.3 2.3 0 1 0-2.3-2.3M12 9 2.8 16.2A1 1 0 0 0 3.4 18h17.2a1 1 0 0 0 .6-1.8z"/></svg>';
var TI = {
  char: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9V7.6a2.3 2.3 0 1 0-2.3-2.3M12 9 2.8 16.2A1 1 0 0 0 3.4 18h17.2a1 1 0 0 0 .6-1.8z"/></svg>',
  theme: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.9 0-1.4-1-1.6-1-2.8 0-1 .8-1.8 1.9-1.8H17a4 4 0 0 0 4-4C21 6.300 17 3 12 3z"/><circle cx="7.500" cy="11" r="1"/><circle cx="11" cy="7.300" r="1"/><circle cx="15.600" cy="8.300" r="1"/></svg>',
  item: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 8.500A2.400 2.400 0 0 0 7 21h10a2.400 2.400 0 0 0 2-3.500L14 9V3M7.500 14h9"/></svg>'
};
function dia(n){ return '<span class="kgs-dia"><span aria-hidden="true">💎</span> ' + Number(n).toLocaleString('ko-KR') + '</span>'; }
function base(g){ var a = avatar(); return { version: 2, gender: g, look: a && a.gender === g ? a.look || 0 : 0, outfit: a ? a.outfit || 0 : 0, extra: a && a.version === 2 ? (a.extra || []).slice(0, 1) : [] }; }
function keysOf(g){ return [0, 1, 2, 3].map(function(i){ return 'look:' + g + ':' + i; }).concat([0, 1, 2, 3].map(function(i){ return 'outfit:' + i; }), EXTRAS.map(function(_, i){ return 'extra:' + i; })); }
function wearing(k, g){
  var a = avatar(); if(!a) return false; var p = k.split(':');
  if(a.gender !== g) return false;
  return p[0] === 'look' ? (a.look || 0) === +p[2] : p[0] === 'outfit' ? (a.outfit || 0) === +p[1] : (a.extra || [])[0] === +p[1];
}
function shown(k, g){ var p = k.split(':'), a = { version: 2, gender: g, look: 0, outfit: 0, extra: [] }; if(p[0] === 'look') a.look = +p[2]; else if(p[0] === 'outfit') a.outfit = +p[1]; else a.extra = [+p[1]]; return a; }
function nameOf(k){ var p = k.split(':'); return p[0] === 'look' ? LOOKS[+p[2]] : p[0] === 'outfit' ? OUTFITS[+p[1]] : p[0] === 'extra' ? EXTRAS[+p[1]] : p[0] === 'theme' ? THEMES.filter(function(t){ return t.id === p[1]; })[0].name : ITEMS.filter(function(t){ return t.id === p[1]; })[0].name; }
function charTab(s){
  var g = U.who, nm = g === 'hajun' ? '하준' : '서윤', ks = keysOf(g), have = ks.filter(function(k){ return owns(k, s); }).length;
  var h = '<div class="kgs-chips" role="group" aria-label="컬렉션">' + [['student', '서윤 컬렉션'], ['hajun', '하준 컬렉션']].map(function(x){ return '<button type="button" data-kgs="who" data-v="' + x[0] + '" aria-pressed="' + (g === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  h += '<div class="kgs-chead"><span class="kgs-cface">' + V2Avatar.thumbHTML(44, 'glad', base(g)) + '</span><b>' + nm + '</b><i aria-hidden="true"></i><span>' + have + ' / ' + ks.length + '</span></div>';
  h += onlyRow();
  [['외모', 'look'], ['옷', 'outfit'], ['안경 · 소품', 'extra']].forEach(function(sec){
    var cards = ks.filter(function(k){ return k.indexOf(sec[1]) === 0 && (!U.only || owns(k, s)); }).map(function(k){
      var ow = owns(k, s), on = wearing(k, g), sel = U.sel === k, mv = /^extra:[67]$/.test(k);
      return '<button type="button" class="kgs-card' + (ow ? ' own' : ' lock') + (sel ? ' sel' : '') + '" data-kgs="sel" data-v="' + k + '" aria-pressed="' + sel + '" aria-label="' + E(nameOf(k)) + (mv ? ', 움직임 있음' : '') + ', ' + (on ? '착용 중' : ow ? '보유중' : '다이아 ' + priceOf(k) + '개') + '">' +
        (on ? '<span class="kgs-chk" aria-hidden="true">✓</span>' : '') + (mv ? '<span class="kgs-dot" aria-hidden="true"></span>' : '') +
        '<span class="kgs-pic">' + V2Avatar.thumbHTML(0, 'glad', shown(k, g)) + '</span><span class="kgs-nm">' + E(nameOf(k)) + '</span><span class="kgs-st">' + (on ? '착용 중' : ow ? HANG + ' 보유중' : dia(priceOf(k))) + '</span></button>';
    }).join('');
    if(cards) h += '<p class="kgs-sec">' + sec[0] + '</p><div class="kgs-g3">' + cards + '</div>';
  });
  return h;
}
function onlyRow(){ return '<div class="kgs-only"><span>보유한 아이템만 보기</span><button type="button" role="switch" aria-checked="' + U.only + '" aria-label="보유한 아이템만 보기" class="kgav-tog' + (U.only ? ' on' : '') + '" data-kgs="only"><i></i></button></div>'; }
function mini(t){ var c = t.c; return '<span class="kgs-mini" style="background:' + c[0] + '" aria-hidden="true"><span style="background:' + c[4] + '"><i style="background:' + c[2] + '"></i></span><b style="background:' + c[1] + ';color:' + c[3] + '">다음 중 명사는?</b><em><i style="background:' + c[1] + ';box-shadow:inset 0 0 0 1.5px ' + c[2] + '"></i><i style="background:' + c[1] + ';box-shadow:inset 0 0 0 1.5px ' + c[4] + '"></i></em><u style="background:' + c[2] + '"></u></span>'; }
function themeTab(s){
  var cur = theme();
  return '<div class="kgs-chips" role="group" aria-label="테마 종류">' + [['all', '전체'], ['light', '라이트 모드'], ['dark', '다크 모드']].map(function(x){ return '<button type="button" data-kgs="mode" data-v="' + x[0] + '" aria-pressed="' + (U.mode === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + onlyRow() +
    '<div class="kgs-g2">' + THEMES.filter(function(t){ return (U.mode === 'all' || t.mode === U.mode) && (!U.only || owns('theme:' + t.id, s)); }).map(function(t){
      var k = 'theme:' + t.id, ow = owns(k, s), on = cur === t.id, sel = U.sel === k;
      return '<button type="button" class="kgs-card own' + (sel ? ' sel' : '') + '" data-kgs="sel" data-v="' + k + '" aria-pressed="' + sel + '" aria-label="' + t.name + ', ' + (on ? '지금 쓰는 테마' : ow ? '보유중' : '다이아 ' + priceOf(k) + '개') + '">' + (on ? '<span class="kgs-my" aria-hidden="true">MY</span>' : '') + mini(t) + '<span class="kgs-nm">' + t.name + '</span><span class="kgs-st">' + (on ? '쓰는 중' : t.id === 'light' ? '기본' : ow ? '보유중' : dia(priceOf(k))) + '</span></button>';
    }).join('') + '</div>';
}
function itemTab(s){
  return '<div class="kgs-g2" style="margin-top:12px">' + ITEMS.map(function(t){
    var k = 'item:' + t.id, sel = U.sel === k, n = s.items[t.id], why = t.id === 'streak' ? (broken() ? '' : '끊긴 기록이 없어요') : '';
    if(t.id === 'heart') try{ var hh = heartsSync(); if(hh.free || hh.hearts >= HEART_MAX) why = '하트가 가득 차 있어요'; }catch(e){}
    return '<div class="kgs-it"><button type="button" class="kgs-card own' + (sel ? ' sel' : '') + '" data-kgs="sel" data-v="' + k + '" aria-pressed="' + sel + '" aria-label="' + t.name + ', 다이아 ' + priceOf(k) + '개, 보유 ' + n + '개"><span class="kgs-ic" aria-hidden="true">' + t.ic + '</span><span class="kgs-nm">' + t.name + '</span><span class="kgs-st">' + dia(priceOf(k)) + '</span><span class="kgs-cnt">보유 개수 : ' + n + '</span></button>' +
      '<p class="kgs-ih">' + t.help + '</p><button type="button" class="kgs-use" data-kgs="use" data-v="' + t.id + '"' + (n && !why ? '' : ' disabled') + '>' + (n && why ? why : '사용하기') + '</button></div>';
  }).join('') + '</div>';
}
function cta(s){
  var k = U.sel; if(!k) return ['카드를 골라 주세요', '', true];
  var ow = k.indexOf('item:') !== 0 && owns(k, s);
  if(ow){
    if(k.indexOf('theme:') === 0) return theme() === k.slice(6) ? ['지금 쓰는 테마', '', true] : ['적용하기', 'wear', false];
    return wearing(k, U.who) ? ['현재 모습', '', true] : ['적용하기', 'wear', false];
  }
  var p = priceOf(k); return s.dia >= p ? ['💎 ' + p + '에 구매하기', 'ask', false] : ['다이아가 ' + (p - s.dia) + '개 부족해요', '', true];
}
function html(){
  var s = sync(), c = cta(s);
  return '<dialog class="kgs-dialog" aria-labelledby="kgs-title"><div class="kgs-top"><button type="button" class="kgav-back" data-kgs="close" aria-label="상점 닫기">‹</button><h2 id="kgs-title">상점</h2><button type="button" class="kgs-q" data-kgs="help" aria-expanded="' + U.help + '" aria-label="다이아 도움말">?</button><span class="kgs-bal" aria-label="다이아 ' + s.dia + '개">' + dia(s.dia) + '</span></div>' +
    (CHK || CHECK ? '<p class="kgs-help">' + (CHECK ? '점검 화면이에요. 여기서 산 것은 저장되지 않아요.' : '점검 모드예요. 산 것은 새로 고쳐도 남아 있고, 점검을 끄면 원래대로 돌아와요.') + '</p>' : '') + (U.help ? '<p class="kgs-help">다이아는 문제를 풀면 모여요. XP가 100 쌓일 때마다 10개, 7일 연속 학습하면 20개를 더 받아요. 아이템은 다이아로 사서 필요할 때 써요.</p>' : '') +
    '<div class="kgs-tabs" role="tablist" aria-label="상점 종류">' + [['char', '캐릭터'], ['theme', '테마'], ['item', '아이템']].map(function(t){ return '<button type="button" role="tab" data-kgs="tab" data-v="' + t[0] + '" aria-selected="' + (U.tab === t[0]) + '">' + TI[t[0]] + '<span>' + t[1] + '</span></button>'; }).join('') + '</div>' +
    '<div class="kgs-scroll" tabindex="-1">' + (U.tab === 'char' ? charTab(s) : U.tab === 'theme' ? themeTab(s) : itemTab(s)) + '</div>' +
    '<div class="kgs-foot"><button type="button" class="kgav-apply kgs-cta" data-kgs="' + (c[1] || 'none') + '"' + (c[2] ? ' disabled' : '') + '>' + c[0] + '</button></div>' +
    (U.ask ? askHTML([U.ask], 'kgs') : '') + '</dialog>';
}
function askHTML(keys, ns){
  var sum = keys.reduce(function(a, k){ return a + priceOf(k); }, 0);
  return '<div class="kgs-ask" role="alertdialog" aria-label="구매 확인"><div><p><b>' + keys.map(nameOf).map(E).join(', ') + '</b></p><p>다이아 ' + sum + '개로 살까요?</p><div><button type="button" data-' + ns + '="ask-no">취소</button><button type="button" class="pri" data-' + ns + '="ask-yes">사기</button></div></div></div>';
}
function draw(focus){
  if(!host || host.hidden) return;
  var d = host.querySelector('dialog'), sc = d && d.querySelector('.kgs-scroll'), top = sc ? sc.scrollTop : 0;
  if(d){ if(d.open) d.close(); }
  host.classList.toggle('again', !!d);
  host.innerHTML = html(); d = host.querySelector('dialog');
  if(d.showModal) d.showModal(); else d.setAttribute('open', '');
  d.addEventListener('cancel', function(ev){ ev.preventDefault(); if(U.ask){ U.ask = null; draw(); } else close(); });
  d.querySelector('.kgs-scroll').scrollTop = focus === 'top' ? 0 : top;
  var b = U.ask ? d.querySelector('[data-kgs="ask-yes"]') : focus && focus !== 'top' ? d.querySelector(focus) : null;
  if(b) b.focus({ preventScroll: true });
}
function open(tab){
  opener = document.activeElement; var a = avatar();
  U = { tab: tab || 'char', who: a && a.gender === 'hajun' ? 'hajun' : 'student', mode: 'all', sel: null, only: false, ask: null, help: false };
  if(!host){ host = document.createElement('div'); host.id = 'kgs-root'; document.body.appendChild(host); host.addEventListener('click', click); }
  host.hidden = false; host.classList.remove('again'); host.innerHTML = ''; draw('top');
}
function close(){
  var d = host && host.querySelector('dialog'); if(d && d.open) d.close(); if(host){ host.hidden = true; host.innerHTML = ''; }
  try{ if(window.V2Avatar && V2Avatar.isOpen && V2Avatar.isOpen()) V2Avatar.reload(); else if(window.render) render(); }catch(e){}
  if(opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null;
}
function click(ev){
  var b = ev.target.closest ? ev.target.closest('[data-kgs]') : null; if(!b || b.disabled) return; ev.preventDefault();
  var a = b.getAttribute('data-kgs'), v = b.getAttribute('data-v'), back = '[data-kgs="' + a + '"]' + (v ? '[data-v="' + v + '"]' : '');
  if(a === 'close') return close();
  if(a === 'tab'){ U.tab = v; U.sel = null; return draw('top'); }
  if(a === 'who'){ U.who = v; U.sel = null; }
  else if(a === 'mode'){ U.mode = v; U.sel = null; }
  else if(a === 'only'){ U.only = !U.only; }
  else if(a === 'help'){ U.help = !U.help; }
  else if(a === 'sel'){ U.sel = v; sfxS('tick'); }
  else if(a === 'ask'){ U.ask = U.sel; }
  else if(a === 'ask-no'){ U.ask = null; back = '.kgs-cta'; }
  else if(a === 'ask-yes'){
    var k = U.ask; U.ask = null; back = '.kgs-cta'; if(!k) return draw(back);
    var g = U.who, ks = keysOf(g), was = ks.every(function(x){ return owns(x); });
    var done = buy([k]); draw(back);
    say(done ? (!was && k.indexOf('theme') && k.indexOf('item') && ks.every(function(x){ return owns(x); }) ? '🎉 ' + (g === 'hajun' ? '하준' : '서윤') + ' 컬렉션을 다 모았어요!' : nameOf(k) + '을(를) 샀어요!'.replace('을(를)', josaEul(nameOf(k)))) : '다이아가 부족해요.');
    return;
  }
  else if(a === 'wear'){
    if(U.sel.indexOf('theme:') === 0){ setTheme(U.sel.slice(6)); }
    else { var w = base(U.who), p = U.sel.split(':'); if(p[0] === 'look') w.look = +p[2]; else if(p[0] === 'outfit') w.outfit = +p[1]; else w.extra = [+p[1]]; V2Avatar.wear(w); }
    sfxS('place'); draw(back); say('적용했어요.'); return;
  }
  else if(a === 'use'){ var er = useItem(v); draw(back); say(er || (v === 'streak' ? '연속 학습을 이어 붙였어요. ' + streakDays() + '일 연속!' : '하트를 채웠어요.')); return; }
  else return;
  draw(back);
}
function josaEul(w){ var c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '을' : '를'; }

paint(); hook(); try{ sync(); }catch(e){}
window.KGShop = { open: open, sync: sync, owns: owns, price: priceOf, buy: buy, name: nameOf, ask: askHTML, say: say, theme: theme, setTheme: setTheme, use: useItem, broken: broken, put: put, get: get, check: CHECK, hanger: HANG };
}());
