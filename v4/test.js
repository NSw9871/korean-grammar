/* 4차 베타 검수용 테스트 화면: 주소 끝에 ?test 를 붙이면 열린다 (예: /v4/?test)
   문항 종류마다 한 문항씩 바로 풀어 볼 수 있다. 문항은 기존 데이터에서 골라 쓰고 데이터 파일은 바꾸지 않는다.
   테스트 중에는 점수·하트·XP·진행 기록을 기기에 저장하지 않는다(메모리에만 두고, 새로고침하면 사라짐). */
(function(){
  if(!/[?&]test\b/.test(location.search)) return;
  var LIST = [
    { t: '4지선다', stage: 1701, id: '1701q2' },
    { t: 'O / X', stage: 1101, id: '1101q2' },
    { t: '빈칸 채우기', stage: 1101, id: '1101q8' },
    { t: '카드 배열', stage: 1101, id: '1101q4' },
    { t: '짝짓기', stage: 1101, id: '1101q5' },
    { t: '카드 더미', stage: 1102, id: '1102q3' },
    { t: '중세 국어 (4지선다)', stage: 1801, id: '1801q2' },
    { t: '대화형', stage: 1191, id: '1901q1' },
    { t: '책 읽기형', stage: 1193, id: '1903q1' },
    { t: '어휘형', stage: 1494, id: '1494q1' }
  ];
  /* 기록을 기기에 남기지 않기 */
  var mem = {};
  function isolate(){
    if(!window.store || window.store.__test) return;
    var orig = window.store;
    window.store = {
      __test: true,
      get: function(k, d){ if(Object.prototype.hasOwnProperty.call(mem, k)) return mem[k] === null ? (d === undefined ? null : d) : mem[k]; return orig.get(k, d); },
      set: function(k, v){ mem[k] = String(v); },
      del: function(k){ mem[k] = null; }
    };
    try{ store = window.store; }catch(e){}
    mem['kgchk_v4.v1.hearts'] = '5'; mem['kgchk_v4.v1.heartTs'] = null;
  }
  function findItem(st, id){
    var arrs = [st.items, st.silver, st.gold];
    for(var a = 0; a < arrs.length; a++) for(var i = 0; i < (arrs[a] || []).length; i++) if(String(arrs[a][i].id) === id) return arrs[a][i];
    return null;
  }
  function play(n){
    var row = LIST[n];
    ensureStage(row.stage, function(err, st){
      if(err || !st){ toast('문항을 불러오지 못했어요'); return; }
      var it = findItem(st, row.id);
      if(!it){ toast('문항을 찾지 못했어요: ' + row.id); return; }
      mem['kgchk_v4.v1.hearts'] = '5'; mem['kgchk_v4.v1.heartTs'] = null;
      /* 실제 풀이처럼 보기 순서를 섞어서 보여 줌 (정답이 늘 1번에 보이지 않게) */
      try{ if(window.KGV2_QUIZ_ORDER){ var pl = KGV2_QUIZ_ORDER.prepare([it], row.stage, null); if(pl && pl.rows && pl.rows[0]) it = pl.rows[0]; } }catch(e){}
      var items = {}; items[it.id] = it;
      run = { stageId: row.stage, round: 1, ids: [it.id], items: items, startedAt: Date.now(), len: 1, i: 0, hits: [], picks: {}, correct: 0, streak: 0, gain: 0, draft: newDraft(it), reason: null, test: n };
      last = null; state.sheet = null; state.view = 'quiz';
      var m = STAGE_BY_ID[row.stage]; state.resultCtx = { level: m.level, topic: m.topic };
      try{ radioStopAudio(); radio.playing = false; }catch(e){}
      hidePanel(); keepScroll = false; render(); window.scrollTo(0, 0);
    });
  }
  var panel, fab;
  function build(){
    panel = document.createElement('div');
    panel.className = 'tt-bg';
    panel.innerHTML = '<section class="tt-panel" role="dialog" aria-label="문항 종류별 테스트">' +
      '<h2>문항 종류별 테스트</h2>' +
      '<p class="tt-note">종류마다 한 문항씩 풀어 볼 수 있어요. 여기서 푼 점수·하트·기록은 저장되지 않아요.</p>' +
      '<div class="tt-list">' + LIST.map(function(r, i){
        return '<button type="button" class="tt-row" data-tt="' + i + '"><b>' + r.t + '</b><small>' + r.stage + ' · ' + r.id + '</small><span>풀기</span></button>';
      }).join('') + '</div>' +
      '<p class="tt-note">라디오형은 지금 데이터에 문항이 없어서 빠져 있어요.</p>' +
      '<button type="button" class="tt-close" data-tt="close">닫고 앱 보기</button>' +
    '</section>';
    document.body.appendChild(panel);
    fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'tt-fab'; fab.textContent = '테스트 목록';
    document.body.appendChild(fab);
    panel.addEventListener('click', function(e){
      var b = e.target.closest('[data-tt]'); if(!b) return;
      var v = b.getAttribute('data-tt');
      if(v === 'close') hidePanel(); else play(+v);
    });
    fab.addEventListener('click', showPanel);
  }
  function showPanel(){ panel.style.display = 'flex'; fab.style.display = 'none'; }
  function hidePanel(){ panel.style.display = 'none'; fab.style.display = 'block'; }
  function boot(){
    isolate();
    var css = document.createElement('style');
    css.textContent =
      '.tt-bg{position:fixed;inset:0;z-index:90;background:rgba(24,24,40,.45);display:flex;align-items:flex-end;justify-content:center}' +
      '.tt-panel{width:100%;max-width:560px;max-height:92vh;overflow-y:auto;background:#F4F5F9;border-radius:28px 28px 0 0;padding:20px 18px 24px;font-family:"Noto Sans KR",sans-serif;color:#1E2030}' +
      '.tt-panel h2{margin:0 0 4px;font-size:22px;font-weight:900}' +
      '.tt-note{margin:4px 2px 12px;font-size:13px;color:#5F6375}' +
      '.tt-list{display:grid;gap:8px}' +
      '.tt-row{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;padding:10px 14px;border:0;border-radius:16px;background:#fff;box-shadow:0 3px 0 #E3E0F7;font:inherit;text-align:left;cursor:pointer}' +
      '.tt-row b{font-size:16px;font-weight:700}.tt-row small{flex:1;color:#8A8DA0;font-size:12px}.tt-row span{color:#5B4BE0;font-weight:900;font-size:14px}' +
      '.tt-close{margin-top:12px;width:100%;min-height:50px;border:0;border-radius:16px;background:#6B5BEF;color:#fff;font:inherit;font-weight:900;box-shadow:0 4px 0 #4F3FD0;cursor:pointer}' +
      '.tt-fab{position:fixed;left:12px;bottom:96px;z-index:89;display:none;border:0;border-radius:99px;padding:10px 16px;background:#FFC531;color:#5A3D00;font:900 14px "Noto Sans KR",sans-serif;box-shadow:0 4px 0 #E0A100;cursor:pointer}';
    document.head.appendChild(css);
    build(); showPanel();
    /* ?test=단계:문항 으로 열면 그 문항을 바로 연다 (예: ?test=1902:1902g4) */
    var mm = /[?&]test=(\d+):([\w]+)/.exec(location.search);
    if(mm){ LIST.push({ t: '지정 문항', stage: +mm[1], id: mm[2] }); play(LIST.length - 1); }
    var bar = document.querySelector('#chkbar span'); if(bar) bar.textContent = '🧪 4차 베타 · 문항 종류별 테스트 (기록 저장 안 함)';
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 0); }); else setTimeout(boot, 0);
})();
