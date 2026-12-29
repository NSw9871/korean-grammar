/* 학습 지도 비주얼·게임화 업그레이드
 * 1. 현재 진행 단계 동적 N칸 분할 원형 SVG 테두리 링 (3D 기둥 포함 중앙 보정 + 호흡 모션)
 * 2. 하늘색 전기(번개) SVG 흐름 애니메이션
 * 3. 잠긴/열린 미니게임 5종 고유 동물 마스코트 이미지
 */
(function(global){
  'use strict';

  /* 1. 동적 N칸 분할 타원 SVG 링 — 버튼(72x66) + 하단 기둥(7px) = 72x73 전체 외곽선 기준 상·하·좌·우 동일 9px 간격 (M117e) */
  function arcPath(cx, cy, rx, ry, startDeg, endDeg){
    var rad = Math.PI / 180;
    var s = (startDeg - 90) * rad;
    var e = (endDeg - 90) * rad;
    var x1 = cx + rx * Math.cos(s), y1 = cy + ry * Math.sin(s);
    var x2 = cx + rx * Math.cos(e), y2 = cy + ry * Math.sin(e);
    var large = (endDeg - startDeg) > 180 ? 1 : 0;
    return 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A ' + rx + ' ' + ry + ' 0 ' + large + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2);
  }

  function ringHTML(totalRounds, completedRounds, px, py){
    var N = Math.max(1, Math.floor(Number(totalRounds) || 1));
    var done = Math.max(0, Math.min(N, Math.floor(Number(completedRounds) || 0)));
    var size = 114, cx = 57, cy = 57, rx = 47.75, ry = 48.25, yOffset = 3.5;
    var paths = '';
    if(N === 1){
      /* M117f: 단일 단계(N=1)는 끊기지 않는 하나의 온전한 타원 테두리 (<ellipse>) */
      var c1 = done >= 1 ? '#18B47B' : '#6B5BEF';
      var o1 = done >= 1 ? '1' : '0.95';
      paths = '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="' + c1 + '" stroke-width="5.5" opacity="' + o1 + '" data-seg="0" data-done="' + (done >= 1) + '"/>';
    } else {
      /* M117f: 복수 차수(N>=2)는 정확히 N개의 호로 분할 */
      var gap = 12;
      var seg = (360 - gap * N) / N;
      for(var i = 0; i < N; i++){
        var st = i * (seg + gap) + gap / 2;
        var en = st + seg;
        var col = i < done ? '#18B47B' : (i === done ? '#6B5BEF' : '#DCDDE6');
        var op = i < done ? '1' : (i === done ? '0.95' : '0.85');
        paths += '<path d="' + arcPath(cx, cy, rx, ry, st, en) + '" fill="none" stroke="' + col + '" stroke-width="5.5" stroke-linecap="round" opacity="' + op + '" data-seg="' + i + '" data-done="' + (i < done) + '"/>';
      }
    }
    return '<div class="kgm-ring-wrap" data-kgm-ring="' + N + '" data-kgm-done="' + done + '" style="left:' + (px - size / 2) + 'px;top:' + (py - size / 2 + yOffset) + 'px;width:' + size + 'px;height:' + size + 'px" aria-hidden="true">' +
      '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '">' + paths + '</svg></div>';
  }

  /* 2. 하늘색 전기(번개) 흐름 SVG — 버튼 표면(72x66) 끝에서 끝까지만 클리핑 (M117e) */
  function lightningHTML(px, py){
    var w = 72, h = 66;
    return '<div class="kgm-zap-wrap" data-kgm-zap="1" style="left:' + (px - w / 2) + 'px;top:' + (py - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px" aria-hidden="true">' +
      '<svg viewBox="0 0 72 66" width="72" height="66">' +
      '<path class="kgm-zap-path z1" d="M 6 50 L 18 39 L 25 46 L 36 22 L 46 36 L 56 26 L 66 16"/>' +
      '<path class="kgm-zap-path z2" d="M 6 50 L 18 39 L 25 46 L 36 22 L 46 36 L 56 26 L 66 16"/>' +
      '<circle class="kgm-zap-spark s1" cx="18" cy="24" r="2.2"/>' +
      '<circle class="kgm-zap-spark s2" cx="55" cy="44" r="2"/>' +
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
