/* 4차 베타 움직임 (2026-12-24)
   시범 페이지의 움직임을 앱에 맞게 새로 만든 것. 채점·기록·문항·타이머는 건드리지 않고 화면에 그려진 뒤 모양만 바꾼다.
   - 맞히면: 보기 통통, 진행 막대 칸 통통, 2문제 넘게 이어 맞히면 "N번 연속 정답!"
   - 틀리면: 고른 보기·카드 흔들림
   - 다음 문제: 문제 카드가 옆에서 밀려 들어옴
   - 카드 배열: 위로 올라간 카드 자리에 빈칸이 남음, 다 맞으면 카드가 초록으로 차례로 통통(fx.js의 점프에 색만 더함)
   - 짝짓기: 맞은 짝은 초록 반짝, 틀린 짝은 흔들림
   - 해설 보기: 중요한 말에 노란 형광펜이 그어짐
   - 만점: 종이 조각이 크게 터지고 "정답이에요!"
   설정의 "움직임 줄이기"(html[data-calm])나 기기의 움직임 줄이기가 켜져 있으면 모두 쉰다. */
(function(){
  function calm(){
    if(document.documentElement.hasAttribute('data-calm')) return true;
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function play(el, cls, delay){
    if(!el) return;
    setTimeout(function(){ el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }, delay || 0);
  }

  /* ---------- 연속 정답 ---------- */
  function combo(n){
    var bar = $('#qBar'); if(!bar) return;
    var old = $('.rd-combo'); if(old) old.remove();
    var c = document.createElement('div');
    c.className = 'rd-combo'; c.setAttribute('aria-hidden', 'true');
    c.textContent = n + '번 연속 정답!';
    var r = bar.getBoundingClientRect();
    c.style.left = (r.left + r.width / 2) + 'px'; c.style.top = (r.bottom + 4) + 'px';
    document.body.appendChild(c);
    setTimeout(function(){ c.remove(); }, 1300);
  }

  /* ---------- 채점 뒤 ---------- */
  function afterGrade(){
    if(calm()) return;
    var q = $('#quizScreen'); if(!q || !window.last) return;
    var ok = !!window.last.correct;
    var seg = $$('#qBar i')[window.run ? window.run.i : -1];
    if(seg) play(seg, ok ? 'rd-seg-ok' : 'rd-seg-bad');
    if(ok){
      $$('.opt.right, .oxb.right', q).forEach(function(b){ play(b, 'rd-pop'); });
      $$('.slot.right, .slot:not(.empty)', q).forEach(function(b, i){ if(!b.classList.contains('wrong')) play(b, 'rd-pop', i * 80); });
      $$('.matchwrap button', q).forEach(function(b, i){ if(b.querySelector('.match-correct')) play(b, 'rd-flash', i * 60); });
      if(window.run && window.run.streak >= 2) combo(window.run.streak);
    } else {
      $$('.opt.wrong, .oxb.wrong, .placed.wrong, .slot.wrong', q).forEach(function(b){ play(b, 'rd-shake'); });
      $$('.matchwrap button', q).forEach(function(b){ if(b.querySelector('.match-incorrect')) play(b, 'rd-shake'); });
    }
  }

  /* ---------- 다음 문제 카드가 밀려 들어오기 ---------- */
  function slideIn(){
    if(calm()) return;
    var card = $('#quizScreen .qcard'); if(!card) return;
    play(card, 'rd-in');
  }

  /* ---------- 카드 배열: 올라간 카드 자리에 빈칸 ---------- */
  function orderHoles(){
    var q = $('#quizScreen'); if(!q || window.last) return;
    var chips = $('.chips', q); if(!chips || chips.querySelector('.rd-hole')) return;
    if(!$('[data-act="ocard"], .tray [data-act="oplace"]', q)) return;
    var it = typeof window.currentItem === 'function' ? window.currentItem() : null;
    var d = window.run && window.run.draft;
    if(!it || it.type !== 'order' || !d || !d.pool || !d.placed) return;
    var byI = {}; $$('[data-act="ocard"]', chips).forEach(function(b){ byI[b.getAttribute('data-i')] = b; });
    var frag = document.createDocumentFragment();
    d.pool.forEach(function(ci){
      if(byI[ci]) frag.appendChild(byI[ci]);
      else if(d.placed.indexOf(ci) >= 0){
        var h = document.createElement('span');
        h.className = 'chipbtn rd-hole'; h.setAttribute('aria-hidden', 'true');
        h.textContent = it.cards[ci];
        frag.appendChild(h);
      }
    });
    chips.innerHTML = ''; chips.appendChild(frag);
  }

  /* ---------- 해설: 형광펜 ---------- */
  function markExp(node){
    if(calm()) return;
    var exp = node.matches && node.matches('.fb .exp') ? node : (node.querySelector ? node.querySelector('.fb .exp:not([data-rd-mark])') : null);
    if(!exp || exp.getAttribute('data-rd-mark')) return;
    exp.setAttribute('data-rd-mark', '1');
    /* 해설의 첫 문장(정답의 핵심)에 형광펜, 굵은 글씨가 있으면 그것도 */
    var tn = null, w = document.createTreeWalker(exp, NodeFilter.SHOW_TEXT, null);
    while(w.nextNode()){ var n = w.currentNode; if(n.parentNode.closest('.base')) continue; if(n.nodeValue.trim().length > 6){ tn = n; break; } }
    if(tn){
      var t = tn.nodeValue, m = /^(\s*)([\s\S]*?(?:다|요)\.)(?=\s|$)/.exec(t) || /^(\s*)([\s\S]*?\.)(?=\s|$)/.exec(t);
      var lead = m ? m[1] : '', first = m ? m[2] : t;
      if(first.length <= 160){
        var sp = document.createElement('span'); sp.className = 'rd-first'; sp.textContent = first;
        var rest = t.slice(lead.length + first.length);
        var parent = tn.parentNode;
        if(lead) parent.insertBefore(document.createTextNode(lead), tn);
        parent.insertBefore(sp, tn);
        tn.nodeValue = rest;
      }
    }
    var marks = $$('.rd-first, b, strong, mark, u', exp).filter(function(x){ return !x.closest('.base'); });
    marks.forEach(function(m, i){ m.classList.add('rd-hl'); setTimeout(function(){ m.classList.add('rd-hl-go'); }, 250 + i * 350); });
  }

  /* ---------- 만점 ---------- */
  var lastResult = null;
  function perfect(node){
    var card = node.matches && node.matches('.resultcard') ? node : (node.querySelector ? node.querySelector('.resultcard') : null);
    if(!card || card === lastResult) return;
    lastResult = card;
    var p = $('.rpct', card); var pct = p ? parseInt(p.textContent, 10) : 0;
    if(pct < 100 || calm()) return;
    setTimeout(function(){
      var box = document.createElement('div'); box.className = 'rd-party'; box.setAttribute('aria-hidden', 'true');
      var cols = ['#6B5BEF', '#FFC531', '#18B47B', '#FF8FB1', '#4FC3F7'];
      for(var k = 0; k < 48; k++){
        var i = document.createElement('i'), ang = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 200;
        i.style.background = cols[k % 5]; if(k % 3 === 0) i.style.borderRadius = '50%';
        i.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
        i.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
        i.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
        i.style.animationDelay = (Math.random() * .15) + 's';
        box.appendChild(i);
      }
      var big = document.createElement('div'); big.className = 'rd-perfect'; big.textContent = '모두 맞혔어요!';
      box.appendChild(big);
      document.body.appendChild(box);
      setTimeout(function(){ box.remove(); }, 2200);
    }, 350);
  }

  /* ---------- 연결 ---------- */
  function hook(name, after){
    var orig = window[name];
    if(typeof orig !== 'function' || orig.__rdMotion) return false;
    var w = function(){ var r = orig.apply(this, arguments); try{ after.apply(this, arguments); }catch(e){} return r; };
    w.__rdMotion = true; w.__lkLog = orig.__lkLog; w.__rd = orig.__rd; w.__lkAfter = orig.__lkAfter; window[name] = w; return true; /* 12-25: 다른 감싸기 표시를 이어받아 기록·진동이 두 번 되지 않게 */
  }
  /* 다음 문제로 넘길 때 지금 카드가 왼쪽으로 빠지고 채점 판이 내려간 뒤 넘김 (시범 페이지와 같게) */
  function slideOutBeforeAdvance(){
    var orig = window.advance;
    if(typeof orig !== 'function' || orig.__lkOut) return;
    var busy = false;
    var w = function(){
      var self = this, args = arguments;
      if(busy) return;
      var card = document.querySelector('#quizScreen .qcard');
      if(calm() || !card || !document.documentElement.hasAttribute('data-rd')) return orig.apply(self, args);
      busy = true;
      card.classList.add('lk-out');
      var fb = document.querySelector('.fb.fx-sheet'); if(fb) fb.classList.add('lk-down');
      setTimeout(function(){
        busy = false;
        try{ orig.apply(self, args); }
        finally{
          try{ if(card && card.isConnected !== false) card.classList.remove('lk-out'); }catch(_){}
          try{ if(fb && fb.isConnected !== false) fb.classList.remove('lk-down'); }catch(_){}
        }
      }, 270);
    };
    w.__lkOut = true; w.__rdMotion = true; window.advance = w;
  }
  function boot(){
    hook('gradeItem', function(){ afterGrade(); });
    hook('advance', function(){ slideIn(); });
    hook('render', function(){ try{ orderHoles(); }catch(e){} });
    slideOutBeforeAdvance();
    if(!document.body) return;
    new MutationObserver(function(muts){
      for(var i = 0; i < muts.length; i++){
        var add = muts[i].addedNodes;
        for(var j = 0; j < add.length; j++) if(add[j].nodeType === 1){ markExp(add[j]); perfect(add[j]); }
      }
    }).observe(document.body, { childList: true, subtree: true });
    try{ orderHoles(); }catch(e){}
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
