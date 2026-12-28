/* 주간 리그 시스템 v2 (공통 모듈, window.KGLeagueConfig 주입형)
 * - 10단계 방패형 엠블럼 가로 스와이프 캐러셀 (인라인 SVG)
 * - 월요일 00:00 KST 마감 실시간 카운트다운
 * - 1~3위 금·은·동 트로피(숫자 각인 SVG), 4위+ 굵은 숫자, PT + 활동 표시
 * - PROMO_TOP=10 / DEMOTE_FROM=26 비율 상수, 브론즈 강등존 없음, 마스터 승급존 없음
 * - Firestore 미게시/오프라인 안전 폴백 및 esc() XSS 방지
 */
(function(global){
  'use strict';

  var CFG = global.KGLeagueConfig || {};
  var NS = String(CFG.ns || '_default');
  var STORAGE_KEY = String(CFG.storageKey || 'league.v1');
  var RANK_KEY = String(CFG.rankKey || 'rank.v1');

  /* 승급·강등 기준 상수 (30인 기준 예시, 소규모 인원 시 비율 자동 조정) */
  var PROMO_TOP = 10;
  var DEMOTE_FROM = 26;
  var BASE_BOARD_SIZE = 30;
  var PROMO_RATIO = 1 / 3;       /* 상위 약 33% (30명 -> 10명) */
  var DEMOTE_RATIO = 1 / 6;      /* 하위 약 17% (30명 -> 5명, 26~30위) */

  var TIERS = [
    { id: 'bronze',     name: '브론즈',     c1: '#D5935A', c2: '#8E5327', gem: '#F4BE8C', wings: 0, stars: 0, laurel: 0, sword: 0 },
    { id: 'silver',     name: '실버',       c1: '#D7DCE6', c2: '#8A93A8', gem: '#F5F7FC', wings: 0, stars: 0, laurel: 0, sword: 0 },
    { id: 'gold',       name: '골드',       c1: '#FFD45A', c2: '#C28208', gem: '#FFF0A8', wings: 0, stars: 1, laurel: 0, sword: 0 },
    { id: 'sapphire',   name: '사파이어',   c1: '#59A8FF', c2: '#1D56B8', gem: '#B7DCFF', wings: 0, stars: 1, laurel: 0, sword: 0 },
    { id: 'ruby',       name: '루비',       c1: '#FF6B7B', c2: '#AD1C32', gem: '#FFC2C9', wings: 0, stars: 1, laurel: 0, sword: 0 },
    { id: 'emerald',    name: '에메랄드',   c1: '#42D49A', c2: '#107D54', gem: '#BDF5DC', wings: 0, stars: 1, laurel: 0, sword: 0 },
    { id: 'rosestar',   name: '로즈스타',   c1: '#FF86B9', c2: '#B83372', gem: '#FFE0EC', wings: 1, stars: 2, laurel: 0, sword: 0 },
    { id: 'platinum',   name: '플래티넘',   c1: '#C7D3E3', c2: '#5B6C87', gem: '#F4F8FF', wings: 1, stars: 2, laurel: 0, sword: 0 },
    { id: 'aquamarine', name: '아쿠아마린', c1: '#3CE0DC', c2: '#0B7E84', gem: '#C9FFFD', wings: 1, stars: 3, laurel: 0, sword: 1 },
    { id: 'master',     name: '마스터',     c1: '#9B7BFF', c2: '#4325A6', gem: '#FFD86B', wings: 1, stars: 3, laurel: 1, sword: 1 }
  ];

  var AV_COLORS = ['#6B5BEF', '#18B47B', '#F08A24', '#2D9CDB', '#E85D75', '#8E6CEF', '#0FA3B1'];

  var ui = {
    open: false,
    selectedTier: 0,
    offlineNote: '온라인 순위표 연결 대기 중 · 내 주간 XP 기록 중',
    timer: null,
    lastBoard: null
  };

  /* XSS 방지 */
  function esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* KST (UTC+9) 기준 현재/특정 시각 날짜 분해 */
  function kstParts(ms){
    var d = new Date((typeof ms === 'number' ? ms : Date.now()) + 9 * 3600 * 1000);
    return {
      y: d.getUTCFullYear(),
      m: d.getUTCMonth(),
      date: d.getUTCDate(),
      day: d.getUTCDay(), /* 0=일, 1=월 ... 6=토 */
      h: d.getUTCHours(),
      min: d.getUTCMinutes(),
      sec: d.getUTCSeconds()
    };
  }

  /* ISO 주간 키 (월요일 00:00 KST 시작 기준 YYYY-Www) */
  function getWeekKey(ms){
    var p = kstParts(ms);
    var cur = new Date(Date.UTC(p.y, p.m, p.date));
    var dayNum = cur.getUTCDay() || 7; /* 1=월..7=일 */
    cur.setUTCDate(cur.getUTCDate() + 4 - dayNum);
    var yearStart = new Date(Date.UTC(cur.getUTCFullYear(), 0, 1));
    var weekNo = Math.ceil((((cur - yearStart) / 86400000) + 1) / 7);
    var ww = weekNo < 10 ? '0' + weekNo : String(weekNo);
    return cur.getUTCFullYear() + '-W' + ww;
  }

  /* 다음 월요일 00:00 KST 까지 남은 시간 계산 */
  function getCountdown(ms){
    var nowMs = typeof ms === 'number' ? ms : Date.now();
    var p = kstParts(nowMs);
    var daysFromMon = (p.day + 6) % 7; /* 월=0, 화=1, ..., 일=6 */
    var daysLeftToNextMon = 7 - daysFromMon;
    /* 다음 월요일 00:00 KST를 UTC epoch ms로 환산 */
    var targetUtcMs = Date.UTC(p.y, p.m, p.date + daysLeftToNextMon, 0, 0, 0) - 9 * 3600 * 1000;
    var diff = Math.max(0, targetUtcMs - nowMs);
    var totalMin = Math.floor(diff / 60000);
    var days = Math.floor(totalMin / 1440);
    var hours = Math.floor((totalMin % 1440) / 60);
    var mins = totalMin % 60;
    return {
      ms: diff,
      days: days,
      hours: hours,
      mins: mins,
      text: '남은 시간: ' + days + '일 ' + hours + '시간 ' + mins + '분'
    };
  }

  /* 승급·강등 경계 계산 (30명 기준: 상위 1~10 승급, 26~30 강등) */
  function getZoneBounds(tierIdx, total){
    var n = Math.max(0, Math.floor(total || 0));
    var hasPromo = tierIdx < TIERS.length - 1;
    var hasDemote = tierIdx > 0;
    var promoEnd = 0;
    var demoteStart = n + 1;
    if(n >= 2){
      if(n >= BASE_BOARD_SIZE){
        promoEnd = hasPromo ? PROMO_TOP : 0;
        demoteStart = hasDemote ? DEMOTE_FROM : n + 1;
      } else {
        var pCnt = hasPromo ? Math.max(1, Math.min(n - 1, Math.round(n * PROMO_RATIO))) : 0;
        var dCnt = hasDemote ? Math.max(1, Math.min(n - pCnt, Math.round(n * DEMOTE_RATIO))) : 0;
        promoEnd = pCnt;
        demoteStart = dCnt > 0 ? (n - dCnt + 1) : n + 1;
      }
      if(!hasPromo) promoEnd = 0;
      if(!hasDemote) demoteStart = n + 1;
    }
    return {
      hasPromo: hasPromo && promoEnd > 0 && promoEnd < n,
      promoEnd: promoEnd,
      hasDemote: hasDemote && demoteStart > 1 && demoteStart <= n,
      demoteStart: demoteStart
    };
  }

  function safeStorage(){
    try{ return global.localStorage; }catch(e){ return null; }
  }

  function readState(){
    var wk = getWeekKey();
    var def = { weekKey: wk, weekXP: 0, tier: 0, lastResult: null, history: {} };
    var ls = safeStorage();
    if(!ls) return def;
    try{
      var raw = ls.getItem(STORAGE_KEY);
      if(!raw) return def;
      var parsed = JSON.parse(raw);
      if(!parsed || typeof parsed !== 'object') return def;
      def.weekKey = typeof parsed.weekKey === 'string' ? parsed.weekKey : wk;
      def.weekXP = Math.max(0, Number(parsed.weekXP) || 0);
      def.tier = Math.max(0, Math.min(TIERS.length - 1, Math.floor(Number(parsed.tier) || 0)));
      def.lastResult = parsed.lastResult || null;
      def.history = (parsed.history && typeof parsed.history === 'object') ? parsed.history : {};
      return def;
    }catch(e){
      return def;
    }
  }

  function saveState(st){
    var ls = safeStorage();
    if(!ls) return;
    try{ ls.setItem(STORAGE_KEY, JSON.stringify(st)); }catch(e){}
  }

  /* 지난 주가 끝났으면 1회 자동 정산 */
  function settleIfNeeded(st, nowMs){
    var curWk = getWeekKey(nowMs);
    if(!st || st.weekKey === curWk) return st;
    var prevWk = st.weekKey;
    var prevXP = Math.max(0, Number(st.weekXP) || 0);
    var prevTier = Math.max(0, Math.min(TIERS.length - 1, st.tier || 0));
    var outcome = 'stay';
    var nextTier = prevTier;
    if(prevXP > 0){
      var board = buildBoard(prevTier, prevXP, prevWk);
      var myIdx = -1;
      for(var i = 0; i < board.length; i++){ if(board[i].me){ myIdx = i + 1; break; } }
      var zb = getZoneBounds(prevTier, board.length);
      if(zb.hasPromo && myIdx > 0 && myIdx <= zb.promoEnd){
        outcome = 'promo';
        nextTier = Math.min(TIERS.length - 1, prevTier + 1);
      } else if(zb.hasDemote && myIdx >= zb.demoteStart){
        outcome = 'demote';
        nextTier = Math.max(0, prevTier - 1);
      }
    }
    st.history[prevWk] = { tier: prevTier, xp: prevXP, outcome: outcome };
    st.lastResult = prevXP > 0 ? {
      weekKey: prevWk,
      fromTier: prevTier,
      toTier: nextTier,
      outcome: outcome,
      xp: prevXP
    } : null;
    st.tier = nextTier;
    st.weekKey = curWk;
    st.weekXP = 0;
    saveState(st);
    return st;
  }

  function getState(){
    var st = settleIfNeeded(readState());
    return st;
  }

  function addXP(delta){
    var d = Math.floor(Number(delta) || 0);
    if(d <= 0) return;
    var st = getState();
    st.weekXP = (st.weekXP || 0) + d;
    saveState(st);
  }

  function myNick(){
    var ls = safeStorage();
    if(!ls) return '나';
    try{
      var r = JSON.parse(ls.getItem(RANK_KEY) || 'null');
      if(r && r.nick) return String(r.nick).slice(0, 16);
    }catch(e){}
    return '나';
  }

  /* 실제 유저 순위표만 생성 — 가상·샘플·봇 참가자 없음 */
  function buildBoard(tierIdx, myXP, wk){
    var rows = [];
    var real = (ui.lastBoard && Array.isArray(ui.lastBoard)) ? ui.lastBoard : null;
    if(real && real.length){
      for(var i = 0; i < real.length; i++){
        var u = real[i];
        if(!u || u.isBot || u.sample) continue;
        rows.push({
          nick: String(u.nick || '학습자').slice(0, 16),
          xp: Math.max(0, Math.floor(u.xp || 0)),
          me: !!u.me,
          live: false,
          actText: u.actText ? String(u.actText) : '',
          status: u.status ? String(u.status) : '',
          badge: u.badge ? String(u.badge) : '',
          color: u.color || AV_COLORS[i % AV_COLORS.length]
        });
      }
    }
    var hasMe = rows.some(function(r){ return r.me; });
    if(!hasMe && myXP > 0){
      rows.push({
        nick: myNick(),
        xp: Math.max(0, Math.floor(myXP || 0)),
        me: true,
        live: false,
        actText: '',
        status: '',
        badge: '',
        color: '#6B5BEF'
      });
    }
    rows.sort(function(a, b){
      if(b.xp !== a.xp) return b.xp - a.xp;
      if(a.me !== b.me) return a.me ? -1 : 1;
      return a.nick.localeCompare(b.nick, 'ko');
    });
    return rows;
  }

  /* 인라인 SVG: 1~3위 금·은·동 트로피 (1·2·3 숫자 각인) */
  function renderTrophySVG(rank){
    var pal = rank === 1
      ? { a: '#FFE27A', b: '#D99400', c: '#8F5B00', t: '#5E3900' }
      : rank === 2
      ? { a: '#F1F5FC', b: '#9AA5B8', c: '#5D687D', t: '#333C4F' }
      : { a: '#F2B88C', b: '#B86A35', c: '#703812', t: '#4B240A' };
    var gid = 'kgl-tr-' + rank;
    return '<svg viewBox="0 0 32 32" aria-label="' + rank + '위 트로피" role="img">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + pal.a + '"/><stop offset="100%" stop-color="' + pal.b + '"/>' +
      '</linearGradient></defs>' +
      '<path d="M7 7H4c0 5 2 8 5.5 8.5M25 7h3c0 5-2 8-5.5 8.5" fill="none" stroke="' + pal.b + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M8 5h16v8c0 5-3.6 8.5-8 8.5S8 18 8 13V5z" fill="url(#' + gid + ')" stroke="' + pal.c + '" stroke-width="1.2"/>' +
      '<rect x="14" y="21.5" width="4" height="4" fill="' + pal.b + '"/>' +
      '<rect x="10" y="25.5" width="12" height="3.5" rx="1.6" fill="' + pal.c + '"/>' +
      '<text x="16" y="16.4" text-anchor="middle" font-size="10.5" font-weight="900" fill="' + pal.t + '" font-family="system-ui,sans-serif">' + rank + '</text>' +
      '</svg>';
  }

  /* 인라인 SVG: 10단계 방패형 엠블럼 */
  function renderShieldSVG(tierIdx){
    var t = TIERS[Math.max(0, Math.min(TIERS.length - 1, tierIdx))];
    var gid = 'kgl-sh-' + t.id;
    var wings = t.wings ? (
      '<path d="M22 36L6 26l4 14-6 4 16 10 4-6zm68 0l16-10-4 14 6 4-16 10-4-6z" fill="' + t.c1 + '" opacity=".88" stroke="' + t.c2 + '" stroke-width="1.5"/>'
    ) : '';
    var laurel = t.laurel ? (
      '<path d="M24 80c-10-12-10-32 0-44m64 44c10-12 10-32 0-44" fill="none" stroke="#FFD86B" stroke-width="4" stroke-linecap="round"/>'
    ) : '';
    var sword = t.sword ? (
      '<path d="M56 12v86" stroke="#FFFFFF" stroke-width="3" opacity=".55" stroke-linecap="round"/>'
    ) : '';
    var stars = '';
    if(t.stars >= 1) stars += '<circle cx="56" cy="24" r="3.4" fill="#FFF7D1"/>';
    if(t.stars >= 2) stars += '<circle cx="44" cy="29" r="2.4" fill="#FFF7D1"/><circle cx="68" cy="29" r="2.4" fill="#FFF7D1"/>';
    if(t.stars >= 3) stars += '<path d="M56 11l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#FFE27A"/>';

    return '<svg viewBox="0 0 112 118" aria-hidden="true">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + t.c1 + '"/><stop offset="100%" stop-color="' + t.c2 + '"/>' +
      '</linearGradient></defs>' +
      wings + laurel +
      '<path d="M56 14L90 28v32c0 22-14 38-34 46-20-8-34-24-34-46V28L56 14z" fill="url(#' + gid + ')" stroke="#fff" stroke-width="3.5"/>' +
      '<path d="M56 22L82 33v26c0 17-10.5 30-26 37-15.5-7-26-20-26-37V33l26-11z" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="2"/>' +
      sword +
      '<polygon points="56,39 70,56 56,77 42,56" fill="' + t.gem + '" stroke="rgba(255,255,255,.85)" stroke-width="2"/>' +
      '<polygon points="56,43 64,56 56,64 48,56" fill="#FFFFFF" opacity=".55"/>' +
      stars +
      '</svg>';
  }

  /* 인라인 SVG: 미참여 성(castle) 일러스트 */
  function renderCastleSVG(){
    return '<svg viewBox="0 0 140 100" width="132" height="94" aria-hidden="true">' +
      '<ellipse cx="70" cy="88" rx="52" ry="8" fill="#ECEAF8"/>' +
      '<rect x="34" y="46" width="72" height="40" rx="4" fill="#DDD9F5"/>' +
      '<rect x="26" y="34" width="22" height="52" rx="3" fill="#CFC8F0"/>' +
      '<rect x="92" y="34" width="22" height="52" rx="3" fill="#CFC8F0"/>' +
      '<rect x="54" y="24" width="32" height="62" rx="3" fill="#C4BBEA"/>' +
      '<polygon points="37,16 24,35 50,35" fill="#9E91E2"/>' +
      '<polygon points="103,16 90,35 116,35" fill="#9E91E2"/>' +
      '<polygon points="70,6 51,26 89,26" fill="#7D6CE0"/>' +
      '<path d="M61 86V68a9 9 0 0 1 18 0v18z" fill="#7D6CE0"/>' +
      '<rect x="34" y="46" width="6" height="9" rx="3" fill="#9E91E2"/>' +
      '<rect x="100" y="46" width="6" height="9" rx="3" fill="#9E91E2"/>' +
      '<circle cx="70" cy="40" r="4" fill="#FFF7D6"/>' +
      '</svg>';
  }

  function renderHTML(opts){
    var st = getState();
    var tierIdx = (opts && typeof opts.tier === 'number') ? opts.tier : ui.selectedTier;
    if(tierIdx < 0 || tierIdx >= TIERS.length) tierIdx = st.tier;
    var t = TIERS[tierIdx];
    var isMyTier = tierIdx === st.tier;
    var cd = getCountdown(opts && opts.nowMs);
    var board = buildBoard(tierIdx, st.weekXP, st.weekKey);
    ui.lastBoard = board;
    var zb = getZoneBounds(tierIdx, board.length);

    var h = '<div class="kgl-wrap" data-kgl-root="1">';
    if(ui.offlineNote){
      h += '<div class="kgl-notice" role="status"><span>ⓘ</span><span>' + esc(ui.offlineNote) + '</span></div>';
    }
    if(st.lastResult){
      var lr = st.lastResult;
      var msg = lr.outcome === 'promo'
        ? '지난 주 ' + TIERS[lr.fromTier].name + ' → ' + TIERS[lr.toTier].name + ' 승급! (' + lr.xp.toLocaleString('ko-KR') + ' PT)'
        : lr.outcome === 'demote'
        ? '지난 주 ' + TIERS[lr.fromTier].name + ' → ' + TIERS[lr.toTier].name + ' 강등 (' + lr.xp.toLocaleString('ko-KR') + ' PT)'
        : '지난 주 ' + TIERS[lr.fromTier].name + ' 리그 유지 (' + lr.xp.toLocaleString('ko-KR') + ' PT)';
      h += '<div class="kgl-settle' + (lr.outcome === 'demote' ? ' down' : '') + '"><span>' + esc(msg) + '</span><button type="button" data-kgl="dismiss-settle" aria-label="정산 안내 닫기">×</button></div>';
    }

    h += '<button type="button" class="kgl-friends" data-kgl="friends">' +
      '<span class="kgl-friends-l"><span class="kgl-fstack">' +
      '<i style="background:#6B5BEF;color:#fff">' + esc(String((board[0] && board[0].nick) || '·').charAt(0)) + '</i>' +
      '<i style="background:#18B47B;color:#fff">' + esc(String((board[1] && board[1].nick) || '·').charAt(0)) + '</i>' +
      '<i style="background:#F08A24;color:#fff">' + esc(String((board[2] && board[2].nick) || '·').charAt(0)) + '</i>' +
      '</span><span class="kgl-friends-t">친구 리그 보기</span></span>' +
      '<span class="kgl-friends-r">+' + Math.max(0, board.length - 3) + '명 ›</span></button>';

    h += '<div class="kgl-carousel-wrap"><div class="kgl-carousel" id="kgl-carousel" role="tablist" aria-label="리그 단계">';
    for(var i = 0; i < TIERS.length; i++){
      var ti = TIERS[i];
      var on = i === tierIdx;
      h += '<button type="button" class="kgl-tier-item' + (on ? ' active' : '') + '" data-kgl="tier" data-idx="' + i + '" role="tab" aria-selected="' + on + '">' +
        renderShieldSVG(i) + '<span class="kgl-tier-lbl">' + esc(ti.name) + '</span></button>';
    }
    h += '</div></div>';

    h += '<div class="kgl-head">' +
      '<div class="kgl-title-row"><h2 class="kgl-title">' + esc(t.name) + ' 리그</h2>' +
      '<button type="button" class="kgl-qbtn" data-kgl="rules" aria-label="주간 리그 규칙 보기">?</button></div>' +
      '<p class="kgl-countdown" id="kgl-countdown">' + esc(cd.text) + '</p>' +
      (isMyTier ? '<span class="kgl-subpill">현재 내 리그 · 이번 주 ' + st.weekXP.toLocaleString('ko-KR') + ' PT</span>' : '<span class="kgl-subpill">' + esc(t.name) + ' 미리보기</span>') +
      '</div>';

    if(board.length === 0){
      h += '<div class="kgl-empty">' + renderCastleSVG() +
        '<h3>아직 리그에 참여하지 않았습니다.</h3>' +
        '<p>학습하셔서 이번 주 리그에 참여하세요.</p>' +
        '<button type="button" class="kgl-cta" data-kgl="go-study">학습하러 가기</button>' +
        '</div>';
    } else {
      h += '<div class="kgl-list" role="list" aria-label="' + esc(t.name) + ' 리그 순위">';
      for(var r = 0; r < board.length; r++){
        var row = board[r];
        var rk = r + 1;
        if(board.length >= 2 && zb.hasDemote && rk === zb.demoteStart){
          h += '<div class="kgl-zone demote" data-kgl-zone="demote">↓ 강등존 ↓ <button type="button" class="kgl-qbtn" data-kgl="demote-help" aria-label="강등 규칙 안내">?</button></div>';
        }
        var rankCell = (board.length >= 2 && rk <= 3) ? renderTrophySVG(rk) : String(rk);
        h += '<div class="kgl-row' + (row.me ? ' me' : '') + '" role="listitem">' +
          '<div class="kgl-rank">' + rankCell + '</div>' +
          '<div class="kgl-av" style="background:' + esc(row.color) + '">' + esc(row.nick.charAt(0)) + '</div>' +
          '<div class="kgl-info">' +
          '<div class="kgl-name-line"><span class="kgl-name">' + esc(row.nick) + '</span>' +
          (row.me ? '<span class="kgl-me-tag">나</span>' : '') +
          (row.badge ? '<span class="kgl-badge" aria-hidden="true">' + esc(row.badge) + '</span>' : '') +
          '</div>' +
          (row.status ? '<span class="kgl-status">' + esc(row.status) + '</span>' : '') +
          '</div>' +
          '<div class="kgl-score"><span class="kgl-pt">' + row.xp.toLocaleString('ko-KR') + ' PT</span>' +
          (row.actText ? '<span class="kgl-act">' + esc(row.actText) + '</span>' : '') +
          '</div></div>';
        if(board.length >= 2 && zb.hasPromo && rk === zb.promoEnd){
          h += '<div class="kgl-zone promo" data-kgl-zone="promo">↑ 승급존 ↑</div>';
        }
      }
      if(board.length <= 1){
        h += '<p class="kgl-offline-note" style="margin:12px 14px 4px;padding:12px 14px;border-radius:14px;background:#F4F5F9;color:#5B5F73;font-size:13px;line-height:1.5;text-align:center">현재 온라인 순위표에 연결된 다른 실제 참가자가 없어요.<br>내 실제 주간 기록만 표시됩니다.</p>';
      }
      h += '</div>';
    }
    h += '</div>';
    return h;
  }

  function showSheet(title, bodyHtml){
    if(typeof document === 'undefined') return;
    closeSheet();
    var ov = document.createElement('div');
    ov.className = 'kgl-ov';
    ov.id = 'kgl-ov';
    ov.innerHTML = '<div class="kgl-sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<span class="kgl-grip"></span><h3>' + esc(title) + '</h3>' + bodyHtml +
      '<button type="button" class="kgl-sheet-close" data-kgl="close-sheet">닫기</button></div>';
    ov.addEventListener('click', function(e){
      if(e.target === ov || (e.target && e.target.closest && e.target.closest('[data-kgl="close-sheet"]'))){
        closeSheet();
      }
    });
    document.body.appendChild(ov);
  }

  function closeSheet(){
    if(typeof document === 'undefined') return;
    var el = document.getElementById('kgl-ov');
    if(el && el.parentNode) el.parentNode.removeChild(el);
  }

  function centerCarousel(){
    if(typeof document === 'undefined') return;
    var car = document.getElementById('kgl-carousel');
    if(!car) return;
    var act = car.querySelector('.kgl-tier-item.active');
    if(act && act.scrollIntoView){
      try{ (function(el){ var par = el.parentElement; if(!par) return; var tx = el.offsetLeft - (par.clientWidth - el.offsetWidth) / 2; if(par.scrollTo) par.scrollTo({ left: Math.max(0, tx), behavior: 'smooth' }); else par.scrollLeft = Math.max(0, tx); })(act); }catch(e){}
    }
  }

  function startCountdownTimer(){
    if(ui.timer) clearInterval(ui.timer);
    if(typeof document === 'undefined') return;
    ui.timer = setInterval(function(){
      var el = document.getElementById('kgl-countdown');
      if(!el){ clearInterval(ui.timer); ui.timer = null; return; }
      el.textContent = getCountdown().text;
    }, 30000);
  }

  function rerenderIfOpen(){
    if(typeof global.render === 'function'){
      try{ global.render(); }catch(e){}
    }
    setTimeout(centerCarousel, 30);
    startCountdownTimer();
  }

  /* 이벤트 위임 (문서 1회 등록) */
  if(typeof document !== 'undefined' && document.addEventListener){
    document.addEventListener('click', function(e){
      var el = e.target && e.target.closest ? e.target.closest('[data-kgl]') : null;
      if(!el) return;
      var act = el.getAttribute('data-kgl');
      if(act === 'seg-record'){
        ui.open = false;
        rerenderIfOpen();
      } else if(act === 'seg-league'){
        ui.open = true;
        ui.selectedTier = getState().tier;
        rerenderIfOpen();
      } else if(act === 'tier'){
        ui.selectedTier = Math.max(0, Math.min(TIERS.length - 1, Number(el.getAttribute('data-idx')) || 0));
        rerenderIfOpen();
      } else if(act === 'rules'){
        showSheet('주간 리그 규칙',
          '<ul>' +
          '<li><b>기간</b>: 매주 월요일 00:00 ~ 일요일 23:59 (KST)</li>' +
          '<li><b>승급</b>: 30인 기준 상위 1~10위(마스터 제외)는 다음 주로 승급해요.</li>' +
          '<li><b>유지</b>: 11~25위는 현재 리그를 유지해요.</li>' +
          '<li><b>강등</b>: 26~30위(브론즈 제외)는 다음 주 한 단계 내려가요.</li>' +
          '<li><b>동점 처리</b>: 학습 XP가 같으면 본인 기록이 우선 표시돼요.</li>' +
          '</ul>' +
          '<p>소규모 인원일 때는 상·하위 비율로 자동 조정돼요. 현재 온라인 연결 대기 중에도 내 주간 XP는 안전하게 기록됩니다.</p>'
        );
      } else if(act === 'demote-help'){
        showSheet('강등존 안내',
          '<p><b>↓ 강등존 ↓</b> 아래 순위로 주간 마감을 맞으면 다음 주 리그가 한 단계 내려가요.</p>' +
          '<ul>' +
          '<li>30인 기준 <b>26~30위</b>가 강등 구역이에요.</li>' +
          '<li>최하위 <b>브론즈 리그</b>에는 강등존이 없어요.</li>' +
          '<li>문제를 더 풀어 유지 구역(25위 이내)으로 올라오면 강등을 피할 수 있어요!</li>' +
          '</ul>'
        );
      } else if(act === 'friends'){
        var list = ui.lastBoard || buildBoard(getState().tier, getState().weekXP, getState().weekKey);
        var items = list.slice(0, 8).map(function(x, idx){
          return '<li><b>' + (idx + 1) + '위</b> ' + esc(x.nick) + (x.me ? ' (나)' : '') + ' — ' + x.xp.toLocaleString('ko-KR') + ' PT</li>';
        }).join('');
        showSheet('친구 · 상위 순위 미리보기', '<p>온라인 친구 순위표 연결 대기 중입니다. 현재 리그 상위권 미리보기입니다.</p><ul>' + items + '</ul>');
      } else if(act === 'dismiss-settle'){
        var st = getState();
        st.lastResult = null;
        saveState(st);
        rerenderIfOpen();
      } else if(act === 'go-study'){
        ui.open = false;
        if(global.state) global.state.view = 'map';
        if(typeof global.render === 'function') global.render();
      }
    });
  }

  /* skin.js 기록 탭에서 호출하는 세그먼트 바 */
  function segBarHTML(){
    return '<div class="kgl-seg" role="tablist" aria-label="기록 및 리그 전환">' +
      '<button type="button" data-kgl="seg-record" class="' + (ui.open ? '' : 'on') + '" role="tab" aria-selected="' + (!ui.open) + '">기록</button>' +
      '<button type="button" data-kgl="seg-league" class="' + (ui.open ? 'on' : '') + '" role="tab" aria-selected="' + (ui.open) + '">리그</button>' +
      '</div>';
  }

  global.KGLeague = {
    NS: NS,
    STORAGE_KEY: STORAGE_KEY,
    PROMO_TOP: PROMO_TOP,
    DEMOTE_FROM: DEMOTE_FROM,
    TIERS: TIERS,
    esc: esc,
    getWeekKey: getWeekKey,
    getCountdown: getCountdown,
    getZoneBounds: getZoneBounds,
    settleIfNeeded: settleIfNeeded,
    getState: getState,
    addXP: addXP,
    buildBoard: buildBoard,
    renderTrophySVG: renderTrophySVG,
    renderShieldSVG: renderShieldSVG,
    renderCastleSVG: renderCastleSVG,
    segBarHTML: segBarHTML,
    renderHTML: renderHTML,
    isOpen: function(){ return !!ui.open; },
    setOpen: function(v){ ui.open = !!v; if(v) ui.selectedTier = getState().tier; },
    setOfflineNote: function(msg){ ui.offlineNote = String(msg || ''); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
