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
    var dur = 1300, start = null;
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
      Array.prototype.forEach.call(box.querySelectorAll(".winter-stat"), function(t, i){
        if(reduce) return;
        t.classList.add("fx-tile");
        setTimeout(function(){ t.classList.add("fx-tile-in"); }, 250 + i * 200);
      });
      Array.prototype.forEach.call(box.querySelectorAll(".winter-stat strong"), function(s, i){ countUp(s, 300 + i * 200); });
      var card = box.closest(".resultcard");
      var hero = card && card.querySelector(".score-portrait, .kgav-result, .winter-result-art");
      var pctEl = card && card.querySelector(".rpct"); var pct = pctEl ? parseInt(pctEl.textContent, 10) : 0;
      if(hero && !reduce){
        hero.classList.add("fx-hop");
        if(pct >= 80) setTimeout(function(){ burst(hero); }, 1300);
      }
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
  function scrollEnd(row){
    var box = row.closest(".dlg-thread"); if(!box) return;
    var r = row.getBoundingClientRect(), b = box.getBoundingClientRect();
    if(r.bottom > b.bottom - 4){ var top = box.scrollTop + (r.bottom - b.bottom) + 10; if(box.scrollTo) box.scrollTo({ top: top, behavior: "smooth" }); else box.scrollTop = top; }
  }
  var prevThreadTop = null;
  document.addEventListener("click", function(e){
    var box = document.getElementById("dlgThread");
    if(box && e.target.closest && e.target.closest("#quizScreen")) prevThreadTop = box.scrollTop;
  }, true);
  function doDialog(root){
    var thread = root.id === "dlgThread" ? root : (root.querySelector ? root.querySelector("#dlgThread:not([data-fx])") : null);
    if(!thread || thread.getAttribute("data-fx")) return;
    thread.setAttribute("data-fx", "1");
    if(prevThreadTop !== null && !reduce){
      var goal = thread.scrollTop; thread.scrollTop = prevThreadTop; prevThreadTop = null;
      if(goal !== thread.scrollTop) requestAnimationFrame(function(){ if(thread.scrollTo) thread.scrollTo({ top: goal, behavior: "smooth" }); else thread.scrollTop = goal; });
    }
    var rows = Array.prototype.slice.call(thread.querySelectorAll(".dlg-entry"));
    if(!rows.length) return;
    var fk = rowKey(rows[0]);
    if(fk !== firstKey){ seen = {}; firstKey = fk; rows.slice(0, -1).forEach(function(r){ seen[rowKey(r)] = 1; }); }
    var fresh = rows.filter(function(r){ return !seen[rowKey(r)]; });
    fresh.forEach(function(r){ seen[rowKey(r)] = 1; });
    if(reduce) return;
    fresh.forEach(function(r, k){ r.classList.add("fx-later"); reveal(r, 250 + k * 750); });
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
    var who = askerWho();
    var row = document.createElement("div");
    row.className = "fx-ask " + who + (fresh && !reduce ? " fx-ask-new" : "");
    var img = document.createElement("img");
    img.className = "winter-face fx-ask-face"; img.alt = ""; img.width = 44; img.height = 52;
    img.src = window.WINTER_ART[who];
    q.parentNode.insertBefore(row, q);
    row.appendChild(img); row.appendChild(q);
    q.classList.add("fx-ask-bub");
    if(fresh && !reduce) typeOut(q, row);
  }
  function askerWho(){
    /* 내 캐릭터가 여학생이면 남학생(하준), 남학생이면 여학생(서윤)이 문제를 내요 */
    var keys = ["kgchk_v3.v1.avatar.v1", "kg_v2.v1.avatar.v1"], g = null;
    for(var i = 0; i < keys.length && !g; i++){ try{ var a = JSON.parse(localStorage.getItem(keys[i]) || "null"); if(a && a.gender) g = a.gender; }catch(e){} }
    return g === "student" ? "hajun" : "student";
  }
  var typer = null;
  function typeOut(q, row){
    clearInterval(typer);
    var html = q.innerHTML, text = q.textContent, i = 0;
    var step = Math.max(1, Math.ceil(text.length / 40)); /* 긴 질문도 2초 안에 끝나게 */
    row.classList.add("fx-talking");
    q.innerHTML = '<span class="fx-tt"></span><span class="fx-caret"></span>';
    var tt = q.querySelector(".fx-tt");
    typer = setInterval(function(){
      if(!q.isConnected){ clearInterval(typer); return; }
      i += step; tt.textContent = text.slice(0, i);
      if(i >= text.length){ clearInterval(typer); q.innerHTML = html; row.classList.remove("fx-talking"); }
    }, 55);
  }
  /* 채점 뒤 캐릭터 반응: 맞으면 폴짝 + 꽃가루, 틀리면 한마디 */
  var OK_LINES = ["와, 정확해! 🎉", "딱 맞혔어!", "좋아, 그거야!", "역시! 잘 봤어."];
  var BAD_LINES = ["아깝다… 다시 볼까?", "괜찮아, 해설을 같이 보자.", "음, 한 번 더 살펴보자."];
  function react(ok){
    var row = document.querySelector("#quizScreen .fx-ask"); 
    var host = row ? row.querySelector(".fx-ask-face") : document.querySelector(".fb .badge");
    if(row){
      var q = row.querySelector("p.qtext");
      if(q && !row.querySelector(".fx-react")){
        var lines = ok ? OK_LINES : BAD_LINES;
        var r = document.createElement("span"); r.className = "fx-react " + (ok ? "ok" : "bad");
        r.textContent = lines[Math.floor(Math.random() * lines.length)];
        q.appendChild(r);
      }
      if(!reduce){ var f = row.querySelector(".fx-ask-face"); f.classList.remove("fx-hop"); void f.offsetWidth; if(ok) f.classList.add("fx-hop"); else f.classList.add("fx-shake"); }
    }
    if(ok && host && !reduce) burst(host);
    /* 카드 배열을 맞히면 놓인 카드가 하나씩 짜잔 점프 */
    if(ok && !reduce){
      var tray = document.querySelector("#quizScreen .tray"), cards = tray ? tray.querySelectorAll(".placed") : [];
      if(cards.length){
        tray.classList.add("fx-cleared");
        Array.prototype.forEach.call(cards, function(cd, i){ setTimeout(function(){ cd.classList.add("fx-jump"); }, 120 + i * 110); });
        setTimeout(function(){ burst(tray); }, 120 + cards.length * 110);
      }
    }
  }
  function burst(host){
    var cols = ["#E5484D","#F08A24","#F5C518","#58C322","#1CA7EC","#3F51C8","#9B5DE5"];
    var r = host.getBoundingClientRect();
    var d = document.createElement("div"); d.className = "fx-burst";
    d.style.left = (r.left + r.width / 2) + "px"; d.style.top = (r.top + r.height * 0.4) + "px";
    for(var k = 0; k < 22; k++){
      var p = document.createElement("i"), ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 90;
      p.style.background = cols[k % 7]; if(k % 3 === 0) p.style.borderRadius = "50%";
      p.style.setProperty("--dx", Math.cos(ang) * dist + "px"); p.style.setProperty("--dy", Math.sin(ang) * dist - 40 + "px"); p.style.setProperty("--r", (Math.random() * 540 - 270) + "deg");
      d.appendChild(p);
    }
    if(!document.body) return; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 1100);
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
    /* 3차 베타(12-24): 빈칸 채우기는 빈칸 자체를 움직이지 않고, 보기 카드 모양의 그림자를 날려 빈칸 한가운데에 내려놓는다.
       (빈칸을 통째로 옮기면 넓은 칸이 바로 앞 글자, 예: 1902g4의 '아'를 잠깐 가렸음) */
    if(pf.act === "chip"){
      var tr = target.getBoundingClientRect();
      var g = document.createElement("span");
      g.className = "fx-fly-ghost"; g.textContent = pf.text;
      g.style.left = pf.rect.left + "px"; g.style.top = pf.rect.top + "px";
      g.style.width = pf.rect.width + "px"; g.style.height = pf.rect.height + "px";
      if(!document.body) return;
      document.body.appendChild(g);
      var gx = (tr.left + tr.width / 2) - (pf.rect.left + pf.rect.width / 2);
      var gy = (tr.top + tr.height / 2) - (pf.rect.top + pf.rect.height / 2);
      target.style.visibility = "hidden";
      var an = g.animate([
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: "translate(" + (gx * .5) + "px," + (gy * .5 - 28) + "px) scale(1.08)", opacity: 1, offset: .55 },
        { transform: "translate(" + gx + "px," + gy + "px) scale(" + Math.min(1, tr.width / pf.rect.width) + "," + Math.min(1, tr.height / pf.rect.height) + ")", opacity: .7 }
      ], { duration: 380, easing: "cubic-bezier(.3,.9,.4,1)" });
      var done = function(){ if(g.parentNode) g.remove(); target.style.visibility = ""; if(target.animate) target.animate([{ transform: "scale(.85)" }, { transform: "scale(1.06)", offset: .6 }, { transform: "none" }], { duration: 260, easing: "ease-out" }); };
      an.onfinish = done; setTimeout(function(){ if(g.parentNode) done(); }, 700);
      return;
    }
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
    if(key !== lastFbKey){ if(!reduce) fb.classList.add("fx-sheet-in"); react(fb.classList.contains("correct")); }
    lastFbKey = key;
    if(document.body) document.body.classList.add("fx-has-sheet");
  }
  function sheetGone(){ if(!document.body) return; if(!document.querySelector(".fb.fx-sheet")) document.body.classList.remove("fx-has-sheet"); }

  /* 카드 더미: 고르면 맨 위 카드가 날아가고 다음 카드가 올라와요 */
  var stackFly = null;
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest('[data-act="stack-pick"]');
    if(!b || reduce) return;
    var card = document.querySelector(".stk-card"); if(!card) return;
    var r = card.getBoundingClientRect(), clone = card.cloneNode(true);
    clone.classList.add("fx-stk-ghost");
    clone.style.left = r.left + "px"; clone.style.top = r.top + "px"; clone.style.width = r.width + "px"; clone.style.height = r.height + "px";
    var idx = Array.prototype.indexOf.call(document.querySelectorAll(".stk-dot"), document.querySelector(".stk-dot.now"));
    stackFly = { clone: clone, idx: idx, at: Date.now() };
  }, true);
  function doStack(root){
    if(!stackFly || Date.now() - stackFly.at > 800) { stackFly = null; return; }
    var f = stackFly; stackFly = null;
    var ok = true, dot = document.querySelectorAll(".stk-dot")[f.idx];
    if(dot) ok = dot.classList.contains("ok");
    else { var res = document.querySelectorAll(".stk-resitem"); var lastRes = res[res.length - 1]; if(lastRes) ok = lastRes.classList.contains("ok"); }
    if(!document.body) return; document.body.appendChild(f.clone);
    f.clone.classList.add(ok ? "fb-ok" : "fb-no");
    setTimeout(function(){ f.clone.classList.add("flying"); if(!ok) f.clone.classList.add("left"); }, 90);
    setTimeout(function(){ f.clone.remove(); }, 700);
    var next = document.querySelector(".stk-card:not(.fx-stk-ghost)"); if(next) next.classList.add("fx-stk-rise");
    var unders = document.querySelectorAll(".stk-under"); for(var u = 0; u < unders.length; u++) unders[u].classList.add("fx-under-shift");
  }

  function scan(node){ doStats(node); doDialog(node); doAsker(node); doFly(node); doSheet(node); doStack(node); }
  /* <head>에서 불러와도 body가 생긴 뒤에만 지켜보기 시작한다 */
  function startFx(){
    if(!document.body) return;
    new MutationObserver(function(muts){
      for(var i = 0; i < muts.length; i++){
        var add = muts[i].addedNodes;
        for(var j = 0; j < add.length; j++) if(add[j].nodeType === 1) scan(add[j]);
      }
      sheetGone();
    }).observe(document.body, { childList: true, subtree: true });
    scan(document);
  }
  if(document.readyState !== "loading") startFx(); else document.addEventListener("DOMContentLoaded", startFx);
})();
