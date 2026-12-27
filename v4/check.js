/* 4차 베타 전용 점검 도구 (2026-12-25)
   - 평소에는 배포판과 같은 모습: 위쪽 점검 막대 없음, 설정의 '새 디자인'·'모든 단계 바로 열기'·'기록 지우기' 줄 없음, 주소 뒤 점검 매개변수 무시.
   - 홈과 학습 지도(링크를 열면 나오는 첫 화면) 맨 위에 점검 막대가 늘 붙어 있다: 한 줄이고 옆으로 밀면 나머지 단추가 나온다. 모두 열기, 하트 채우기, 더 보기, 단계 번호 열기, 예전 디자인, 기록 지우기(점검 모드에서는 '점검 기록 비우기').
   - '모두 열기'를 켠 동안이 점검 모드다. 이때 XP·하트·단계·다이아·상점·테마·캐릭터는 원래 기록이 아니라 점검용 칸(kgchk_v4.check.v1)에만 적히고,
     새로 고쳐도 남아 있다가 점검을 끄면 지워져 원래 기록으로 돌아온다. 순위표·계정 저장·대결도 멈춘다(online.js·duel.js가 window.KGCHK를 본다).
   - '점검용' 단추를 누르면 점검 창이 열린다: 모든 단계·미니게임 모두 열기(켜고 끄기), 하트 채우기, 단계 번호로 바로 열기, 예전 디자인으로 보기, 4차 베타 기록 지우기.
   - 배포판(app/)에는 이 파일이 들어가지 않는다(build_app.py가 뺀다). kgInit()보다 먼저 불러온다. */
