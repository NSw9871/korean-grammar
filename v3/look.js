/* 3차 베타(12-25): 28화면 디자인 시안(문법 앱 새 디자인 시안)대로 화면 모양을 새로 그림.
   채점·기록·문항·잠금 규칙은 원래 함수를 그대로 부르고, 보이는 HTML만 바꾼다.
   새 디자인을 끄면(설정) 예전 화면이 그대로 나온다. 라디오형은 손대지 않는다. */
(function(){
  'use strict';
  function designOn(){ try{ return localStorage.getItem('kgchk_v3.v1.rd.off') !== '1'; }catch(e){ return true; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function ic(path, size, extra){ return '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + path + '</svg>'; }
  var I = {
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8l1.6 2.3 2.8-.5.9 2.7 2.6 1.1-.5 2.8 1.8 2.2-1.8 2.2.5 2.8-2.6 1.1-.9 2.7-2.8-.5L12 21.2l-1.6-2.3-2.8.5-.9-2.7-2.6-1.1.5-2.8L2.8 12l1.8-2.2-.5-2.8 2.6-1.1.9-2.7 2.8.5z"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
    gift: '<rect x="3.5" y="9" width="17" height="11.5" rx="2"/><path d="M2.5 9h19v-3.5h-19zM12 5.5v15M12 5.5C10 2 6.5 3 7.5 5.5M12 5.5c2-3.5 5.5-2.5 4.5 0"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'
  };
  var STAR = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.1l-5.7 3 1.2-6.3L2.9 9.4l6.3-.8z" fill="#FFC531" stroke="#E0A100" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  var FIRE = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.2-4 2.5-5 0 2 1 3 2 3 0-3-1.5-5 1-9z" fill="#FF8A3D"/><path d="M12 21a3 3 0 0 1-3-3c0-1.8 1.4-2.6 2-3.8.6 1.5 4 2 4 3.8a3 3 0 0 1-3 3z" fill="#FFC531"/></svg>';
  var HEART = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 8 2.5c0 5.9-8 10.6-8 10.6z" fill="#F0565B"/></svg>';
  var LV_NAMES = { 1: '기본', 2: '중급', 3: '고급', 4: '최고급' };
  var homeLv = null;

  function myChar(){
    var g = null;
    try{ var a = JSON.parse(localStorage.getItem('kgchk_v3.v1.avatar.v1') || 'null'); if(a && a.gender) g = a.gender; }catch(e){}
    return g;
  }
  function faceHTML(size){
    var g = myChar();
    if(window.V2Avatar && V2Avatar.hasSaved && V2Avatar.hasSaved()){
      try{ return '<span class="lk-face lk-face-av" style="width:' + size + 'px;height:' + size + 'px">' + V2Avatar.renderResult(100) + '</span>'; }catch(e){}
    }
    var art = window.WINTER_ART && (window.WINTER_ART[g === 'hajun' ? 'hajun' : 'student']);
    return art ? '<img class="lk-face" alt="" src="' + art + '" style="width:' + size + 'px;height:' + size + 'px">' : '<span class="lk-face" style="width:' + size + 'px;height:' + size + 'px"></span>';
  }
  function heartsNow(){
    try{ if(typeof heartsSync === 'function'){ var h = heartsSync(); if(h && typeof h.hearts === 'number') return h.hearts; } }catch(e){}
    try{ return (document.querySelectorAll('#heartChip b').length) || 5; }catch(e){ return 5; }
  }
  function readyStages(level, topic){ try{ return stagesOf(level, topic).filter(function(s){ return s.status === 'ready'; }); }catch(e){ return []; } }
  function continueStage(){
    var c = courseNow(), seq = courseSeq(c);
    for(var i = 0; i < seq.length; i++) if(isStageOpen(seq[i]) && !isDone(seq[i].id)) return seq[i];
    return seq[0] || null;
  }
  function stageNo(m){ var list = readyStages(m.level, m.topic); for(var i = 0; i < list.length; i++) if(list[i].id === m.id) return i + 1; return 0; }

  function renderHomeLook(){
    var lv = homeLv || state.level || 1; if(!LV_NAMES[lv]) lv = 1;
    var g = myChar(), name = g === 'hajun' ? '하준' : g === 'student' ? '서윤' : '';
    var days = 0; try{ days = streakDays(); }catch(e){}
    var h = '<div class="wrap lk-home">';
    h += '<div class="lk-hello"><button type="button" class="lk-facebtn" data-act="avatar-open" aria-label="내 캐릭터 꾸미기">' + faceHTML(46) + '</button>' +
      '<div class="lk-hi"><p class="lk-hi1">' + (name ? '안녕, ' + name + '!' : '안녕!') + '</p><p class="lk-hi2">오늘도 문법 한 걸음</p></div>' +
      '<button type="button" class="lk-ib" data-rd="settings" aria-label="설정">' + ic(I.gear) + '</button></div>';
    h += '<div class="lk-chips"><span class="lk-chip">' + STAR + xp().toLocaleString('ko-KR') + ' XP</span>' +
      '<span class="lk-chip">' + FIRE + days + '일 연속</span>' +
      '<span class="lk-chip">' + HEART + heartsNow() + '</span></div>';
    var m = continueStage();
    if(m){
      var c = courseInfo(m.topic), seq = courseSeq(m.topic), dn = seq.filter(function(s){ return isDone(s.id); }).length;
      var started = dn > 0;
      h += '<button type="button" class="lk-cont" data-act="open-stage" data-id="' + m.id + '">' +
        '<span class="lk-cont-bg" aria-hidden="true"></span>' +
        '<span class="lk-pill">' + (started ? '이어서 풀기' : '여기서 시작') + '</span>' +
        '<span class="lk-cont-sub">' + esc(c.name) + ' · ' + LV_NAMES[m.level] + ' ' + stageNo(m) + '단계</span>' +
        '<span class="lk-cont-t">' + esc(m.title) + '</span>' +
        '<span class="lk-cont-prog"><span class="lk-cont-bar"><i style="width:' + Math.round(dn * 100 / Math.max(1, seq.length)) + '%"></i></span><b>' + dn + '/' + seq.length + '단계</b></span>' +
        '<span class="lk-cont-go">' + ic(I.play, 24) + '</span></button>';
    }
    h += '<div class="lk-seg" role="group" aria-label="수준">' + [1, 2, 3, 4].map(function(k){
      var open = levelUnlocked(k);
      return '<button type="button" data-lk="lv" data-lv="' + k + '" aria-pressed="' + (k === lv) + '"' + (open ? '' : ' class="lk-locked"') + '>' + (open ? '' : ic(I.lock, 14)) + LV_NAMES[k] + '</button>';
    }).join('') + '</div>';
    var lvOpen = levelUnlocked(lv);
    h += '<div class="lk-grid">' + COURSES.map(function(k){
      var list = readyStages(lv, k.id); if(!list.length) return '';
      var d = list.filter(function(s){ return isDone(s.id); }).length;
      return '<button type="button" class="lk-tile' + (lvOpen ? '' : ' lk-locked') + '" data-lk="course" data-c="' + k.id + '" data-lv="' + lv + '">' +
        '<span class="lk-tic" style="background:' + k.c + '">' + esc(k.icon) + '</span><span class="lk-tn">' + esc(k.name.replace('·바른 문장', '')) + '</span><span class="lk-ts">' + d + '/' + list.length + '단계</span></button>';
    }).join('') + '</div>';
    if(!lvOpen) h += '<p class="lk-note">' + ic(I.lock, 14) + ' ' + LV_NAMES[lv - 1] + ' 품사·형태소·문장성분 30단계 중 24단계를 끝내면 열려요.</p>';
    var qDone = 0, qLeft = 3;
    try{ var s = kqRead(Date.now()); qDone = 0; for(var i = 0; i < KQ_GOALS.length; i++) if(s.counts[i].length >= KQ_GOALS[i]) qDone++; qLeft = KQ_GOALS.length - qDone; }catch(e){}
    h += '<button type="button" class="lk-card lk-quest" data-act="winter-quest-open"><span class="lk-qic">' + ic(I.gift) + '</span>' +
      '<span class="lk-qt"><b>오늘의 퀘스트</b><span>' + (qLeft ? (qDone ? qDone + '개 끝, ' + qLeft + '개 남았어요' : qLeft + '개 남았어요') : '오늘 퀘스트를 다 끝냈어요!') + '</span></span>' + ic(I.chev, 20) + '</button>';
    h += '<div class="lk-more"><button type="button" class="btn ghost sm" data-act="open-mg" data-game="">미니게임</button>' +
      '<button type="button" class="btn ghost sm ' + (allOpen() ? 'on' : '') + '" data-act="toggle-allopen">' + (allOpen() ? '전체 열림: 켜짐' : '전체 열림: 꺼짐') + '</button></div>';
    h += '</div>';
    return h;
  }

  /* 내 버튼 누르기 */
  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('[data-lk]') : null;
    if(!t) return;
    var k = t.getAttribute('data-lk');
    if(k === 'lv'){
      homeLv = parseInt(t.getAttribute('data-lv'), 10) || 1;
      keepScroll = true; render(); return;
    }
    if(k === 'course'){
      var lv = parseInt(t.getAttribute('data-lv'), 10) || 1;
      if(!levelUnlocked(lv)){ try{ toast(LV_NAMES[lv - 1] + ' 핵심 30단계 중 24단계를 완료하거나 전체 열림을 켜 주세요'); }catch(e2){} return; }
      var c = t.getAttribute('data-c');
      store.set('kgchk_v3.v1.course', c);
      state.level = lv; state.topic = c; state.view = 'map'; state.sheet = null; state.coursePanel = false;
      keepScroll = false; try{ soundTick(); }catch(e3){} render(); return;
    }
  });

  /* ===== 지도 (시안 02) ===== */
  function mapBarLook(orig){
    var c = courseInfo(courseNow()), seq = courseSeq(c.id);
    var dn = seq.filter(function(s){ return isDone(s.id); }).length;
    var lv = state.level || 1;
    var html = '<div class="lk-mapbar">' +
      '<button type="button" class="lk-card lk-course" data-act="course-panel" aria-expanded="' + (!!state.coursePanel) + '"><span class="lk-cic" style="background:' + c.c + '">' + esc(c.icon) + '</span>' + esc(c.name.replace('·바른 문장', '')) + ' · ' + LV_NAMES[lv] + ic('<path d="M6 9l6 6 6-6"/>', 18) + '</button>' +
      '<span class="lk-card lk-xp">' + STAR + xp().toLocaleString('ko-KR') + '</span>' +
      '<button type="button" class="lk-card lk-qbtn" data-act="winter-quest-open" aria-label="오늘의 퀘스트">' + ic(I.gift) + '</button></div>';
    var cut = orig.indexOf('<div class="cpanel">');
    if(cut >= 0) html += orig.slice(cut);
    var core = readyStages(lv, c.id), cd = core.filter(function(s){ return isDone(s.id); }).length;
    var nxt = '';
    if(lv < 4){ var need = Math.ceil(levelStages(lv).filter(function(s){ return CORE3[s.topic]; }).length * 0.8) - levelCoreDone(lv); if(need > 0 && !levelUnlocked(lv + 1)) nxt = ' · 다음 수준까지 ' + need + '단계'; }
    html += '<p class="lk-maplbl">' + LV_NAMES[lv] + ' ' + core.length + '단계 중 ' + cd + '단계 완료' + nxt + ' · 전체 ' + dn + '/' + seq.length + '</p>';
    return html;
  }
  /* 지금 할 단계 아래에 말풍선 카드 */
  function mapNowCard(){
    if(!designOn() || state.view !== 'map') return;
    Array.prototype.forEach.call(document.querySelectorAll('#screen .pnode[data-id]'), function(b){
      var st = STAGE_BY_ID[parseInt(b.getAttribute('data-id'), 10)];
      if(st && st.sp){ b.classList.add('lk-sp'); var cap = b.closest('.pcell'); if(cap) cap.classList.add('lk-spcell'); }
    });
    var now = document.querySelector('#screen .pnode.now');
    if(!now || document.querySelector('#screen .lk-nowcard')) return;
    var id = parseInt(now.getAttribute('data-id'), 10), m = STAGE_BY_ID[id]; if(!m) return;
    var cell = now.closest('.pcell'); if(!cell) return;
    var n = m.topic === 'special' ? '' : stageNo(m);
    var cm = stageCountMeta(m), best = 0; try{ best = num(K.best(m.id, 1)); }catch(e){}
    var card = document.createElement('div');
    card.className = 'lk-card lk-nowcard';
    card.innerHTML = '<div class="lk-nc-t"><span class="lk-tag">' + (n ? LV_NAMES[m.level] + ' ' + n + '단계' : '스페셜') + '</span><p class="lk-nc-h">' + esc(m.title) + '</p><p class="lk-nc-s">' + tierOf(m.id) + '/' + cm.rMax + '회차 · ' + cm.total + '문항 · ' + (best ? '최고 ' + best + '%' : '최고 점수 없음') + '</p></div>' +
      '<button type="button" class="btn primary lk-nc-go" data-act="open-stage" data-id="' + m.id + '">시작</button>';
    cell.parentNode.insertBefore(card, cell.nextSibling);
  }

  function boot(){
    if(typeof window.courseBarHTML === 'function' && !window.courseBarHTML.__lk){
      var ob = window.courseBarHTML;
      var wb = function(){ var o = ob.apply(this, arguments); if(!designOn()) return o; try{ return mapBarLook(o); }catch(e){ return o; } };
      wb.__lk = true; window.courseBarHTML = wb;
    }
    if(typeof window.render === 'function' && !window.render.__lkAfter){
      var or = window.render;
      var wr = function(){ var r = or.apply(this, arguments); try{ mapNowCard(); }catch(e){} return r; };
      wr.__lkAfter = true; wr.__rdMotion = or.__rdMotion; window.render = wr;
    }
    if(typeof window.renderHome !== 'function' || window.renderHome.__lk) return;
    var orig = window.renderHome;
    var w = function(){ if(!designOn()) return orig.apply(this, arguments); try{ return renderHomeLook(); }catch(e){ try{ console.warn('look home', e); }catch(e2){} return orig.apply(this, arguments); } };
    w.__lk = true; window.renderHome = w;
    try{ if(state.view === 'home') render(); }catch(e){}
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
