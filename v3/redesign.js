/* 새 디자인 (2026-12-24): 아래 탭 막대, 설정 창, 학습 기록 판, 글자 크기·움직임 줄이기·진동.
   채점·기록·문항 동작은 바꾸지 않는다. 라디오형 화면은 예전 모습 그대로 둔다(남님 12-24 요청). */
(function(){
  'use strict';
  var P = 'kgchk_v3.v1.rd.';
  var mem = {};
  function get(k, d){ if(k in mem) return mem[k]; try{ var v = localStorage.getItem(P + k); return v === null ? d : v; }catch(e){ return d; } }
  function put(k, v){ mem[k] = v; try{ localStorage.setItem(P + k, v); }catch(e){} }
  var root = document.documentElement;

  /* 글꼴 */
  var fl = document.createElement('link');
  fl.rel = 'stylesheet';
  fl.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap';
  document.head.appendChild(fl);

  function designOn(){ return get('off', '0') !== '1'; }
  function applyPrefs(){
    var fs = get('fs', 'm');
    if(fs === 'm') root.removeAttribute('data-fs'); else root.setAttribute('data-fs', fs);
    if(get('calm', '0') === '1') root.setAttribute('data-calm', ''); else root.removeAttribute('data-calm');
  }

  var ICON = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    map: '<path d="M5 19c3 0 3-4 7-4s4 4 7 4"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="11" r="2.5"/><path d="M7 9.5v3M17 13.5v1"/>',
    game: '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r=".9" fill="currentColor"/><circle cx="17.5" cy="13.8" r=".9" fill="currentColor"/>',
    chart: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.5-4 4.3-5.5 7.5-5.5s6 1.5 7.5 5.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
  };
  function svg(n, s){ return '<svg width="' + (s || 24) + '" height="' + (s || 24) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; }

  /* 아래 탭 막대와 설정 단추 */
  var tabs = document.createElement('nav');
  tabs.className = 'rd-tabs';
  tabs.setAttribute('aria-label', '아래 탭');
  tabs.innerHTML =
    '<button type="button" data-act="go-home" data-rdtab="home">' + svg('home') + '<span>홈</span></button>' +
    '<button type="button" data-act="go-map-keep" data-rdtab="map">' + svg('map') + '<span>학습</span></button>' +
    '<button type="button" data-act="open-mg" data-game="" data-rdtab="game">' + svg('game') + '<span>게임</span></button>' +
    '<button type="button" data-rd="record" data-rdtab="record">' + svg('chart') + '<span>기록</span></button>' +
    '<button type="button" data-act="avatar-open" data-rdtab="me">' + svg('user') + '<span>나</span></button>';
  var gear = document.createElement('button');
  gear.type = 'button'; gear.className = 'rd-gear'; gear.setAttribute('data-rd', 'settings'); gear.setAttribute('aria-label', '설정');
  gear.innerHTML = svg('gear', 24);

  function isRadioNow(){
    try{ return state.view === 'quiz' && run && STAGE_BY_ID[run.stageId] && STAGE_BY_ID[run.stageId].sp === 'radio'; }catch(e){ return false; }
  }
  function sync(){
    var v = (window.state && state.view) || 'home';
    if(designOn() && !isRadioNow()) root.setAttribute('data-rd', ''); else root.removeAttribute('data-rd');
    var showTabs = (v === 'home' || v === 'map' || v === 'quest') && !(window.state && state.sheet);
    if(showTabs) root.setAttribute('data-tabs', ''); else root.removeAttribute('data-tabs');
    var cur = v === 'home' || v === 'quest' ? 'home' : v === 'map' ? 'map' : '';
    Array.prototype.forEach.call(tabs.querySelectorAll('button'), function(b){
      if(b.getAttribute('data-rdtab') === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }

  /* 진동: 채점할 때 한 번 짧게 */
  function hookGrade(){
    if(typeof window.gradeItem !== 'function' || window.gradeItem.__rd) return;
    var orig = window.gradeItem;
    var wrapped = function(it, ok){
      try{ if(get('vib', '1') === '1' && navigator.vibrate && !window.last){ var lv = (window.KGVib && window.KGVib.lv()) || 3, a = [30, 45, 60, 80, 110][lv - 1], w = [40, 55, 70, 90, 120][lv - 1]; navigator.vibrate(ok ? a : [w, 60, w]); } }catch(e){} /* 12-25: 진동 세기 5단계 */
      return orig.apply(this, arguments);
    };
    wrapped.__rd = true; wrapped.__lkLog = orig.__lkLog; wrapped.__rdMotion = orig.__rdMotion; wrapped.__lkAfter = orig.__lkAfter; /* 12-25: 기록이 두 번 쌓이지 않게 */
    window.gradeItem = wrapped;
  }
  function hookRender(){
    if(typeof window.render !== 'function' || window.render.__rd) return;
    var orig = window.render;
    var wrapped = function(){ var r = orig.apply(this, arguments); sync(); return r; };
    wrapped.__rd = true;
    window.render = wrapped;
  }

  /* 판(설정·기록) */
  var panel = null, opener = null;
  function closePanel(){
    if(!panel) return;
    panel.remove(); panel = null;
    document.removeEventListener('keydown', onKey);
    if(opener && opener.focus) try{ opener.focus(); }catch(e){}
  }
  function onKey(e){ if(e.key === 'Escape') closePanel(); }
  function openPanel(html, label){
    closePanel();
    opener = document.activeElement;
    panel = document.createElement('div');
    panel.className = 'rd-bg';
    panel.innerHTML = '<section class="rd-panel" role="dialog" aria-modal="true" aria-label="' + label + '">' + html + '</section>';
    document.body.appendChild(panel);
    document.addEventListener('keydown', onKey);
    var x = panel.querySelector('.rd-x'); if(x) x.focus();
  }
  function tog(key, on, label){
    return '<button type="button" class="rd-tog" role="switch" aria-label="' + label + '" aria-checked="' + (on ? 'true' : 'false') + '" data-rdset="' + key + '"><i></i></button>';
  }
  function row(t, sub, right){
    return '<div class="rd-row"><span class="rd-t"><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + right + '</div>';
  }
  function settingsHTML(){
    var fs = get('fs', 'm');
    var sound = typeof soundOn === 'function' ? soundOn() : true;
    var seg = '<div class="rd-seg" role="group" aria-label="글자 크기">' + [['s', '작게'], ['m', '보통'], ['l', '크게']].map(function(o){
      return '<button type="button" data-rdfs="' + o[0] + '" aria-pressed="' + (fs === o[0] ? 'true' : 'false') + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    return '<div class="rd-head"><h2>설정</h2><button type="button" class="rd-x" data-rd="close" aria-label="닫기">✕</button></div>' +
      '<p class="rd-lbl">소리와 진동</p><div class="rd-group">' +
        row('효과음', '맞히거나 틀리면 소리가 나요', tog('sound', sound, '효과음')) +
        row('진동', '휴대폰에서 채점할 때 짧게 울려요', tog('vib', get('vib', '1') === '1', '진동')) +
      '</div>' +
      '<p class="rd-lbl">화면</p><div class="rd-group">' +
        row('새 디자인', '끄면 예전 모습으로 돌아가요', tog('design', designOn(), '새 디자인')) +
        row('글자 크기', '', seg) +
        row('움직임 줄이기', '낱말 날아가기·숫자 올라가기 효과를 꺼요', tog('calm', get('calm', '0') === '1', '움직임 줄이기')) +
      '</div>' +
      '<p class="rd-lbl">기타</p><div class="rd-group">' +
        row('순위표', '', '<button type="button" class="rd-link" data-x="rank" data-rd="close">열기</button>') +
        row('의견 보내기', '', '<button type="button" class="rd-link" data-x="fb" data-rd="close">열기</button>') +
        row('<span class="rd-danger">기록 지우기</span>', '이 3차 베타의 점수와 진행 상황이 지워져요', '<button type="button" class="rd-link rd-danger" data-rd="reset">지우기</button>') +
      '</div>';
  }
  function num(k){ try{ var v = parseInt(store.get(k, '0'), 10); return isNaN(v) ? 0 : v; }catch(e){ return 0; } }
  function recordHTML(){
    var stages = (window.MF && MF.stages) || [];
    var done = 0;
    stages.forEach(function(s){ try{ if(tierOf(s.id) >= 1) done++; }catch(e){} });
    var xpv = 0; try{ xpv = xp(); }catch(e){}
    var days = 0; try{ days = streakDays(); }catch(e){}
    var best = 0; try{ best = num(K.bestStreak); }catch(e){}
    var rows = '';
    try{
      COURSES.forEach(function(c){
        var list = [];
        MF.levels.forEach(function(L){ stagesOf(L.id, c.id).forEach(function(s){ if(s.status === 'ready') list.push(s); }); });
        if(!list.length) return;
        var d = list.filter(function(s){ return tierOf(s.id) >= 1; }).length;
        var pct = Math.round(d * 100 / list.length);
        rows += '<div class="rd-crow"><span class="rd-cn">' + c.name + '</span><span class="rd-cb"><i style="width:' + pct + '%;background:' + c.c + '"></i></span><span class="rd-cv">' + d + '/' + list.length + '</span></div>';
      });
    }catch(e){}
    /* 12-25 시안대로: 이번 주 학습·푼 문제, 요일별 막대, 과목별 정답률, 공부한 날 */
    var extra = '';
    try{
      var L = window.KGLook ? KGLook.log() : null;
      if(L){
        var DAYN = ['일', '월', '화', '수', '목', '금', '토'], now = Date.now(), wk = [], tsec = 0, tq = 0, mx = 1;
        for(var i = 6; i >= 0; i--){ var t = now - i * 86400000, k = KGLook.dkey(t), d = L.days[k] || { g: 0, s: 0, t: 0 }; wk.push({ n: i === 0 ? '오늘' : DAYN[new Date(t).getDay()], g: d.g, s: d.s }); tsec += d.t || 0; tq += d.g + d.s; mx = Math.max(mx, d.g + d.s); }
        var hh = Math.floor(tsec / 3600), mm = Math.round((tsec % 3600) / 60);
        extra += '<div class="lk-rc2"><div class="lk-rcard"><span class="lk-rci" style="background:#E4F1FB;color:#1E6FA8">⏱</span><span><small>이번 주 학습</small><b>' + (hh ? hh + '시간 ' : '') + mm + '분</b></span></div>' +
          '<div class="lk-rcard"><span class="lk-rci" style="background:#EEEBFF;color:#4B3BC9">✎</span><span><small>이번 주 푼 문제</small><b>' + tq + '개</b></span></div></div>';
        extra += '<div class="lk-rbox"><div class="lk-rbh"><b>요일별 푼 문제</b><span><i style="background:#6B5BEF"></i>일반형<i style="background:#FFC531"></i>스페셜</span></div><div class="lk-rbars">' + wk.map(function(d){
          return '<div class="lk-rbar"><div class="lk-rcol">' + (d.g ? '<i style="height:' + Math.max(6, Math.round(d.g * 104 / mx)) + 'px;background:#6B5BEF"></i>' : '') + (d.s ? '<i style="height:' + Math.max(6, Math.round(d.s * 104 / mx)) + 'px;background:#FFC531"></i>' : '') + '</div><span' + (d.n === '오늘' ? ' class="on"' : '') + '>' + d.n + '</span></div>';
        }).join('') + '</div></div>';
        var trows = '';
        COURSES.forEach(function(c){ var a = L.topics[c.id]; if(!a || !a[1]) return; var pc = Math.round(a[0] * 100 / a[1]); trows += '<div class="lk-racc"><span>' + c.name.replace('·바른 문장', '') + '</span><span class="lk-rab"><i style="width:' + pc + '%;background:' + c.c + '"></i></span><b>' + pc + '%</b></div>'; });
        extra += '<div class="lk-rbox"><b>과목별 정답률</b>' + (trows ? '<div class="lk-raccs">' + trows + '</div>' : '<p class="lk-rnone">문제를 풀면 과목마다 정답률이 쌓여요.</p>') + '</div>';
        var cells = '', start = new Date(now - 125 * 86400000); start = new Date(start.getFullYear(), start.getMonth(), start.getDate() - start.getDay());
        for(var w = 0; w < 18; w++){ cells += '<div class="lk-hcol">'; for(var dd = 0; dd < 7; dd++){ var tt = start.getTime() + (w * 7 + dd) * 86400000; var day = L.days[KGLook.dkey(tt)], q = day ? day.g + day.s : 0; var lv = tt > now ? -1 : q >= 30 ? 3 : q >= 10 ? 2 : q > 0 ? 1 : 0; cells += '<i class="lk-h' + lv + '"></i>'; } cells += '</div>'; }
        extra += '<div class="lk-rbox"><div class="lk-rbh"><b>공부한 날</b><span>최근 18주 · ' + days + '일 연속</span></div><div class="lk-heat">' + cells + '</div>' +
          '<p class="lk-rnone">날짜별 기록은 ' + L.since.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$2월 $3일') + '부터 모으고 있어요.</p></div>';
      }
    }catch(e){}
    return '<div class="rd-head"><h2>학습 기록</h2><button type="button" class="rd-link lk-rrank" data-x="rank" data-rd="close">🏆 순위표</button><button type="button" class="rd-x" data-rd="close" aria-label="닫기">✕</button></div>' + extra +
      '<div class="rd-stats" style="margin-top:12px">' +
        '<div class="rd-stat"><small>모은 XP</small><b style="color:#9D6700">' + xpv + '</b></div>' +
        '<div class="rd-stat"><small>끝낸 단계</small><b style="color:#4B3BC9">' + done + '</b></div>' +
        '<div class="rd-stat"><small>연속 학습</small><b style="color:#C9661A">' + days + '일</b></div>' +
      '</div>' +
      '<p class="rd-lbl">과목별로 끝낸 단계</p><div class="rd-group">' + rows + '</div>' +
      '<p class="rd-lbl">최고 연속 정답</p><div class="rd-group">' + row(best + '문제', '한 번도 틀리지 않고 이어서 맞힌 가장 긴 기록', '') + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:16px"><button type="button" class="btn ghost" data-x="rank" data-rd="close">순위표 보기</button></div>';
  }

  function resetAll(){
    if(!window.confirm('이 3차 베타의 점수와 진행 상황을 모두 지울까요? 2차 베타·v2 기록은 그대로예요.')) return;
    try{
      var keys = [];
      for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(k && k.indexOf('kgchk_v3.v1.') === 0 && k.indexOf(P) !== 0) keys.push(k); }
      keys.forEach(function(k){ localStorage.removeItem(k); });
    }catch(e){}
    location.reload();
  }

  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('[data-rd],[data-rdset],[data-rdfs]') : null;
    if(!t) return;
    if(panel && e.target === panel){ closePanel(); return; }
    var a = t.getAttribute('data-rd');
    if(a === 'settings'){ openPanel(settingsHTML(), '설정'); return; }
    if(a === 'record'){ openPanel(recordHTML(), '학습 기록'); return; }
    if(a === 'close'){ closePanel(); return; }
    if(a === 'reset'){ resetAll(); return; }
    var s = t.getAttribute('data-rdset');
    if(s){
      var on = t.getAttribute('aria-checked') !== 'true';
      if(s === 'sound'){ try{ store.set(K.sound, on ? '1' : '0'); }catch(err){} }
      else if(s === 'vib') put('vib', on ? '1' : '0');
      else if(s === 'design') put('off', on ? '0' : '1');
      else if(s === 'calm') put('calm', on ? '1' : '0');
      t.setAttribute('aria-checked', on ? 'true' : 'false');
      applyPrefs(); sync();
      if(s === 'sound' && typeof window.render === 'function'){ try{ keepScroll = true; }catch(err){} window.render(); }
      return;
    }
    var f = t.getAttribute('data-rdfs');
    if(f){
      put('fs', f); applyPrefs();
      Array.prototype.forEach.call(panel.querySelectorAll('[data-rdfs]'), function(b){ b.setAttribute('aria-pressed', b === t ? 'true' : 'false'); });
    }
  });
  document.addEventListener('click', function(e){ if(panel && e.target === panel) closePanel(); }, true);

  function boot(){
    applyPrefs();
    if(!tabs.parentNode) document.body.appendChild(tabs);
    if(!gear.parentNode) document.body.appendChild(gear);
    hookRender(); hookGrade(); sync();
  }
  applyPrefs();
  if(designOn()) root.setAttribute('data-rd', '');
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.addEventListener('load', function(){ hookRender(); hookGrade(); sync(); });
})();