(function(){
  var P = 'kgchk_v4.v1.', KEY_OPEN = P + 'allopen';
  var SP = window.Storage && Storage.prototype, rawGet = SP.getItem, rawSet = SP.setItem, rawDel = SP.removeItem, BOX = 'kgchk_v4.check.v1';
  function get(k){ try{ return rawGet.call(localStorage, k); }catch(e){ return null; } }
  function set(k, v){ try{ rawSet.call(localStorage, k, v); }catch(e){} }
  function rm(k){ try{ rawDel.call(localStorage, k); }catch(e){} }
  function on(){ return get(KEY_OPEN) === '1'; }
  var PARAMS = ['allopen', 'stage', 'level', 'topic', 'view', 'mgall', 'skin', 'test'];
  /* 0) 점검 모드: 학습 기록을 읽고 쓰는 길을 점검용 칸으로 돌린다. 소리·글자 크기 같은 설정(rd.*, sound)과 점검 스위치는 그대로 둔다. */
  var CHK = on();
  if(CHK){
    window.KGCHK = true;
    var bx = {}; try{ bx = JSON.parse(get(BOX) || '{}') || {}; }catch(e){}
    var mine = function(st, k){ k = String(k); return st === window.localStorage && k.indexOf(P) === 0 && !/^(rd\..*|sound|allopen)$/.test(k.slice(P.length)); };
    var keep = function(){ if(bx) set(BOX, JSON.stringify(bx)); };
    var has = function(k){ return Object.prototype.hasOwnProperty.call(bx, k); };
    SP.getItem = function(k){ if(mine(this, k) && has(String(k))) return bx[k]; return rawGet.call(this, k); };
    SP.setItem = function(k, v){ if(mine(this, k)){ bx[k] = String(v); keep(); return; } rawSet.call(this, k, v); };
    SP.removeItem = function(k){ if(mine(this, k)){ bx[k] = null; keep(); return; } rawDel.call(this, k); };
    /* 열쇠를 차례로 훑는 코드(계정 저장, 기록 지우기)도 점검용 칸을 보게 한다. sessionStorage는 그대로 둔다.
       localStorage['열쇠']나 Object.keys(localStorage)는 돌릴 수 없으므로 앱에서는 쓰지 않는다(전수 확인함). */
    var rawKey = SP.key, rawLen = Object.getOwnPropertyDescriptor(SP, 'length'), rawClear = SP.clear;
    var names = function(){
      var st = window.localStorage, out = [], n = rawLen.get.call(st), i, k;
      for(i = 0; i < n; i++){ k = rawKey.call(st, i); if(k !== BOX && !(mine(st, k) && has(k))) out.push(k); }
      Object.keys(bx).forEach(function(q){ if(bx[q] !== null) out.push(q); }); return out;
    };
    SP.key = function(i){ if(this !== window.localStorage) return rawKey.call(this, i); var a = names(); i = i >>> 0; return i < a.length ? a[i] : null; };
    Object.defineProperty(SP, 'length', { configurable: true, enumerable: rawLen.enumerable, get: function(){ return this === window.localStorage ? names().length : rawLen.get.call(this); } });
    SP.clear = function(){ if(this !== window.localStorage){ rawClear.call(this); return; } names().forEach(function(k){ if(mine(window.localStorage, k)) bx[k] = null; }); keep(); };
  } else rm(BOX);
  /* 1) 점검을 켜지 않았으면 주소 뒤 점검 매개변수를 지운다(배포판처럼). 켰으면 미니게임도 모두 열리게 ?mgall을 붙인다. */
  try{
    var u = new URL(location.href), ch = false;
    if(!on()){ PARAMS.forEach(function(p){ if(u.searchParams.has(p)){ u.searchParams.delete(p); ch = true; } }); }
    else if(!u.searchParams.has('mgall')){ u.searchParams.set('mgall', ''); ch = true; }
    if(ch){ var qstr = u.searchParams.toString().replace(/%3A/gi, ':'); history.replaceState(history.state, '', u.pathname + (qstr ? '?' + qstr.replace(/(^|&)mgall=(&|$)/, '$1mgall$2') : '') + u.hash); }
  }catch(e){}
  /* '새 디자인' 끄기가 남아 있으면 되돌린다(점검 창의 '예전 디자인으로 보기'는 주소로만 연다) */
  if(get(P + 'rd.off') === '1') set(P + 'rd.off', '0');

  var css = document.createElement('style');
  css.textContent = '#sk [data-act="toggle-allopen"],#screen [data-act="toggle-allopen"]{display:none!important}' +
    '#kgc-top{position:sticky;top:0;z-index:31;box-sizing:border-box;width:100%;max-width:480px;margin:0 auto;background:#fff;border-bottom:2px solid #22303c}#kgc-top[hidden]{display:none}' +
    '#kgc-top>div{display:flex;gap:6px;padding:7px 10px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;-webkit-overflow-scrolling:touch}#kgc-top>div::-webkit-scrollbar{display:none}#kgc-top button,#kgc-top a,#kgc-top input{box-sizing:border-box;flex:none;height:40px;padding:0 12px;border-radius:12px;font:700 13px/1 system-ui,sans-serif;white-space:nowrap}' +
    '#kgc-top button,#kgc-top a{border:1.5px solid #22303c;background:#fff;color:#22303c;cursor:pointer}#kgc-top a{display:inline-flex;align-items:center;text-decoration:none}#kgc-top button.on{background:#22303c;color:#FFD24A}#kgc-top button.dan{border-color:#C9383D;color:#B42C31}' +
    '#kgc-top input{width:92px;padding:0 6px;border:1.5px solid #8b92a0;background:#fff;color:#1d2430;font-size:16px;text-align:center}' +
    'html[data-theme="dark"] #kgc-top{background:#20232F;border-color:#8B8FA6}html[data-theme="dark"] #kgc-top button:not(.on):not(.dan),html[data-theme="dark"] #kgc-top a{background:#2C3040;color:#ECEDF5;border-color:#8B8FA6}html[data-theme="dark"] #kgc-top button.dan{background:#2C3040;color:#FF9EA1}html[data-theme="dark"] #kgc-top button.on{background:#FFD24A;color:#22303c}' +
    '.kgc-btn{font:700 13px/1 system-ui,sans-serif;border:1.5px solid #22303c;border-radius:99px;padding:7px 12px;background:#fff;color:#22303c;cursor:pointer}' +
    '.kgc-btn.on{background:#22303c;color:#FFD24A}' +
    '#kgc-ov{position:fixed;inset:0;z-index:60;background:rgba(15,20,30,.45);display:flex;align-items:flex-end;justify-content:center}' +
    '#kgc-ov .kgc-sheet{width:100%;max-width:480px;background:#fff;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font:15px/1.5 system-ui,sans-serif;color:#1d2430}' +
    '#kgc-ov h2{font-size:18px;font-weight:900;margin:0 0 4px}#kgc-ov .kgc-sub{font-size:13px;color:#6b7280;margin:0 0 12px}' +
    '#kgc-ov .kgc-note{margin:0 0 8px;font-size:13px;font-weight:600;color:#5a4a00;background:#FFF4CC;border-radius:8px;padding:6px 10px}' +
    '#kgc-ov .kgc-sheet{max-height:88dvh;overflow-y:auto;box-sizing:border-box}#kgc-ov .kgc-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #eef0f4}' +
    '#kgc-ov .kgc-row span{flex:1}#kgc-ov .kgc-row small{display:block;color:#6b7280;font-size:12.5px}' +
    '#kgc-ov button{font:700 14px/1 system-ui,sans-serif;border:0;border-radius:12px;min-height:40px;white-space:nowrap;padding:10px 14px;background:#eef0f6;color:#22303c;cursor:pointer}' +
    '#kgc-ov button.pri,#kgc-ov a.kgc-link.pri{background:#22303c;color:#FFD24A}#kgc-ov button.dan{background:#FDECEC;color:#C9383D}' +
    '#kgc-ov a.kgc-link{display:inline-flex;align-items:center;justify-content:center;font:700 14px/1 system-ui,sans-serif;border:0;border-radius:12px;min-height:40px;white-space:nowrap;padding:10px 14px;background:#eef0f6;color:#22303c;text-decoration:none;cursor:pointer}' +
    '#kgc-ov .kgc-links{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}' +
    '#kgc-ov input{font:15px system-ui,sans-serif;width:7.5em;border:1.5px solid #d6d9e0;border-radius:10px;padding:8px}';
  document.head.appendChild(css);

  var RESET = CHK ? '점검 기록 비우기' : '기록 지우기';
  var FEEDBACK_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1rIhW2rMC2Xz8wJFP3uTfKsvQTWPwGL3QK_9qXuwbmTM/edit';
  var FEEDBACK_FORM_RES_URL = 'https://docs.google.com/forms/d/1UO0uqYKS3NT-ixaiIlTVcS0HsvBvhlC0WjrjerQymyQ/edit#responses';
  /* 막대와 점검 창이 같이 쓰는 동작 */
  function doit(a, inputId){
    var u = location.pathname;
    if(a === 'sheet') sheet();
    else if(a === 'open'){ var was = on(); if(was) rm(BOX); set(KEY_OPEN, was ? '0' : '1'); location.replace(u + (was ? '' : '?mgall')); }
    else if(a === 'heart'){ localStorage.setItem(P + 'hearts', String(window.HEART_MAX || 5)); localStorage.removeItem(P + 'heartTs'); location.reload(); }
    else if(a === 'dia'){ try{ KGShop.grant(500); KGShop.say('점검용 다이아 500개를 받았어요.'); sheet(); }catch(e){} }
    else if(a === 'go'){
      var n = Number((document.getElementById(inputId) || {}).value), ok = Number.isInteger(n) && n > 0 && typeof STAGE_BY_ID !== 'undefined' && STAGE_BY_ID[n];
      if(ok){ set(KEY_OPEN, '1'); location.href = u + '?mgall&stage=' + n; } else { try{ alert('그 번호의 단계가 없어요. 예: 1101, 1191'); }catch(e){} }
    }
    else if(a === 'old'){ if(skin0()){ location.href = u + '?mgall'; } else { set(KEY_OPEN, '1'); location.href = u + '?mgall&skin=0'; } }
    else if(a === 'reset' && CHK){ if(!confirm('점검하면서 생긴 기록만 비울까요? 원래 기록은 그대로예요.')) return; bx = null; rm(BOX); location.replace(u + '?mgall'); }
    else if(a === 'reset'){ if(!confirm('4차 베타의 기록을 모두 지울까요? 점수, 다이아, 산 것도 지워져요. 배포판·3차 베타 기록은 그대로예요.')) return; Object.keys(localStorage).forEach(function(k){ if(k.indexOf('kgchk_v4.') === 0) rm(k); }); location.replace(u); }
  }
  function skin0(){ return /[?&]skin=0\b/.test(location.search); }
  /* 맨 위 점검 막대: 화면을 다시 그려도 없어지지 않게 화면 바깥에 하나만 둔다. 문제·결과 화면과 배포판에는 없다. */
  var top;
  function bar(show){
    if(!top){
      if(!show) return;
      top = document.createElement('div'); top.id = 'kgc-top'; top.setAttribute('role', 'group'); top.setAttribute('aria-label', '점검 버튼');
      top.innerHTML = '<div><button type="button" data-kgc="open" aria-pressed="' + CHK + '" class="' + (CHK ? 'on' : '') + '">' + (CHK ? '모두 열림 · 끄기' : '모두 열기') + '</button><button type="button" data-kgc="heart">하트 채우기</button><button type="button" data-kgc="sheet" aria-haspopup="dialog">점검용 · 더 보기</button>' +
        '<input id="kgc-id2" inputmode="numeric" placeholder="단계 번호" aria-label="바로 열 단계 번호"><button type="button" data-kgc="go">열기</button><button type="button" data-kgc="old">' + (skin0() ? '새 디자인' : '예전 디자인') + '</button><a href="' + FEEDBACK_SHEET_URL + '" target="_blank" rel="noopener noreferrer" aria-label="배포용 의견 보기 비공개 시트 새 탭 열기">💬 배포용 의견 보기</a><button type="button" data-kgc="reset" class="dan">' + RESET + '</button></div>';
      top.addEventListener('click', function(ev){ var b = ev.target.closest && ev.target.closest('[data-kgc]'); if(b) doit(b.getAttribute('data-kgc'), 'kgc-id2'); });
      top.addEventListener('keydown', function(ev){ if(ev.key === 'Enter' && ev.target.id === 'kgc-id2') doit('go', 'kgc-id2'); });
      document.body.insertBefore(top, document.body.firstChild);
    }
    if(top.hidden === show) top.hidden = !show;
  }
  function sheet(){
    var o = document.getElementById('kgc-ov'); if(o) o.remove();
    o = document.createElement('div'); o.id = 'kgc-ov';
    o.innerHTML = '<div class="kgc-sheet" role="dialog" aria-modal="true" aria-label="점검용 도구">' +
      '<h2>점검용 도구</h2><p class="kgc-sub">4차 베타에서만 보여요. 학생 배포판에는 없어요.</p>' + (CHK ? '<p class="kgc-note">점검 모드예요. 원래 기록·순위표·대결에는 남지 않아요.</p>' : '') + '<p class="kgc-note">디자인·소리 설정(글자 크기, 움직임, 소리)은 점검을 꺼도 유지돼요. 테마와 캐릭터는 원래대로 돌아와요.</p>' +
      '<div class="kgc-row"><span>모든 단계·미니게임 모두 열기<small>' + (on() ? '켜져 있어요. 여기서 푼 것과 산 것은 점검용으로만 남고, 끄면 원래 기록으로 돌아와요' : '꺼져 있어요. 배포판과 같은 순서로 열려요') + '</small></span><button type="button" data-kgc="open" class="' + (on() ? '' : 'pri') + '">' + (on() ? '끄기' : '켜기') + '</button></div>' +
      '<div class="kgc-row"><span>하트 채우기<small>하트를 가득 채워요</small></span><button type="button" data-kgc="heart">채우기</button></div>' +
      (on() ? '<div class="kgc-row"><span>다이아 500개 받기<small>상점을 점검할 때 써요. 점검 모드에서만 남아요</small></span><button type="button" data-kgc="dia">받기</button></div>' : '') +
      '<div class="kgc-row"><span>단계 바로 열기<small>단계 번호를 넣으면 그 단계로 가요</small></span><input id="kgc-id" inputmode="numeric" placeholder="예: 1191"><button type="button" data-kgc="go">열기</button></div>' +
      '<div class="kgc-row"><span>예전 디자인으로 보기<small>점검 모드가 켜진 채로 예전 모습을 열어요</small></span><button type="button" data-kgc="old">보기</button></div>' +
      '<div class="kgc-row"><span>배포용 의견 확인<small>비공개(본인 Google 계정 전용) · 학생용 배포판에는 없어요</small></span><div class="kgc-links"><a class="kgc-link pri" href="' + FEEDBACK_SHEET_URL + '" target="_blank" rel="noopener noreferrer" aria-label="배포용 의견 보기 비공개 시트 새 탭 열기">💬 배포용 의견 보기</a><a class="kgc-link" href="' + FEEDBACK_FORM_RES_URL + '" target="_blank" rel="noopener noreferrer" aria-label="구글 폼 응답 화면 새 탭 열기">📋 폼 응답 보기</a></div></div>' +
      '<div class="kgc-row"><span>' + (CHK ? RESET + '<small>점검하면서 생긴 기록만 지워요. 원래 기록은 그대로예요' : '4차 베타 기록 지우기<small>이 기기의 4차 베타 점수와 진행 상황만 지워요') + '</small></span><button type="button" data-kgc="reset" class="dan">' + (CHK ? '비우기' : '지우기') + '</button></div>' +
      '<div style="text-align:right;padding-top:10px"><button type="button" data-kgc="close">닫기</button></div></div>';
    o.addEventListener('click', function(ev){
      if(ev.target === o){ o.remove(); return; }
      var b = ev.target.closest && ev.target.closest('[data-kgc]'); if(!b) return;
      var a = b.getAttribute('data-kgc');
      if(a === 'close') o.remove(); else doit(a, 'kgc-id');
    });
    o.addEventListener('keydown', function(ev){ if(ev.key === 'Escape') o.remove(); });
    document.body.appendChild(o);
    try{ var fb = o.querySelector('button, input'); if(fb && fb.focus) fb.focus({ preventScroll: true }); }catch(e){}
  }

  /* 2) 화면 손질: 홈 맨 위 '점검용' 단추, 설정의 점검 줄 숨기기, 배포판과 다른 안내 문구 맞추기 */
  var TXT = [[' 설정의 모든 단계 바로 열기로도 열 수 있어요.', ''], [' 끝내거나 설정에서 모든 단계 바로 열기를 켜 주세요', ' 끝내면 열려요'], ['를 완료하거나 전체 열림을 켜 주세요', '를 완료하면 열려요'], ['4차 베타 · 기록은 이 기기에만 저장돼요', '로그인하면 기록이 계정에도 저장돼요'], ['이 4차 베타의 점수와 진행 상황이 지워져요', '이 기기의 점수와 진행 상황이 지워져요']];
  function fixText(root){
    if(!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while((n = w.nextNode())){ var t = n.nodeValue; if(t.length < 6) continue; TXT.forEach(function(p){ if(t.indexOf(p[0]) >= 0){ t = t.split(p[0]).join(p[1]); } }); if(t !== n.nodeValue) n.nodeValue = t; }
  }
  function hideRow(label){
    var sp = Array.prototype.filter.call(document.querySelectorAll('#sk .sk-card span[style*="font-size:15px"]'), function(s){ return s.textContent.trim() === label; });
    sp.forEach(function(s){ var row = s.parentNode && s.parentNode.parentNode; if(!row || row.getAttribute('data-kgc-hide')) return; var prev = row.previousElementSibling, next = row.nextElementSibling;
      if(prev && !prev.children.length && /height:\s*1px/.test(prev.getAttribute('style') || '')) prev.remove(); else if(next && !next.children.length && /height:\s*1px/.test(next.getAttribute('style') || '')) next.remove();
      row.setAttribute('data-kgc-hide', '1'); row.style.display = 'none'; });
  }
  function tidy(){
    var scr = document.getElementById('sk') || document.getElementById('screen'); if(!scr) return;
    var st = window.state || {}, page = window.KGSkin && window.KGSkin.SK ? window.KGSkin.SK.page : null;
    bar(!page && (st.view === 'home' || st.view === 'map'));
    if(page === 'settings'){
      hideRow('새 디자인'); hideRow('기록 지우기');
      Array.prototype.forEach.call(scr.querySelectorAll('p.sk-lbl'), function(p){ if(p.textContent.trim() === '학습' && p.nextElementSibling && p.nextElementSibling.querySelector('[data-act="toggle-allopen"]')){ p.style.display = 'none'; p.nextElementSibling.style.display = 'none'; } });
    }
    fixText(scr); fixText(document.getElementById('toastroot'));
  }
  function start(){
    var cb = document.getElementById('chkbar'); if(cb) cb.remove();
    tidy();
    if(window.MutationObserver){ var pend = false; new MutationObserver(function(){ if(pend) return; pend = true; (window.requestAnimationFrame || setTimeout)(function(){ pend = false; try{ tidy(); }catch(e){} }); }).observe(document.body, { childList: true, subtree: true }); }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
