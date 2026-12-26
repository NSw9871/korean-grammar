/* 4차 베타(3차 베타 back.js와 같음, 상점·변경 기록 창 더함) — 휴대폰의 '뒤로 가기'(옆으로 밀기, 뒤로 단추)로 앱이 꺼지지 않고 한 화면씩 뒤로 (Nam 12-26)
   방법: 주소 기록에 '지킴' 한 칸을 넣어 두고, 뒤로 가기가 오면(popstate) 지금 보이는 화면에서 한 단계 물러난 뒤 지킴 칸을 다시 넣는다.
   물러나는 차례: 덮개(안내 창·캐릭터·온라인·점검 창) → 미니게임 → 아래에서 올라온 시트 → 설정 같은 쪽 화면 → 문제 풀이(그만두기와 같음)
   → 결과 화면(지도로) → 지도·퀘스트(홈으로) → 홈. 홈에서는 '한 번 더 밀면 앱이 닫혀요'를 보여 주고, 2.5초 안에 또 밀면 닫힘.
   기록·채점·잠금은 건드리지 않고, 화면에 이미 있는 단추를 대신 눌러 준다. */
(function(){
  if(window.__kgBack) return; window.__kgBack = true;
  var GUARD = { kgBack: 1 }, exitAt = 0;
  function q(sel){ return document.querySelector(sel); }
  function click(el){ if(!el) return false; try{ el.click(); return true; }catch(e){ return false; } }
  function toast(msg){ try{ if(window.toast) window.toast(msg); }catch(e){} }
  function arm(){ try{ if(history.state && history.state.kgBack === 1) return; history.pushState(GUARD, '', location.href); }catch(e){} } /* 제미나이 22회차 [1]: 이미 지킴 칸 위면 또 넣지 않음(칸이 쌓이지 않게) */
  var quitAt = 0;

  function goBack(){
    var st = window.state || {}, SK = (window.KGSkin && KGSkin.SK) || {};
    /* 1. 덮개 */
    var ovs = document.querySelectorAll('.skx-ov');
    if(ovs.length){ var o = ovs[ovs.length - 1]; if(o.__skxClose){ o.__skxClose(); return true; } o.remove(); return true; }
    var kgc = document.getElementById('kgc-ov'); if(kgc){ if(click(kgc.querySelector('[data-kgc="close"]'))) return true; kgc.remove(); return true; }
    var av = q('dialog.kgav-dialog[open]'); if(av){ if(click(av.querySelector('[data-av-act="avatar-close"],[data-act="avatar-close"]'))) return true; try{ av.close(); return true; }catch(e){} }
    var shop = q('#kgs-root dialog[open]'); if(shop){ if(click(shop.querySelector('[data-kgs="close"]'))) return true; try{ shop.close(); return true; }catch(e){} }
    var kcl = document.getElementById('kcl-ov'); if(kcl && !kcl.hidden){ if(click(kcl.querySelector('[data-kcl="close"]'))) return true; kcl.hidden = true; return true; }
    var ko = document.getElementById('kgo-ov'); if(ko && !ko.hidden){ if(click(ko.querySelector('[data-kgo="back"]'))) return true; ko.hidden = true; return true; }
    /* 2. 미니게임 */
    var mg = document.getElementById('mg2');
    if(mg && !mg.hidden){
      var sheetQuit = mg.querySelector('.m2-veil [data-m2="quit"]'), inGame = mg.querySelector('.m2-quitbtn'), hub = mg.querySelector('[data-m2="close"]');
      if(click(sheetQuit) || click(inGame) || click(hub)) return true;
      try{ window.MG2 && MG2.close(); return true; }catch(e){}
    }
    /* 3. 아래에서 올라온 시트(과목 고르기, 힌트 등) */
    if(SK.sheet || st.sheet || q('#sk .sk-sheet')){ if(click(q('#sk [data-sk="close"]') || q('[data-act="close-sheet"]'))) return true; }
    /* 4. 쪽 화면(설정·게임·기록 등) */
    if(SK.page){
      var pc = q('#sk [data-sk="page-close"]');
      if(pc && click(pc)) return true;
      return click(q('#sk [data-sk="tab"][data-to="' + (st.view === 'map' ? 'map' : 'home') + '"]')) || click(q('#sk [data-sk="tab"][data-to="home"]'));
    }
    /* 4-1. 채점 뒤 해설이 펼쳐져 있으면 해설만 접음(Nam 12-26: 해설을 닫으려고 밀었는데 문제에서 나가짐) */
    if(st.view === 'quiz' && window.last && last.showExp){ if(click(q('#sk [data-act="hide-exp"]') || q('[data-act="hide-exp"]'))) return true; }
    /* 5. 문제 풀이 — 그만두기 단추와 같음 */
    /* 제미나이 22회차 [4]: 가장자리를 잘못 밀어 회차가 끝나지 않게, 문제 풀이 중에는 2.5초 안에 한 번 더 밀어야 그만둠 */
    if(st.view === 'quiz'){ var nq = Date.now(); if(!(quitAt && nq - quitAt < 2500)){ quitAt = nq; toast('한 번 더 밀면 문제 풀기를 그만둬요'); return true; } quitAt = 0; if(click(q('#sk [data-act="quit"]') || q('[data-act="quit"]'))) return true; } else { quitAt = 0; } /* 제미나이 32회차 [낮음]: 퀴즈 화면을 벗어나면 두 번 밀기 기록 초기화 */
    /* 6. 결과 화면 → 지도 */
    if(st.view === 'result'){ if(click(q('[data-act="go-map-keep"]'))) return true; }
    /* 7. 지도·퀘스트 → 홈 */
    if(st.view && st.view !== 'home'){ if(click(q('#sk [data-sk="tab"][data-to="home"]') || q('[data-act="go-home"]'))) return true; }
    return false;
  }

  /* 크롬은 사람이 화면을 만지지 않고 넣은 기록 칸을 뒤로 가기 때 건너뛸 수 있어서, 뒤로 가기를 처리한 뒤
     다음에 화면을 만질 때 지킴 칸을 한 번 더 넣는다(칸이 여러 개 쌓여도 홈에서 닫힐 때 모두 지나감). */
  var needTouch = true;
  window.addEventListener('popstate', function(){
    var handled = false;
    try{ handled = goBack(); }catch(e){ handled = false; }
    if(handled){ exitAt = 0; arm(); needTouch = true; return; }
    var now = Date.now();
    if(exitAt && now - exitAt < 2500){ try{ history.back(); }catch(e){} return; } /* 홈: 두 번째 밀기는 닫힘 */
    exitAt = now; toast('한 번 더 밀면 앱이 닫혀요'); arm(); needTouch = true;
  });
  ['pointerdown', 'keydown', 'touchstart'].forEach(function(t){
    document.addEventListener(t, function(){ if(needTouch){ needTouch = false; arm(); } }, true);
  });
})();
