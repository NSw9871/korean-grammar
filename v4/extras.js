/* ============================================================
   v2 덧붙임 — 실시간 순위표 · 의견 남기기 · 무한 하트 링크(교사용)
   순위표는 원래 사이트와 같은 Google Apps Script 순위표를 쓴다.
   ============================================================ */
(function(){
"use strict";
var RANK_API = "https://script.google.com/macros/s/AKfycbxBJ9--8iGxRm_krUa_k_tVaCus8TYi4lQ8g31UpENiqTfVNFTCkVn98wj0oPJYU9aIUg/exec";
var FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSeZaHY5DbaukFyjNwPc3AE969OYwCFloTEDoYC0PBiFpauSnA/viewform";
var PROFILE_KEY = "kgchk_v4.rank.v1";      /* {nick, pinHash, last} — 학습 기록 지우기로 풀리지 않게 따로 둔다 */
var TEACHER_KEY = "kgchk_v4.teacher";
var SERVER_DONE_MAX = 40;                /* 순위표 서버가 받는 완료 단계 상한 */
var TOP_UI = 10;

function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} return null; }
function h(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&#39;"; }); }
function fmt(n){ n = parseInt(n, 10); if(!isFinite(n) || n < 0) n = 0; return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

try{
  var q = new URLSearchParams(location.search).get("teacher");
  if(q === "1") ls(TEACHER_KEY, "1");
  if(q === "0") ls(TEACHER_KEY, null);
}catch(e){}
function isTeacher(){ return ls(TEACHER_KEY) === "1"; }

/* ---------- 오버레이 ---------- */
var root = null;
function ensureRoot(){
  if(root) return root;
  root = document.createElement("div");
  root.id = "kgx";
  root.hidden = true;
  document.body.appendChild(root);
  root.addEventListener("click", function(ev){
    var t = ev.target && ev.target.closest ? ev.target.closest("[data-xa]") : null;
    if(t){ act(t.getAttribute("data-xa"), t); return; }
    if(ev.target && ev.target.classList && ev.target.classList.contains("kgx-bg")) close();
  });
  root.addEventListener("keydown", function(ev){
    if(ev.key === "Escape") close();
    if(ev.key === "Enter" && ev.target && (ev.target.id === "kgx-pin" || ev.target.id === "kgx-nick")) register();
  });
  root.addEventListener("input", function(ev){
    if(ev.target && ev.target.id === "kgx-pin"){ var v = String(ev.target.value).replace(/\D/g, "").slice(0, 4); if(v !== ev.target.value) ev.target.value = v; }
  });
  return root;
}
var lastFocus = null;
function show(html){
  ensureRoot();
  if(root.hidden) lastFocus = document.activeElement;
  root.innerHTML = '<div class="kgx-bg"><section class="kgx-sheet" role="dialog" aria-modal="true">' +
    '<button class="kgx-close" data-xa="close" aria-label="닫기">✕</button>' + html + '</section></div>';
  var app = document.getElementById("app");
  root.setAttribute("data-level", (app && app.getAttribute("data-level")) || "1");
  root.setAttribute("data-topic", (app && app.getAttribute("data-topic")) || "pos");
  root.hidden = false;
  document.documentElement.classList.add("kgx-lock");
  var c = root.querySelector(".kgx-close"); if(c && c.focus) try{ c.focus({preventScroll:true}); }catch(e){}
}
function close(){
  if(!root || root.hidden) return;
  root.hidden = true; root.innerHTML = "";
  document.documentElement.classList.remove("kgx-lock");
  if(lastFocus && lastFocus.focus) try{ lastFocus.focus({preventScroll:true}); }catch(e){}
}

/* ---------- 의견 남기기 ---------- */
function openFb(){
  show('<h3>💬 의견 남기기</h3>' +
    '<p class="kgx-sub">이름은 적지 않아도 돼요. 좋았던 점, 헷갈린 문제, 고쳤으면 하는 점을 자유롭게 적어 주세요. 어떤 단계·문제인지 적어 주면 더 빨리 고칠 수 있어요.</p>' +
    '<div class="kgx-frame"><iframe title="의견 설문지" src="' + FORM_URL + '?embedded=true" loading="lazy"></iframe></div>' +
    '<a class="kgx-link" href="' + FORM_URL + '" target="_blank" rel="noopener noreferrer">폼이 안 보이면 새 창에서 열기 ↗</a>');
}

/* ---------- 무한 하트 링크 (교사용) ---------- */
function openFree(){
  if(typeof makeFreeLink !== "function") return;
  var url = makeFreeLink();
  var until = new Date(Date.now() + 60 * 60 * 1000);
  var hh = until.getHours(), mm = until.getMinutes();
  show('<h3>🎁 1시간 무한 하트 링크</h3>' +
    '<p class="kgx-sub">이 링크로 들어온 학생은 <b>' + hh + '시 ' + (mm < 10 ? "0" : "") + mm + '분</b>까지 하트가 줄지 않아요. 지금 만든 링크라서 1시간이 지나면 저절로 끝나요.</p>' +
    '<input class="kgx-input" id="kgx-free" readonly value="' + h(url) + '">' +
    '<div class="kgx-row"><button class="kgx-btn" data-xa="free-copy">링크 복사</button>' +
    (navigator.share ? '<button class="kgx-btn ghost" data-xa="free-share">공유하기</button>' : '') + '</div>' +
    '<p class="kgx-foot" id="kgx-free-msg"></p>');
}
function freeCopy(){
  var el = document.getElementById("kgx-free"), msg = document.getElementById("kgx-free-msg");
  if(!el) return;
  function ok(){ if(msg) msg.textContent = "복사했어요. 단톡방에 붙여 넣으면 돼요."; }
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(el.value).then(ok, function(){ el.select(); try{ document.execCommand("copy"); ok(); }catch(e){} }); return; }
  }catch(e){}
  el.select(); try{ document.execCommand("copy"); ok(); }catch(e){}
}
function freeShare(){
  var el = document.getElementById("kgx-free");
  if(el && navigator.share) navigator.share({ title: "국어 문법 v2 — 1시간 무한 하트", url: el.value }).catch(function(){});
}

