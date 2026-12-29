/* 4차 베타(12-25): 28화면 디자인 시안(문법 앱 새 디자인 시안)대로 화면 모양을 새로 그림.
   채점·기록·문항·잠금 규칙은 원래 함수를 그대로 부르고, 보이는 HTML만 바꾼다.
   새 디자인을 끄면(설정) 예전 화면이 그대로 나온다. 라디오형은 손대지 않는다. */
(function(){
  'use strict';
  function designOn(){ try{ return localStorage.getItem('kgchk_v4.v1.rd.off') !== '1'; }catch(e){ return true; } }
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
    try{ var a = JSON.parse(localStorage.getItem('kgchk_v4.v1.avatar.v1') || 'null'); if(a && a.gender) g = a.gender; }catch(e){}
    return g;
  }
  function faceHTML(size){
    var g = myChar();
    if(window.V2Avatar && V2Avatar.hasSaved && V2Avatar.hasSaved()){
      try{ return '<span class="lk-face lk-face-av" style="width:' + size + 'px;height:' + size + 'px">' + V2Avatar.thumbHTML(0, 'joy') + '</span>'; }catch(e){}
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
      store.set('kgchk_v4.v1.course', c);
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

  /* ===== 오늘의 퀘스트 (시안 04) ===== */
  var Q_COL = ['#18B47B', '#6B5BEF', '#F0A41E'];
  var Q_ICO = ['<path d="M5 12.5l4.5 4.5L19 7.5"/>', '<path d="M4 6h16M4 12h16M4 18h10"/>', '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6L3.4 9.3l6-.7z"/>'];
  function renderQuestLook(){
    var now = Date.now(), s = kqRead(now), done = 0;
    for(var i = 0; i < KQ_GOALS.length; i++) if(s.counts[i].length >= KQ_GOALS[i]) done++;
    var d = new Date(now), nx = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 4, 0, 0); if(nx.getTime() <= now) nx = new Date(nx.getTime() + 86400000);
    var left = Math.max(0, Math.round((nx.getTime() - now) / 60000));
    var h = '<div class="wrap lk-quest-page">' +
      '<div class="lk-qhead"><button type="button" class="lk-ib lk-ib-plain" data-act="winter-quest-close" aria-label="돌아가기">' + ic('<path d="M15 5l-7 7 7 7"/>') + '</button><h1 id="kq-heading" tabindex="-1">오늘의 퀘스트</h1></div>' +
      '<div class="lk-qhero"><span class="lk-qhero-ic">' + ic(I.gift, 36) + '</span><div><p class="lk-qh1">' + KQ_GOALS.length + '개 중 ' + done + '개 끝!</p><p class="lk-qh2">끝낸 퀘스트만큼 XP를 더 받아요.<br>새벽 4시에 새로 시작해요.</p></div></div>' +
      '<div class="lk-qtime">' + ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 18) + '<span>남은 시간 ' + Math.floor(left / 60) + '시간 ' + (left % 60) + '분</span><span class="lk-qlive" id="kq-live" role="timer">' + esc(kqStatus(s, now)) + '</span></div>' +
      '<div class="lk-qlist">' + KQ_LABELS.map(function(name, i){
        var tot = KQ_GOALS[i], cur = Math.min(tot, s.counts[i].length), ok = cur >= tot;
        return '<div class="lk-card lk-qrow"><span class="lk-qri" style="background:' + Q_COL[i] + '">' + ic(Q_ICO[i], 24) + '</span>' +
          '<span class="lk-qrt"><b>' + esc(name) + '</b><span class="lk-qrp"><span class="lk-qrb"><i style="width:' + Math.round(cur * 100 / tot) + '%;background:' + Q_COL[i] + '"></i></span><span>' + cur + '/' + tot + '</span></span></span>' +
          '<span class="lk-qrx' + (ok ? ' ok' : '') + '">XP ×' + KQ_RATES[i] + '</span></div>';
      }).join('') + '</div>' +
      '<p class="lk-qnote">' + (s.pending ? '3배 선물이 예약됐어요. 다음 학습일에 앱을 다시 열면 시작돼요. ' : '') + '보상은 받은 뒤 10분 동안 정답·회차 완료 XP에 붙어요. 나의 XP ' + (xp() + s.extra) + ' (퀘스트 보너스 ' + s.extra + ')</p>' +
      '<button type="button" class="btn primary lk-qgo" data-act="winter-quest-close">퀘스트 하러 가기</button>' +
      '</div>';
    return '<div class="kq-page"><section class="kq-panel" data-kq-day="' + kqDay(now) + '" aria-labelledby="kq-heading">' + h + '</section></div>';
  }

  /* ===== 4지선다: 보기를 고른 뒤 확인을 눌러야 채점 (Nam 12-25 "시범처럼 바꾸기") ===== */
  var mcPass = false;
  function mcItem(){
    try{ var it = currentItem(); if(!it || last || state.view !== 'quiz') return null; if(it.type === 'dialog' || it.type === 'radio') return null; return it; }catch(e){ return null; }
  }
  function mcSetup(){
    if(!designOn() || !mcItem()) return;
    var opts = document.querySelector('#quizScreen .qcard .opts');
    if(!opts || opts.closest('#qAsk') || !opts.querySelector('.opt[data-act="answer"]:not([disabled])')) return;
    if(opts.parentNode.querySelector('.lk-mc-foot')) return;
    var f = document.createElement('div'); f.className = 'lk-mc-foot';
    f.innerHTML = '<button type="button" class="btn primary lk-mc-check" disabled>확인</button>';
    opts.parentNode.insertBefore(f, opts.nextSibling);
  }
  window.addEventListener('click', function(e){
    if(mcPass || !designOn()) return;
    var t = e.target && e.target.closest ? e.target.closest('#quizScreen .qcard .opts .opt[data-act="answer"], .lk-mc-check') : null;
    if(!t || !mcItem()) return;
    if(t.closest('#qAsk')) return;
    if(t.classList.contains('lk-mc-check')){
      e.preventDefault(); e.stopPropagation();
      var sel = document.querySelector('#quizScreen .qcard .opts .opt.lk-sel');
      if(!sel) return;
      mcPass = true; try{ sel.click(); } finally { mcPass = false; }
      return;
    }
    if(t.disabled) return;
    e.preventDefault(); e.stopPropagation();
    Array.prototype.forEach.call(document.querySelectorAll('#quizScreen .qcard .opts .opt.lk-sel'), function(o){ o.classList.remove('lk-sel'); o.removeAttribute('aria-pressed'); });
    t.classList.add('lk-sel'); t.setAttribute('aria-pressed', 'true');
    var b = document.querySelector('.lk-mc-check'); if(b) b.disabled = false;
    try{ if(typeof soundTick === 'function') soundTick(); }catch(e2){}
  }, true);

  /* ===== 문제 화면 위 줄 · 채점 판 · 결과 (시안 05~19, 20~21) ===== */
  var HEART_S = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 8 2.5c0 5.9-8 10.6-8 10.6z" fill="#E5484D"/></svg>';
  function quizPost(){
    if(!designOn() || state.view !== 'quiz' || !run) return;
    var qs = document.getElementById('quizScreen'); if(!qs || qs.getAttribute('data-lk')) return;
    var head = qs.querySelector('.qhead'), bar = document.getElementById('qBar');
    if(!head || !bar) return;
    qs.setAttribute('data-lk', '1');
    var back = head.querySelector('[data-act="quit"]');
    if(back) back.innerHTML = ic('<path d="M6 6l12 12M18 6L6 18"/>', 24);
    var meta = head.querySelector('.meta');
    head.insertBefore(bar, meta || null);
    var hc = document.getElementById('heartChip');
    if(hc){ var n = heartsNow(); var x = document.createElement('span'); x.className = 'lk-hn'; x.innerHTML = HEART_S + '<b>' + n + '</b>'; hc.insertBefore(x, hc.firstChild); }
    var g = document.createElement('button'); g.type = 'button'; g.className = 'lk-ib lk-ib-plain lk-qgear'; g.setAttribute('data-rd', 'settings'); g.setAttribute('aria-label', '설정'); g.innerHTML = ic(I.gear);
    head.appendChild(g);
    var m = STAGE_BY_ID[run.stageId], line = document.createElement('div'); line.className = 'lk-qline';
    var left = m ? (m.topic === 'special' ? esc(m.title) : esc(courseInfo(m.topic).name.replace('·바른 문장', '')) + ' · ' + LV_NAMES[m.level] + ' ' + stageNo(m) + '단계') + ' · ' + run.round + '회차' : '';
    line.innerHTML = '<span>' + left + '</span><span>' + Math.min(run.i + 1, run.len) + ' / ' + run.len + '</span>';
    head.parentNode.insertBefore(line, head.nextSibling);
    /* 채점 판 글씨 */
    var fb = qs.querySelector('.fb.fx-sheet') || qs.querySelector('.fb');
    if(fb && last){
      var ok = fb.classList.contains('correct');
      var t = fb.querySelector('.head .winter-sr-only'); if(t) t.textContent = ok ? '정답이에요!' : '아쉬워요';
      var gn = fb.querySelector('.head .gain');
      if(gn && ok && run.streak >= 2 && gn.textContent.indexOf('연속') < 0) gn.textContent += ' · ' + run.streak + '문제 연속 정답';
      var nx = fb.querySelector('.fb-next'); if(nx && nx.textContent.trim() === '다음') nx.textContent = '계속하기';
    }
  }
  function resultPost(){
    if(!designOn() || state.view !== 'result') return;
    var rc = document.querySelector('#screen .resultcard'); if(!rc || rc.getAttribute('data-lk')) return;
    rc.setAttribute('data-lk', '1');
    var pctEl = rc.querySelector('.rpct'), pct = pctEl ? parseInt(pctEl.textContent, 10) || 0 : 0;
    var por = rc.querySelector('.score-portrait, .winter-result-art, .kgav-result');
    var wrap = document.createElement('div'); wrap.className = 'lk-rport';
    if(por){ por.parentNode.insertBefore(wrap, por); wrap.appendChild(por); }
    else rc.insertBefore(wrap, rc.firstChild);
    var badge = document.createElement('span'); badge.className = 'lk-rscore'; badge.textContent = pct + '점'; wrap.appendChild(badge);
    var stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0, sh = '';
    for(var i = 0; i < 3; i++) sh += '<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.1l-5.7 3 1.2-6.3L2.9 9.4l6.3-.8z" fill="' + (i < stars ? '#FFC531' : '#E4E5EE') + '" stroke="' + (i < stars ? '#E0A100' : '#CFD1DD') + '" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    var st = document.createElement('div'); st.className = 'lk-rstars'; st.setAttribute('aria-label', '별 ' + stars + '개'); st.innerHTML = sh;
    wrap.parentNode.insertBefore(st, wrap.nextSibling);
  }

  /* ===== 학습 기록용 날짜별 기록 (시안 25: 요일별 푼 문제·공부한 날·과목별 정답률) — 12-25부터 새로 모음 ===== */
  var LOGK = 'kgchk_v4.v1.lk.log', lastGradeAt = 0;
  function dkey(t){ var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function logRead(){ try{ var o = JSON.parse(store.get(LOGK, '{}') || '{}'); if(!o || typeof o !== 'object') o = {}; o.days = o.days || {}; o.topics = o.topics || {}; o.since = o.since || dkey(Date.now()); return o; }catch(e){ return { days: {}, topics: {}, since: dkey(Date.now()) }; } }
  function logGrade(it, ok){
    if(!it) return;
    var o = logRead(), now = Date.now(), k = dkey(now), d = o.days[k]; if(!d || typeof d !== 'object') d = o.days[k] = { g: dayCount(d), s: 0, t: 0 }; if(d.g == null) d.g = 0; if(d.s == null) d.s = 0; if(d.t == null) d.t = 0;
    var m = run && STAGE_BY_ID[run.stageId], sp = (m && m.topic === 'special') || /^(dialog|radio|book|write)$/.test(it.type);
    if(sp) d.s++; else d.g++;
    var gap = lastGradeAt ? (now - lastGradeAt) / 1000 : 20; lastGradeAt = now;
    d.t += Math.max(5, Math.min(120, gap));
    var tp = m ? (m.topic === 'special' ? (m.slotTopic || '') : m.topic) : '';
    if(tp){ var a = o.topics[tp] || (o.topics[tp] = [0, 0]); if(ok) a[0]++; a[1]++; }
    var keys = Object.keys(o.days).sort(); while(keys.length > 140){ delete o.days[keys.shift()]; }
    try{ store.set(LOGK, JSON.stringify(o)); }catch(e){}
  }
  function dayCount(day){
    if(day == null) return 0;
    if(typeof day === 'number') return isFinite(day) && day > 0 ? day : 0;
    if(typeof day !== 'object') return 0;
    var g = Number(day.g || 0), s = Number(day.s || 0);
    if(g > 0 || s > 0) return g + s;
    var alt = day.count != null ? day.count : day.n != null ? day.n : day.total != null ? day.total : day.q != null ? day.q : 0;
    alt = Number(alt);
    return isFinite(alt) && alt > 0 ? alt : 0;
  }
  function heatLevel(q){
    q = Number(q) || 0;
    if(q <= 0) return 0;
    if(q >= 100) return 10;
    if(q >= 81) return 9;
    return Math.ceil(q / 10);
  }
  var HEAT_RANGES = ['0문제', '1~10문제', '11~20문제', '21~30문제', '31~40문제', '41~50문제', '51~60문제', '61~70문제', '71~80문제', '81~99문제', '100+문제'];
  function heatHTML(L, days, nowTs){
    var td = new Date(nowTs || Date.now());
    var tdMid = new Date(td.getFullYear(), td.getMonth(), td.getDate());
    var thisSun = new Date(tdMid.getFullYear(), tdMid.getMonth(), tdMid.getDate() - tdMid.getDay());
    var start = new Date(thisSun.getFullYear(), thisSun.getMonth(), thisSun.getDate() - 17 * 7);
    var dayMap = (L && L.days && typeof L.days === 'object') ? L.days : {};
    var cols = '';
    for(var w = 0; w < 18; w++){
      cols += '<div class="lk-hcol">';
      for(var dd = 0; dd < 7; dd++){
        var cd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + (w * 7 + dd));
        var k = dkey(cd.getTime());
        var future = cd.getTime() > tdMid.getTime();
        if(future){
          cols += '<i class="lk-h-1" aria-hidden="true"></i>';
        }else{
          var q = dayCount(dayMap[k]);
          var lv = heatLevel(q);
          var tip = k + ' · ' + q + '문제';
          cols += '<i class="lk-h' + lv + '" data-hd="' + k + '" data-hq="' + q + '" title="' + tip + '" aria-label="' + tip + '" role="button" tabindex="0"></i>';
        }
      }
      cols += '</div>';
    }
    var legend = '<div class="lk-heat-legend" aria-label="문제 수 농도 범례"><span>적음</span>';
    for(var li = 1; li <= 10; li++){
      legend += '<i class="lk-h' + li + '" title="' + HEAT_RANGES[li] + '"></i>';
    }
    legend += '<span>많음 (100+)</span></div>';
    return '<div class="lk-heat" role="group" aria-label="최근 18주 동안 공부한 날 기록, ' + (days || 0) + '일 연속">' + cols + '</div>' +
      legend +
      '<p class="lk-heat-tip" aria-live="polite">칸을 누르면 날짜별 문제 수를 볼 수 있어요.</p>';
  }
  function bindHeatTip(){
    if(document.__lkHeatBound) return;
    document.__lkHeatBound = true;
    document.addEventListener('click', function(e){
      var el = e.target && e.target.closest ? e.target.closest('.lk-heat i[data-hd]') : null;
      if(!el) return;
      var box = el.closest('.lk-rbox, .sk-card');
      if(!box) return;
      var prev = box.querySelector('.lk-heat i.lk-hsel');
      if(prev && prev !== el) prev.classList.remove('lk-hsel');
      el.classList.add('lk-hsel');
      var tip = box.querySelector('.lk-heat-tip');
      if(tip) tip.textContent = el.getAttribute('data-hd') + ' · ' + el.getAttribute('data-hq') + '문제';
    });
  }
  window.KGLook = { log: logRead, dkey: dkey, dayCount: dayCount, heatLevel: heatLevel, heatHTML: heatHTML };

  var renderHooked = false;
  function boot(){
    if(typeof window.renderWinterQuest === 'function' && !window.renderWinterQuest.__lk){
      var oq = window.renderWinterQuest;
      var wq = function(){ if(!designOn()) return oq.apply(this, arguments); try{ return renderQuestLook(); }catch(e){ return oq.apply(this, arguments); } };
      wq.__lk = true; window.renderWinterQuest = wq;
    }
    if(typeof window.courseBarHTML === 'function' && !window.courseBarHTML.__lk){
      var ob = window.courseBarHTML;
      var wb = function(){ var o = ob.apply(this, arguments); if(!designOn()) return o; try{ return mapBarLook(o); }catch(e){ return o; } };
      wb.__lk = true; window.courseBarHTML = wb;
    }
    if(typeof window.render === 'function' && !renderHooked){
      renderHooked = true;
      var or = window.render;
      var wr = function(){ var r = or.apply(this, arguments); try{ mapNowCard(); }catch(e){} try{ quizPost(); }catch(e){} try{ mcSetup(); }catch(e){} try{ resultPost(); }catch(e){} return r; };
      wr.__lkAfter = true; wr.__rdMotion = or.__rdMotion; window.render = wr;
    }
    if(typeof window.gradeItem === 'function' && !window.gradeItem.__lkLog){
      var og = window.gradeItem;
      var wg = function(it, ok){ var r = og.apply(this, arguments); try{ logGrade(it, ok); }catch(e){} return r; };
      wg.__lkLog = true; wg.__rdMotion = og.__rdMotion; wg.__rd = og.__rd; window.gradeItem = wg;
    }
    if(typeof window.renderHome !== 'function' || window.renderHome.__lk) return;
    var orig = window.renderHome;
    var w = function(){ if(!designOn()) return orig.apply(this, arguments); try{ return renderHomeLook(); }catch(e){ try{ console.warn('look home', e); }catch(e2){} return orig.apply(this, arguments); } };
    w.__lk = true; window.renderHome = w;
  }
  /* 원래 함수들은 이미 위에서 정의돼 있으므로 바로 감싼다(첫 화면 kgInit 전에) */
  bindHeatTip();
  boot();
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
})();
