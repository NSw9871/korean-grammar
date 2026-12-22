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
      if(!row.classList.contains("dlg-row")){ row.classList.add("fx-show"); scrollEnd(row); return; }
      row.classList.add("fx-wait");
      var dots = document.createElement("span");
      dots.className = "dlg-typing"; dots.setAttribute("aria-hidden", "true");
      dots.innerHTML = "<i></i><i></i><i></i>";
      var bub = row.querySelector(".dlg-bub");
      if(bub) bub.parentNode.insertBefore(dots, bub);
      scrollEnd(row);
      setTimeout(function(){
        if(dots.parentNode) dots.parentNode.removeChild(dots);
        row.classList.remove("fx-wait"); row.classList.add("fx-show");
        scrollEnd(row);
      }, TYPING_MS);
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
    fresh.forEach(function(r, k){ if(k > 0) r.classList.add("fx-later"); reveal(r, k * (TYPING_MS + 450)); });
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

  function scan(node){ doStats(node); doDialog(node); doAsker(node); }
  new MutationObserver(function(muts){
    for(var i = 0; i < muts.length; i++){
      var add = muts[i].addedNodes;
      for(var j = 0; j < add.length; j++) if(add[j].nodeType === 1) scan(add[j]);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
  if(document.readyState !== "loading") scan(document); else document.addEventListener("DOMContentLoaded", function(){ scan(document); });
})();
