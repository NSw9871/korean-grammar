/* 학습 지도 비주얼·게임화 업그레이드 (window.KGMapFxConfig 주입형)
 * 1. 현재 진행 단계 동적 N칸 분할 원형 SVG 테두리 링 (호흡 모션)
 * 2. 하늘색 전기(번개) SVG 흐름 애니메이션
 * 3. 잠긴/열린 미니게임 잠든/깨어난 마스코트 이미지
 * 4. 길 중간 다이아 보물 상자 노드 (중복 수령 방지)
 */
(function(global){
  'use strict';

  var CFG = global.KGMapFxConfig || {};
  var CLAIMED_KEY = String(CFG.claimedKey || 'claimedChests');
  var CHEST_REWARD = Math.max(1, Number(CFG.chestReward) || 25);
  var CHEST_STEP = Math.max(2, Number(CFG.chestStep) || 4); /* 4단계마다 보물 상자 1개 */

  function safeLS(){ try{ return global.localStorage; }catch(e){ return null; } }

  function readClaimed(){
    var ls = safeLS();
    if(!ls) return {};
    try{
      var raw = ls.getItem(CLAIMED_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return (obj && typeof obj === 'object') ? obj : {};
    }catch(e){ return {}; }
  }

  function saveClaimed(map){
    var ls = safeLS();
    if(!ls) return;
    try{ ls.setItem(CLAIMED_KEY, JSON.stringify(map)); }catch(e){}
  }

  function isClaimed(id){
    return !!readClaimed()[String(id)];
  }

  function addDia(amount){
    try{
      if(global.KGShop && typeof global.KGShop.grant === 'function'){
        return global.KGShop.grant(amount);
      }
    }catch(e){}
    return null;
  }

  function claimChest(id){
    var key = String(id);
    var map = readClaimed();
    if(map[key]) return { ok: false, reason: 'already', reward: 0 };
    map[key] = Date.now();
    saveClaimed(map);
    var total = addDia(CHEST_REWARD);
    return { ok: true, reward: CHEST_REWARD, totalDia: total };
  }

  /* 1. 동적 N칸 분할 원형 SVG 링 */
  function arcPath(cx, cy, r, startDeg, endDeg){
    var rad = Math.PI / 180;
    var s = (startDeg - 90) * rad;
    var e = (endDeg - 90) * rad;
    var x1 = cx + r * Math.cos(s), y1 = cy + r * Math.sin(s);
    var x2 = cx + r * Math.cos(e), y2 = cy + r * Math.sin(e);
    var large = (endDeg - startDeg) > 180 ? 1 : 0;
    return 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2);
  }

  function ringHTML(totalRounds, completedRounds, px, py){
    var N = Math.max(1, Math.floor(Number(totalRounds) || 1));
    var done = Math.max(0, Math.min(N, Math.floor(Number(completedRounds) || 0)));
    var size = 104, cx = 52, cy = 52, r = 45;
    var gap = N === 1 ? 0 : 12;
    var seg = (360 - gap * N) / N;
    var paths = '';
    for(var i = 0; i < N; i++){
      var st = i * (seg + gap) + gap / 2;
      var en = st + seg;
      var col = i < done ? '#18B47B' : (i === done ? '#6B5BEF' : '#DCDDE6');
      var op = i < done ? '1' : (i === done ? '0.95' : '0.85');
      paths += '<path d="' + arcPath(cx, cy, r, st, en) + '" fill="none" stroke="' + col + '" stroke-width="5.5" stroke-linecap="round" opacity="' + op + '" data-seg="' + i + '" data-done="' + (i < done) + '"/>';
    }
    return '<div class="kgm-ring-wrap" data-kgm-ring="' + N + '" data-kgm-done="' + done + '" style="left:' + (px - size / 2) + 'px;top:' + (py - size / 2) + 'px;width:' + size + 'px;height:' + size + 'px" aria-hidden="true">' +
      '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '">' + paths + '</svg></div>';
  }

  /* 2. 하늘색 전기(번개) 흐름 SVG */
  function lightningHTML(px, py){
    var size = 108;
    return '<div class="kgm-zap-wrap" data-kgm-zap="1" style="left:' + (px - size / 2) + 'px;top:' + (py - size / 2) + 'px;width:' + size + 'px;height:' + size + 'px" aria-hidden="true">' +
      '<svg viewBox="0 0 108 108" width="108" height="108">' +
      '<path class="kgm-zap-path z1" d="M 16 40 L 28 24 L 38 30 L 54 10 L 66 20 L 82 14 L 94 34"/>' +
      '<path class="kgm-zap-path z2" d="M 92 68 L 78 84 L 66 78 L 54 96 L 40 84 L 24 88 L 14 68"/>' +
      '</svg></div>';
  }

  /* 3. 잠든 / 깨어난 미니게임 5종 고유 동물 마스코트 */
  var GAME_MASCOTS = { mole: 'mole', mem: 'mem', relay: 'relay', pet: 'pet', claw: 'claw' };
  function mascotSrc(isOpen, gameId){
    var st = isOpen ? 'awake' : 'sleep';
    var gid = gameId && GAME_MASCOTS[gameId];
    return gid ? ('img/map/' + gid + '_' + st + '.webp') : ('img/map/mascot-' + st + '.webp');
  }
  function mascotImgHTML(isOpen, gameId){
    var st = isOpen ? 'awake' : 'sleep';
    var src = mascotSrc(isOpen, gameId);
    var fb = 'img/map/mascot-' + st + '.webp';
    var onerr = gameId && GAME_MASCOTS[gameId] ? (' onerror="this.onerror=null;this.src=\'' + fb + '\';"') : '';
    var gattr = gameId ? (' data-game="' + String(gameId) + '"') : '';
    return '<img class="kgm-mg-mascot' + (isOpen ? '' : ' sleep') + '"' + gattr + ' src="' + src + '" alt="" width="62" height="62" loading="lazy" decoding="async"' + onerr + '>';
  }

  function emptyStarsHTML(){
    return '<span class="kgm-empty-stars" aria-hidden="true">☆☆☆</span>';
  }

  /* 4. 보물 상자 SVG 및 노드 */
  function chestSVG(state){
    var body = state === 'ready' ? '#F59E0B' : (state === 'claimed' ? '#9CA3AF' : '#B8BDCB');
    var lid = state === 'ready' ? '#FCD34D' : (state === 'claimed' ? '#D1D5DB' : '#CBD0DD');
    var trim = state === 'ready' ? '#B45309' : '#6B7280';
    var openGap = state === 'claimed' ? 'M 9 18 L 41 18 L 38 9 L 12 9 Z' : 'M 9 20 L 41 20 L 40 12 Q 25 6 10 12 Z';
    return '<svg viewBox="0 0 50 44" aria-hidden="true">' +
      '<rect x="8" y="20" width="34" height="20" rx="4" fill="' + body + '" stroke="' + trim + '" stroke-width="2"/>' +
      '<path d="' + openGap + '" fill="' + lid + '" stroke="' + trim + '" stroke-width="2"/>' +
      '<rect x="8" y="26" width="34" height="3.5" fill="' + trim + '" opacity=".45"/>' +
      '<rect x="21" y="18" width="8" height="10" rx="2" fill="#FFF7D1" stroke="' + trim + '" stroke-width="1.8"/>' +
      (state === 'ready' ? '<circle cx="42" cy="9" r="3" fill="#38BDF8"/><circle cx="9" cy="8" r="2.2" fill="#FDE047"/>' : '') +
      '</svg>';
  }

  function chestNodeHTML(chestId, reached, px, py, MW){
    var claimed = isClaimed(chestId);
    var st = claimed ? 'claimed' : (reached ? 'ready' : 'locked');
    var cx = px < MW / 2 ? Math.min(MW - 40, px + 88) : Math.max(40, px - 88);
    var label = claimed ? '수령 완료' : (reached ? '+' + CHEST_REWARD + '💎' : '잠김');
    var aria = claimed ? '보물 상자 수령 완료' : (reached ? '다이아 ' + CHEST_REWARD + '개 보물 상자 열기' : '잠긴 보물 상자 · 앞 단계를 완료하면 열 수 있어요');
    return '<button type="button" class="kgm-chest ' + st + '" data-kgm-chest="' + chestId + '" data-kgm-reached="' + (reached ? '1' : '0') + '" aria-label="' + aria + '" style="left:' + (cx - 31) + 'px;top:' + (py - 30) + 'px">' +
      chestSVG(st) + '<span class="kgm-chest-lbl">' + label + '</span></button>';
  }

  function toastSafe(msg){
    try{ if(typeof global.sktoast === 'function'){ global.sktoast(msg); return; } }catch(e){}
    try{ if(typeof global.toast === 'function'){ global.toast(msg); return; } }catch(e){}
  }

  if(typeof document !== 'undefined' && document.addEventListener){
    document.addEventListener('click', function(e){
      var btn = e.target && e.target.closest ? e.target.closest('[data-kgm-chest]') : null;
      if(!btn) return;
      e.preventDefault();
      e.stopPropagation();
      var id = btn.getAttribute('data-kgm-chest');
      var reached = btn.getAttribute('data-kgm-reached') === '1';
      if(!reached){
        toastSafe('앞 단계를 완료하면 열 수 있어요!');
        return;
      }
      var res = claimChest(id);
      if(!res.ok){
        toastSafe('이미 받은 보물 상자예요');
        return;
      }
      toastSafe('보물 상자에서 다이아 +' + res.reward + '개를 받았어요!');
      try{ if(typeof global.render === 'function') global.render(); }catch(err){}
    });
  }

  global.KGMapFx = {
    CLAIMED_KEY: CLAIMED_KEY,
    CHEST_REWARD: CHEST_REWARD,
    CHEST_STEP: CHEST_STEP,
    isClaimed: isClaimed,
    claimChest: claimChest,
    ringHTML: ringHTML,
    lightningHTML: lightningHTML,
    mascotImgHTML: mascotImgHTML,
    mascotSrc: mascotSrc,
    GAME_MASCOTS: GAME_MASCOTS,
    emptyStarsHTML: emptyStarsHTML,
    chestNodeHTML: chestNodeHTML
  };
})(typeof window !== 'undefined' ? window : globalThis);
