/* 4차 베타 전용 점검 도구 (Nam 12-25 "4차 베타도 배포용이랑 똑같게 만들고 홈화면 위에 점검용 버튼 추가해서 점검할 수 있게 하자")
   - 평소에는 배포판과 같은 모습: 위쪽 점검 막대 없음, 설정의 '새 디자인'·'모든 단계 바로 열기'·'기록 지우기' 줄 없음, 주소 뒤 점검 매개변수 무시.
   - 홈 화면 맨 위 '점검용' 단추를 누르면 점검 창이 열린다: 모든 단계·미니게임 모두 열기(켜고 끄기), 하트 채우기, 단계 번호로 바로 열기, 예전 디자인으로 보기, 4차 베타 기록 지우기.
   - 배포판(app/)에는 이 파일이 들어가지 않는다(build_app.py가 뺀다). kgInit()보다 먼저 불러온다. */
(function(){
  var P = 'kgchk_v4.v1.', KEY_OPEN = P + 'allopen';
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  function on(){ return get(KEY_OPEN) === '1'; }
  var PARAMS = ['allopen', 'stage', 'level', 'topic', 'view', 'mgall', 'skin', 'test'];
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
    '.kgc-bar{display:flex;justify-content:flex-end;padding:10px 14px 0}' +
    '.kgc-btn{font:700 13px/1 system-ui,sans-serif;border:1.5px solid #22303c;border-radius:99px;padding:7px 12px;background:#fff;color:#22303c;cursor:pointer}' +
    '.kgc-btn.on{background:#22303c;color:#FFD24A}' +
    '#kgc-ov{position:fixed;inset:0;z-index:60;background:rgba(15,20,30,.45);display:flex;align-items:flex-end;justify-content:center}' +
    '#kgc-ov .kgc-sheet{width:100%;max-width:480px;background:#fff;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font:15px/1.5 system-ui,sans-serif;color:#1d2430}' +
    '#kgc-ov h2{font-size:18px;font-weight:900;margin:0 0 4px}#kgc-ov .kgc-sub{font-size:13px;color:#6b7280;margin:0 0 12px}' +
    '#kgc-ov .kgc-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #eef0f4}' +
    '#kgc-ov .kgc-row span{flex:1}#kgc-ov .kgc-row small{display:block;color:#6b7280;font-size:12.5px}' +
    '#kgc-ov button{font:700 14px/1 system-ui,sans-serif;border:0;border-radius:12px;padding:10px 14px;background:#eef0f6;color:#22303c;cursor:pointer}' +
    '#kgc-ov button.pri{background:#22303c;color:#FFD24A}#kgc-ov button.dan{background:#FDECEC;color:#C9383D}' +
    '#kgc-ov input{font:15px system-ui,sans-serif;width:7.5em;border:1.5px solid #d6d9e0;border-radius:10px;padding:8px}';
  document.head.appendChild(css);

  function sheet(){
    var o = document.getElementById('kgc-ov'); if(o) o.remove();
    o = document.createElement('div'); o.id = 'kgc-ov';
    o.innerHTML = '<div class="kgc-sheet" role="dialog" aria-modal="true" aria-label="점검용 도구">' +
      '<h2>점검용 도구</h2><p class="kgc-sub">4차 베타에서만 보여요. 학생 배포판에는 없어요.</p>' +
      '<div class="kgc-row"><span>모든 단계·미니게임 모두 열기<small>' + (on() ? '켜져 있어요. 기록은 바뀌지 않아요' : '꺼져 있어요. 배포판과 같은 순서로 열려요') + '</small></span><button type="button" data-kgc="open" class="' + (on() ? '' : 'pri') + '">' + (on() ? '끄기' : '켜기') + '</button></div>' +
      '<div class="kgc-row"><span>하트 채우기<small>하트를 가득 채워요</small></span><button type="button" data-kgc="heart">채우기</button></div>' +
      '<div class="kgc-row"><span>단계 바로 열기<small>단계 번호를 넣으면 그 단계로 가요</small></span><input id="kgc-id" inputmode="numeric" placeholder="예: 1191"><button type="button" data-kgc="go">열기</button></div>' +
      '<div class="kgc-row"><span>예전 디자인으로 보기<small>점검 모드가 켜진 채로 예전 모습을 열어요</small></span><button type="button" data-kgc="old">보기</button></div>' +
      '<div class="kgc-row"><span>4차 베타 기록 지우기<small>이 기기의 4차 베타 점수와 진행 상황만 지워요</small></span><button type="button" data-kgc="reset" class="dan">지우기</button></div>' +
      '<div style="text-align:right;padding-top:10px"><button type="button" data-kgc="close">닫기</button></div></div>';
    o.addEventListener('click', function(ev){
      if(ev.target === o){ o.remove(); return; }
      var b = ev.target.closest && ev.target.closest('[data-kgc]'); if(!b) return;
      var a = b.getAttribute('data-kgc'), u = location.pathname;
      if(a === 'close') o.remove();
      else if(a === 'open'){ set(KEY_OPEN, on() ? '0' : '1'); location.replace(u + (on() ? '?mgall' : '')); }
      else if(a === 'heart'){ set(P + 'hearts', String(window.HEART_MAX || 10)); try{ localStorage.removeItem(P + 'heartTs'); }catch(e){} location.reload(); }
      else if(a === 'go'){ var n = Number((document.getElementById('kgc-id') || {}).value); if(Number.isInteger(n) && n > 0){ set(KEY_OPEN, '1'); location.href = u + '?mgall&stage=' + n; } else { try{ alert('단계 번호를 숫자로 넣어 주세요.'); }catch(e){} } }
      else if(a === 'old'){ set(KEY_OPEN, '1'); location.href = u + '?mgall&skin=0'; }
      else if(a === 'reset'){ if(!confirm('4차 베타의 기록만 지울까요? 배포판·2차 베타·v2 기록은 그대로예요.')) return; Object.keys(localStorage).forEach(function(k){ if(k.indexOf('kgchk_v4.') === 0) localStorage.removeItem(k); }); location.replace(u); }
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
    var st = window.state || {}, page = window.KGSkin && window.KGSkin.SK ? window.KGSkin.SK.page : null, ph = scr.querySelector('.sk-ph');
    if(ph && !page && st.view === 'home' && !ph.querySelector('.kgc-bar')){
      var bar = document.createElement('div'); bar.className = 'kgc-bar';
      bar.innerHTML = '<button type="button" class="kgc-btn' + (on() ? ' on' : '') + '">' + (on() ? '점검용 · 모두 열림' : '점검용') + '</button>';
      bar.firstChild.onclick = sheet; ph.insertBefore(bar, ph.firstChild);
    }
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
