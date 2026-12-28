/* 학습 지도 비주얼·게임화 업그레이드
 * 1. 현재 진행 단계 동적 N칸 분할 원형 SVG 테두리 링 (3D 기둥 포함 중앙 보정 + 호흡 모션)
 * 2. 하늘색 전기(번개) SVG 흐름 애니메이션
 * 3. 잠긴/열린 미니게임 5종 고유 동물 마스코트 이미지
 */
(function(global){
  'use strict';

  /* 1. 동적 N칸 분할 원형 SVG 링 (버튼 72x66 + 하단 3D 그림자 7px → 시각적 높이 73px, 중심 y+3.5px) */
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
    var size = 112, cx = 56, cy = 56, r = 47, yOffset = 3.5;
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
    return '<div class="kgm-ring-wrap" data-kgm-ring="' + N + '" data-kgm-done="' + done + '" style="left:' + (px - size / 2) + 'px;top:' + (py - size / 2 + yOffset) + 'px;width:' + size + 'px;height:' + size + 'px" aria-hidden="true">' +
      '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '">' + paths + '</svg></div>';
  }

  /* 2. 하늘색 전기(번개) 흐름 SVG (링 중심과 동일하게 y+3.5px 보정) */
  function lightningHTML(px, py){
    var size = 114, yOffset = 3.5;
    return '<div class="kgm-zap-wrap" data-kgm-zap="1" style="left:' + (px - size / 2) + 'px;top:' + (py - size / 2 + yOffset) + 'px;width:' + size + 'px;height:' + size + 'px" aria-hidden="true">' +
      '<svg viewBox="0 0 114 114" width="114" height="114">' +
      '<path class="kgm-zap-path z1" d="M 18 43 L 30 26 L 40 32 L 57 12 L 69 22 L 85 16 L 97 37"/>' +
      '<path class="kgm-zap-path z2" d="M 95 71 L 81 87 L 69 81 L 57 99 L 43 87 L 26 91 L 16 71"/>' +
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

  global.KGMapFx = {
    ringHTML: ringHTML,
    lightningHTML: lightningHTML,
    mascotImgHTML: mascotImgHTML,
    mascotSrc: mascotSrc,
    GAME_MASCOTS: GAME_MASCOTS,
    emptyStarsHTML: emptyStarsHTML
  };
})(typeof window !== 'undefined' ? window : globalThis);
