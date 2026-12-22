/* 점검용 시안: 결과 숫자 올라가기 · 대화 천천히 나타나기
   화면에 그려진 뒤 모양만 바꿈. 점수·XP·시간 값, 채점, 타이머, 기록 저장은 건드리지 않음. */
(function(){
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TYPING_MS = 650;

  function countUp(el, delay){
    var raw = el.textContent.trim(), m;
    var fmt, target;
    if((m = /^(\d+):(\d{2})$/.exec(raw))){ target = (+m[1])*60 + (+m[2]); fmt = function(v){ return Math.floor(v/60) + ":" + ("0"+(v%60)).slice(-2); }; }
    else if((m = /^(\d+)%$/.exec(raw))){ target = +m[1]; fmt = function(v){ return v + "%"; }; }
    else if((m = /^(\d+)$/.exec(raw))){ target = +m[1]; fmt = function(v){ return String(v); }; }
    else return;
    if(reduce || target === 0) return;
    var dur = 900 + Math.min(500, target * 4), start = null;
    el.textContent = fmt(0);
    setTimeout(function(){
      function step(t){
        if(!el.isConnected) return;
        if(start === null) start = t;
        var p = Math.min(1, (t - start) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(Math.round(target * e));
        if(p < 1) requestAnimationFrame(step);
        else { el.textContent = raw; var box = el.closest(".winter-stat"); if(box){ box.classList.add("fx-pop"); } }
      }
      requestAnimationFrame(step);
    }, delay);
  }

  function doStats(root){
    var stats = root.querySelectorAll ? root.querySelectorAll(".winter-stats:not([data-fx])") : [];
    Array.prototype.forEach.call(stats, function(box){
      box.setAttribute("data-fx", "1");
      Array.prototype.forEach.call(box.querySelectorAll(".winter-stat strong"), function(s, i){ countUp(s, 250 + i * 220); });
    });
  }

  var seen = {}, firstKey = null;
  function rowKey(row){ return (row.classList.contains("me") ? "m:" : row.classList.contains("dlg-nar") ? "n:" : "o:") + row.textContent.trim(); }
  function reveal(row, after){
    setTimeout(function(){
      if(!row.isConnected) return;
      row.classList.remove("fx-later");
      row.classList.add("fx-in");
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ row.classList.add("fx-on"); }); });
      scrollEnd(row);
    }, after);
  }
  function scrollEnd(row){ var box = row.closest(".dlg-thread"); if(box) box.scrollTop = box.scrollHeight; }
  function doDialog(root){
    var thread = root.id === "dlgThread" ? root : (root.querySelector ? root.querySelector("#dlgThread:not([data-fx])") : null);
    if(!thread || thread.getAttribute("data-fx")) return;
    thread.setAttribute("data-fx", "1");
    var rows = Array.prototype.slice.call(thread.querySelectorAll(".dlg-entry"));
    if(!rows.length) return;
    var fk = rowKey(rows[0]);
    if(fk !== firstKey){ seen = {}; firstKey = fk; rows.slice(0, -1).forEach(function(r){ seen[rowKey(r)] = 1; }); }
    var fresh = rows.filter(function(r){ return !seen[rowKey(r)]; });
    fresh.forEach(function(r){ seen[rowKey(r)] = 1; });
    if(reduce) return;
    fresh.forEach(function(r, k){ r.classList.add("fx-later"); reveal(r, 120 + k * 650); });
  }

  /* 일반형: 캐릭터가 말풍선으로 질문하기 (문항 내용은 그대로, 화면 모양만) */
  var GENERAL = { mc:1, ox:1, blank:1, order:1, match:1, stack:1 };
  var lastAsk = null, askTurn = 0;
  function roomy(len){
    var w = window.innerWidth || 800;
    if(len > 140) return false;
    if(w < 380 && len > 50) return false;
    if(w < 480 && len > 90) return false;
    return true;
  }
  function doAsker(root){
    var card = root.matches && root.matches(".qcard") ? root : (root.querySelector ? root.querySelector(".qcard:not([data-fx-ask])") : null);
    if(!card || card.getAttribute("data-fx-ask")) return;
    card.setAttribute("data-fx-ask", "1");
    if(!GENERAL[card.getAttribute("data-itype")]) return;
    var q = card.querySelector("p.qtext"); if(!q) return;
    var txt = q.textContent.trim();
    if(!roomy(txt.length) || !window.WINTER_ART) return;
    var fresh = txt !== lastAsk;
    if(fresh){ lastAsk = txt; askTurn++; }
    var who = askTurn % 2 ? "hajun" : "student";
    var row = document.createElement("div");
    row.className = "fx-ask " + who + (fresh && !reduce ? " fx-ask-new" : "");
    var img = document.createElement("img");
    img.className = "winter-face fx-ask-face"; img.alt = ""; img.width = 44; img.height = 52;
    img.src = window.WINTER_ART[who];
    q.parentNode.insertBefore(row, q);
    row.appendChild(img); row.appendChild(q);
    q.classList.add("fx-ask-bub");
  }

  /* 카드 배열: 누른 낱말 카드가 날아가서 놓이기 */
  var pendingFly = null;
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest('[data-act="ocard"],[data-act="oplace"],[data-act="chip"],[data-act="slot"]');
    if(!b || reduce) return;
    var w = b.querySelector(".w"); var text = (w || b).textContent.trim();
    var act = b.getAttribute("data-act");
    if(act === "slot" && b.classList.contains("empty")) return;
    pendingFly = { text: text, rect: b.getBoundingClientRect(), act: act, at: Date.now() };
  }, true);
  function doFly(root){
    if(!pendingFly || Date.now() - pendingFly.at > 800) return;
    var pf = pendingFly;
    var sel = pf.act === "ocard" ? ".tray .placed" : pf.act === "chip" ? ".slot:not(.empty)" : ".chips .chipbtn:not(.used)";
    var list = document.querySelectorAll(sel);
    if(!list.length) return;
    pendingFly = null;
    var target = null;
    Array.prototype.forEach.call(list, function(el){ var w = el.querySelector(".w"); if(((w || el).textContent.trim()) === pf.text) target = el; });
    if(!target || !target.animate) return;
    var r = target.getBoundingClientRect();
    var dx = pf.rect.left - r.left, dy = pf.rect.top - r.top;
    target.animate([
      { transform: "translate(" + dx + "px," + dy + "px) scale(1.05)", boxShadow: "0 8px 18px rgba(0,0,0,.18)" },
      { transform: "translate(" + (dx * .35) + "px," + (dy * .35 - 18) + "px) scale(1.08)", offset: .55 },
      { transform: "none", boxShadow: "none" }
    ], { duration: 420, easing: "cubic-bezier(.3,.9,.4,1.05)" });
  }

  /* 채점 뒤: 아래에서 올라오는 판, 해설 보기 · 계속하기 */
  var lastFbKey = null;
  function doSheet(root){
    var fb = root.classList && root.classList.contains("fb") ? root : (root.querySelector ? root.querySelector(".fb:not([data-fx])") : null);
    if(!fb || fb.getAttribute("data-fx")) return;
    fb.setAttribute("data-fx", "1");
    fb.classList.add("fx-sheet");
    var inner = fb.querySelector(".inner") || fb;
    var next = inner.querySelector(".fb-next"), expb = inner.querySelector(".expbtn");
    if(next && next.textContent.trim() === "다음") next.textContent = "계속하기";
    if(next){
      var row = document.createElement("div"); row.className = "fx-sheet-row";
      if(expb) row.appendChild(expb);
      row.appendChild(next);
      inner.appendChild(row);
    }
    var q = document.querySelector("#quizScreen .qhead .meta span");
    var key = (q ? q.textContent : "") + "|" + (fb.classList.contains("wrong") ? "w" : "c");
    if(key !== lastFbKey && !reduce){ fb.classList.add("fx-sheet-in"); }
    lastFbKey = key;
    document.body.classList.add("fx-has-sheet");
  }
  function sheetGone(){ if(!document.querySelector(".fb.fx-sheet")) document.body.classList.remove("fx-has-sheet"); }

  function scan(node){ doStats(node); doDialog(node); doAsker(node); doFly(node); doSheet(node); }
  new MutationObserver(function(muts){
    for(var i = 0; i < muts.length; i++){
      var add = muts[i].addedNodes;
      for(var j = 0; j < add.length; j++) if(add[j].nodeType === 1) scan(add[j]);
    }
    sheetGone();
  }).observe(document.documentElement, { childList: true, subtree: true });
  if(document.readyState !== "loading") scan(document); else document.addEventListener("DOMContentLoaded", function(){ scan(document); });
})();