/* ---------- 순위표 ---------- */
function readProfile(){
  try{ var o = JSON.parse(ls(PROFILE_KEY) || "null"); if(o && o.nick && o.pinHash) return o; }catch(e){}
  return null;
}
function saveProfile(p){ ls(PROFILE_KEY, p ? JSON.stringify(p) : null); }
function stats(){
  var x = 0, done = 0, best = 0;
  try{ x = typeof xp === "function" ? xp() : 0; }catch(e){}
  try{ done = (window.KGV2_MANIFEST.stages || []).filter(function(s){ return tierOf(s.id) >= 1; }).length; }catch(e){}
  try{ best = parseInt(localStorage.getItem("kgchk_v4.v1.bestStreak") || "0", 10) || 0; }catch(e){}
  return { xp: x, doneCount: Math.min(done, SERVER_DONE_MAX), doneReal: done, streak: Math.min(best, 200) };
}
function sig(st){ return st.xp + ":" + st.doneCount + ":" + st.streak; }
function pinHash(pin){   /* 원래 사이트와 같은 방식 — 같은 닉네임·PIN을 그대로 쓸 수 있다 */
  var s = "kg-rank-v1:" + String(pin), h1 = 0x811c9dc5, h2 = 0x1b873593;
  for(var i = 0; i < s.length; i++){ var c = s.charCodeAt(i); h1 ^= c; h1 = Math.imul(h1, 0x01000193) >>> 0; h2 ^= (c + i * 7); h2 = Math.imul(h2, 0x85ebca6b) >>> 0; }
  function hex(x){ var t = (x >>> 0).toString(16); while(t.length < 8) t = "0" + t; return t; }
  return hex(h1) + hex(h2);
}
function qs(p){ var a = []; for(var k in p) if(p[k] !== undefined && p[k] !== null) a.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(p[k]))); return a.join("&"); }
function jsonp(params, cb){
  var name = "__kgxCb" + Math.floor(Math.random() * 1e9), sc = null, done = false;
  var timer = setTimeout(function(){ fin(new Error("timeout")); }, 15000);
  function fin(err, data){ if(done) return; done = true; clearTimeout(timer); try{ delete window[name]; }catch(e){ window[name] = undefined; } if(sc && sc.parentNode) sc.parentNode.removeChild(sc); cb(err, data); }
  window[name] = function(d){ fin(null, d); };
  sc = document.createElement("script");
  sc.src = RANK_API + "?" + qs(params) + "&callback=" + name + "&_=" + Date.now();
  sc.onerror = function(){ fin(new Error("jsonp")); };
  document.head.appendChild(sc);
}
function getJSON(params, cb){
  if(typeof fetch !== "function"){ jsonp(params, cb); return; }
  fetch(RANK_API + "?" + qs(params), { cache: "no-store" }).then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function(d){ if(d && typeof d === "object") cb(null, d); else throw new Error("bad"); })
    .catch(function(){ jsonp(params, cb); });
}
function submit(payload, cb){
  /* 점검용 페이지: 실제 순위표에 올리지 않는다 */
  if(cb) setTimeout(function(){ cb(new Error("4차 베타에서는 순위표에 올리지 않아요")); }, 0); return;
  var params = { action: "submit", nick: payload.nick, pinHash: payload.pinHash, xp: payload.xp, doneCount: payload.doneCount, streak: payload.streak };
  if(typeof fetch !== "function"){ jsonp(params, cb); return; }
  fetch(RANK_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), cache: "no-store" })
    .then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function(d){ if(d && typeof d === "object") cb(null, d); else throw new Error("bad"); })
    .catch(function(){ jsonp(params, cb); });
}
var busy = false, lastData = null;
function push(force, cb){
  var p = readProfile(); if(!p){ if(cb) cb(null, null); return; }
  var st = stats(), sg = sig(st);
  if((!force && p.last === sg) || busy){ if(cb) cb(null, null); return; }
  busy = true;
  submit({ nick: p.nick, pinHash: p.pinHash, xp: st.xp, doneCount: st.doneCount, streak: st.streak }, function(err, d){
    busy = false;
    if(!err && d && d.ok){ var p2 = readProfile(); if(p2 && p2.pinHash === p.pinHash){ p2.last = sg; if(d.me && d.me.nick) p2.nick = d.me.nick; saveProfile(p2); } }
    if(cb) cb(err, d);
  });
}
function rankShell(){
  return '<h3>🏆 실시간 순위표</h3>' +
    '<p class="kgx-sub">XP가 높은 순서예요. 닉네임과 숫자 4자리 PIN을 한 번 정하면, 문제 세트를 끝낼 때마다 내 점수가 저절로 갱신돼요.</p>' +
    '<div id="kgx-me"></div><div id="kgx-list" class="kgx-list"><p class="kgx-msg">순위표를 불러오는 중…</p></div>' +
    '<div id="kgx-form" class="kgx-form" hidden>' +
      '<label for="kgx-nick">닉네임 (2~12자)</label><input class="kgx-input" id="kgx-nick" maxlength="12" autocomplete="off" placeholder="예: 문법왕">' +
      '<label for="kgx-pin">PIN (숫자 4자리)</label><input class="kgx-input" id="kgx-pin" type="tel" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="예: 1234">' +
      '<p class="kgx-err" id="kgx-err" hidden></p>' +
      '<button class="kgx-btn wide" data-xa="rank-register" id="kgx-submit">순위표에 올리기</button>' +
      '<p class="kgx-note">원래 사이트에서 쓰던 닉네임과 PIN을 그대로 써도 돼요. PIN을 잊으면 내 기록을 갱신할 수 없어요.</p>' +
    '</div><p class="kgx-foot" id="kgx-total"></p>';
}
function openRank(){
  show(rankShell());
  var p = readProfile();
  var me = document.getElementById("kgx-me");
  if(me) me.innerHTML = p ? '<p class="kgx-hint"><b>' + h(p.nick) + '</b> 기록을 불러오는 중…</p>' : '<p class="kgx-hint">로그인 없이 바로 풀고, <b>순위표에 오르고 싶을 때만</b> 닉네임과 PIN을 정하면 돼요.</p>';
  var f = document.getElementById("kgx-form"); if(f) f.hidden = !!p;
  refresh(true);
}
function refresh(pushFirst){
  var p = readProfile();
  function load(){
    getJSON(p ? { action: "rank", nick: p.nick } : { action: "rank" }, function(err, d){
      var list = document.getElementById("kgx-list"); if(!list) return;
      if(err || !d || d.ok !== true){ list.innerHTML = '<p class="kgx-msg err">순위표를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.<br><button class="kgx-btn small" data-xa="rank-retry">다시 불러오기</button></p>'; return; }
      lastData = d; renderRank(d);
    });
  }
  if(pushFirst && p) push(false, load); else load();
}
function renderRank(d){
  var list = document.getElementById("kgx-list"), meEl = document.getElementById("kgx-me"), form = document.getElementById("kgx-form"), tot = document.getElementById("kgx-total");
  if(!list) return;
  var p = readProfile(), key = p ? String(p.nick).toLowerCase() : "";
  var top = d.top || [], total = d.total || 0, shown = Math.min(top.length, TOP_UI);
  if(tot) tot.textContent = total ? "참여자 " + fmt(total) + "명 · 상위 " + shown + "명 표시 · 원래 사이트와 함께 쓰는 순위표" : "";
  if(!top.length) list.innerHTML = '<p class="kgx-msg">아직 순위표에 오른 사람이 없어요. 첫 번째 주자가 되어 보세요!</p>';
  else {
    var x = '<div class="kgx-r head"><span>순위</span><span>닉네임</span><span>XP</span><span>연속</span></div>';
    for(var i = 0; i < shown; i++){
      var r = top[i] || {}, rk = parseInt(r.rank, 10) || i + 1, isMe = key && String(r.nick || "").toLowerCase() === key;
      x += '<div class="kgx-r' + (isMe ? " me" : "") + '"><span class="pos">' + (rk === 1 ? "🥇" : rk === 2 ? "🥈" : rk === 3 ? "🥉" : rk) + '</span>' +
        '<span class="nk">' + h(r.nick) + (isMe ? ' <em>나</em>' : '') + '</span><span class="xp">' + fmt(r.xp) + '</span><span class="st">🔥' + fmt(r.streak) + '</span></div>';
    }
    list.innerHTML = x;
  }
  if(!meEl) return;
  if(p){
    if(form) form.hidden = true;
    var me = d.me;
    meEl.innerHTML = me ?
      '<div class="kgx-mecard"><div><b class="pos">' + fmt(me.rank) + '위</b> <b>' + h(me.nick) + '</b> <small>/ ' + fmt(total) + '명</small></div>' +
      '<div class="kgx-mestat">' + fmt(me.xp) + ' XP · 🔥 ' + fmt(me.streak) + '</div>' +
      '<div class="kgx-row"><button class="kgx-btn small" data-xa="rank-push">지금 점수로 갱신</button><button class="kgx-btn small ghost" data-xa="rank-unlink">다른 닉네임으로</button></div></div>' :
      '<div class="kgx-mecard"><b>' + h(p.nick) + '</b> 기록이 아직 순위표에 없어요. <button class="kgx-btn small" data-xa="rank-push">내 기록 올리기</button></div>';
  } else {
    meEl.innerHTML = '<p class="kgx-hint">로그인 없이 바로 풀고, <b>순위표에 오르고 싶을 때만</b> 닉네임과 PIN을 정하면 돼요.</p>';
    if(form) form.hidden = false;
  }
}
function showErr(m){ var e = document.getElementById("kgx-err"); if(e){ e.textContent = m || ""; e.hidden = !m; } }
function register(){
  var nEl = document.getElementById("kgx-nick"), pEl = document.getElementById("kgx-pin"), btn = document.getElementById("kgx-submit");
  if(!nEl || !pEl) return;
  var nick = String(nEl.value || "").trim().replace(/\s+/g, " "), pin = String(pEl.value || "").replace(/\D/g, "");
  if(Array.from(nick).length < 2 || Array.from(nick).length > 12){ showErr("닉네임은 2~12자로 써 주세요."); return; }
  if(!/^\d{4}$/.test(pin)){ showErr("PIN은 숫자 4자리로 정해 주세요."); return; }
  var st = stats(), ph = pinHash(pin);
  showErr(""); if(btn){ btn.disabled = true; btn.textContent = "올리는 중…"; }
  submit({ nick: nick, pinHash: ph, xp: st.xp, doneCount: st.doneCount, streak: st.streak }, function(err, d){
    if(btn){ btn.disabled = false; btn.textContent = "순위표에 올리기"; }
    if(err || !d){ showErr("순위표에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요."); return; }
    if(!d.ok){ showErr(d.message || "등록하지 못했어요."); return; }
    saveProfile({ nick: (d.me && d.me.nick) || nick, pinHash: ph, last: sig(st) });
    lastData = d; renderRank(d);
  });
}
function act(a){
  if(a === "close"){ close(); return; }
  if(a === "rank-retry"){ refresh(false); return; }
  if(a === "rank-register"){ register(); return; }
  if(a === "rank-unlink"){ saveProfile(null); if(lastData) renderRank(lastData); return; }
  if(a === "rank-push"){
    var list = document.getElementById("kgx-list"); if(list) list.innerHTML = '<p class="kgx-msg">점수를 올리는 중…</p>';
    push(true, function(err, d){ if(!err && d && d.ok){ lastData = d; renderRank(d); } else { refresh(false); } });
    return;
  }
  if(a === "free-copy"){ freeCopy(); return; }
  if(a === "free-share"){ freeShare(); return; }
}

/* 화면 어디서든 data-x 버튼 */
document.addEventListener("click", function(ev){
  var t = ev.target && ev.target.closest ? ev.target.closest("[data-x]") : null;
  if(!t) return;
  var k = t.getAttribute("data-x");
  if(k === "rank") openRank();
  else if(k === "fb") openFb();
  else if(k === "free") openFree();
});

window.KGX = {
  homeBar: function(){
    return '<div class="kgx-bar">' +
      '<button class="kgx-chip rank" data-x="rank">🏆 순위표</button>' +
      '<button class="kgx-chip" data-x="fb">💬 의견 남기기</button>' +
      (isTeacher() ? '<button class="kgx-chip gift" data-x="free">🎁 1시간 무한 하트 링크</button>' : '') +
    '</div>';
  },
  onResult: function(){ push(false, function(err, d){ if(!err && d && d.ok && root && !root.hidden && document.getElementById("kgx-list")){ lastData = d; renderRank(d); } }); },
  openRank: openRank, openFb: openFb, openFree: openFree, close: close,
  stats: stats, profile: readProfile, pinHash: pinHash, isTeacher: isTeacher
};
})();
