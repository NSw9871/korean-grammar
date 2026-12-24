/* 카드 배열: 카드를 누른 채로 끌어서 옮기기 (점검용)
   - 놓인 카드를 끌면 손가락을 따라오고, 다른 카드는 비켜 주며, 놓은 자리에 들어간다.
   - 아래 카드 묶음의 카드를 끌어 원하는 자리에 바로 넣을 수도 있다.
   - 놓인 카드를 아래 카드 묶음으로 끌어 놓으면 빠진다.
   - 누르기만 하면 지금처럼 동작한다(놓인 카드는 빠지고, 아래 카드는 맨 뒤에 들어감).
   채점·문항 데이터는 건드리지 않고 run.draft.placed 순서만 바꾼다. */
(function(){
  var MOVE = 8, S = null, lastDrop = 0;
  function tray(){ return document.querySelector("#quizScreen .tray, #sk .sk-tray"); } /* 12-25: 새 화면(#sk)에서도 끌어 옮기기 */
  function orderOn(){ var it = window.currentItem && currentItem(); return it && it.type === "order" && run && run.draft && Array.isArray(run.draft.placed); }
  function slots(tr){ return Array.prototype.slice.call(tr.querySelectorAll('[data-act="oplace"], .od-hole')); }
  function insertIndex(tr, x, y){
    var list = slots(tr).filter(function(el){ return !el.classList.contains("od-hole"); });
    for(var i = 0; i < list.length; i++){
      var r = list[i].getBoundingClientRect();
      var rowMid = r.top + r.height / 2;
      if(y < r.top - 4) return i;
      if(y <= r.bottom + 4 && x < r.left + r.width / 2) return i;
    }
    return list.length;
  }
  function placeHole(tr, idx){
    var list = slots(tr).filter(function(el){ return !el.classList.contains("od-hole"); });
    var before = list[idx] || null;
    var first = {}; slots(tr).forEach(function(el){ first[el.getAttribute("data-k")] = el.getBoundingClientRect(); });
    if(before) tr.insertBefore(S.hole, before); else { var gap = tr.querySelector(":scope > span:not([data-act])"); tr.insertBefore(S.hole, gap || null); }
    slots(tr).forEach(function(el){
      var k = el.getAttribute("data-k"), a = first[k]; if(!a || el === S.hole) return;
      var b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if(!dx && !dy) return;
      el.style.transition = "none"; el.style.transform = "translate(" + dx + "px," + dy + "px)";
      requestAnimationFrame(function(){ el.style.transition = "transform .18s ease"; el.style.transform = ""; });
    });
  }
  function start(e){
    var tr = tray(), src = S.el;
    S.drag = true;
    var r = src.getBoundingClientRect();
    S.dx = e.clientX - r.left; S.dy = e.clientY - r.top;
    var g = src.cloneNode(true);
    g.className = src.className + " od-ghost"; g.removeAttribute("data-act");
    g.style.width = r.width + "px"; g.style.height = r.height + "px";
    document.body.appendChild(g); S.ghost = g;
    S.hole = document.createElement("div"); S.hole.className = "od-hole";
    S.hole.style.width = r.width + "px"; S.hole.style.height = r.height + "px";
    slots(tr).forEach(function(el, i){ el.setAttribute("data-k", "k" + i); });
    if(S.kind === "placed"){ src.parentNode.replaceChild(S.hole, src); }
    else { src.classList.add("od-lifted"); S.hole.style.display = "none"; }
    S.hole.setAttribute("data-k", "hole");
    document.documentElement.classList.add("od-dragging");
    move(e);
  }
  function move(e){
    S.ghost.style.transform = "translate(" + (e.clientX - S.dx) + "px," + (e.clientY - S.dy) + "px) rotate(-2deg) scale(1.06)";
    var tr = tray(); if(!tr || !S.hole){ S.over = "out"; if(S.ghost) S.ghost.style.opacity = "0"; return; }
    if(S.ghost && S.ghost.style.opacity === "0") S.ghost.style.opacity = "";
    var tb = tr.getBoundingClientRect();
    var inTray = e.clientX > tb.left - 20 && e.clientX < tb.right + 20 && e.clientY > tb.top - 24 && e.clientY < tb.bottom + 24;
    var full = S.kind === "pool" && run.draft.placed.length >= currentItem().answer.length;
    if(inTray && !full){
      S.hole.style.display = "";
      placeHole(tr, insertIndex(tr, e.clientX, e.clientY));
      S.over = "tray";
    } else {
      if(S.kind === "pool") S.hole.style.display = "none";
      S.over = "out";
    }
    tr.classList.toggle("od-over", S.over === "tray");
  }
  function end(){
    var tr = tray(), d = run && run.draft;
    var idx = -1;
    if(!d){ if(S.ghost) S.ghost.remove(); document.documentElement.classList.remove("od-dragging"); return; }
    if(S.over === "tray" && tr){ idx = slots(tr).indexOf(S.hole); }
    if(S.ghost) S.ghost.remove();
    document.documentElement.classList.remove("od-dragging");
    if(tr) tr.classList.remove("od-over");
    var changed = false;
    if(S.kind === "placed"){
      var ci = d.placed[S.p];
      if(idx >= 0){ d.placed.splice(S.p, 1); d.placed.splice(idx, 0, ci); changed = true; }
      else if(S.overPool){ d.placed.splice(S.p, 1); changed = true; }
    } else if(idx >= 0 && d.placed.indexOf(S.ci) < 0 && d.placed.length < currentItem().answer.length){
      d.placed.splice(idx, 0, S.ci); changed = true;
    }
    lastDrop = Date.now();
    if(changed && window.soundTick) soundTick();
    keepScroll = true; render();
  }
  document.addEventListener("pointerdown", function(e){
    if(e.button > 0 || !orderOn()) return;
    var el = e.target.closest && e.target.closest('#quizScreen [data-act="oplace"], #quizScreen [data-act="ocard"], #sk [data-act="oplace"], #sk [data-act="ocard"]');
    if(!el) return;
    S = { el: el, x: e.clientX, y: e.clientY, id: e.pointerId, drag: false,
          kind: el.getAttribute("data-act") === "oplace" ? "placed" : "pool",
          p: parseInt(el.getAttribute("data-p"), 10), ci: parseInt(el.getAttribute("data-i"), 10) };
  }, true);
  document.addEventListener("pointermove", function(e){
    if(!S || e.pointerId !== S.id) return;
    if(!S.drag){
      if(Math.abs(e.clientX - S.x) + Math.abs(e.clientY - S.y) < MOVE) return;
      start(e);
    }
    e.preventDefault();
    var pool = document.querySelector("#quizScreen .chips, #sk .sk-chips");
    if(pool){ var pr = pool.getBoundingClientRect(); S.overPool = e.clientY > pr.top - 10 && e.clientY < pr.bottom + 10; }
    move(e);
  }, { capture: true, passive: false });
  function up(e){
    if(!S || e.pointerId !== S.id) return;
    var was = S.drag; if(was) end(); S = null;
  }
  document.addEventListener("pointerup", up, true);
  document.addEventListener("pointercancel", function(e){ if(S && S.drag){ S.over = "out"; S.overPool = false; end(); } S = null; }, true);
  /* 끈 뒤에 따라오는 클릭은 막아서, 놓자마자 카드가 빠지지 않게 */
  document.addEventListener("click", function(e){
    if(Date.now() - lastDrop < 450 && e.target.closest && e.target.closest('[data-act="oplace"], [data-act="ocard"]')){ e.stopPropagation(); e.preventDefault(); }
  }, true);
})();
