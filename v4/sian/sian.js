/* 문법 앱 새 디자인 — 실제로 작동하는 시안 (4차 베타 문항을 그대로 씀, 기록은 이 창을 닫으면 사라짐)
   화면 모양은 '문법 앱 새 디자인 시안' 28화면을 그대로 옮겼다. */
(function(){
'use strict';
var IC = function(i){ return window.SIAN_IC[i]; };
var app = document.getElementById('app');
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function rich(s){ return esc(s).replace(/\[\[(.+?)\]\]/g, '<span class="ul">$1</span>'); }
function plain(s){ return String(s == null ? '' : s).replace(/\[\[|\]\]/g, ''); }
function shuffle(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(a){ return a[Math.floor(Math.random() * a.length)]; }
function P(who, mood, kind){ return '../img/poses/' + who + '_' + (mood || 'talk') + '_' + (kind || 'face') + '.webp'; }
var IMG = { me: P('seoyun'), hajun: P('hajun'), dohyun: 'img/dohyun.webp', mom: 'img/mom.webp', dad: 'img/dad.webp', tm: 'img/tmale.webp', tf: 'img/tfemale.webp' };
function face(src, size, extra){ return '<img class="face" src="' + src + '" alt="" style="width:' + size + 'px;height:' + size + 'px;box-shadow:0 0 0 3px #fff;' + (extra || '') + '">'; }

var TOPICS = [
  { id: 'pos', ch: '품', name: '품사', c: '#D9434A' }, { id: 'morph', ch: '형', name: '형태소', c: '#C9661A' }, { id: 'syn', ch: '문', name: '문장 성분', c: '#1E7FB8' },
  { id: 'phon', ch: '음', name: '음운', c: '#7353D6' }, { id: 'word', ch: '단', name: '단어', c: '#178A5F' }, { id: 'sent', ch: '구', name: '문장 구조', c: '#0E8583' },
  { id: 'expr', ch: '표', name: '문장 표현', c: '#C93366' }, { id: 'mk', ch: '옛', name: '중세 국어', c: '#8A5D3D' }, { id: 'norm', ch: '맞', name: '맞춤법', c: '#A86E06' }
];
function T(id){ for(var i = 0; i < TOPICS.length; i++) if(TOPICS[i].id === id) return TOPICS[i]; return TOPICS[0]; }
var LV = ['', '기본', '중급', '고급', '최고급'];
var ROUND = ['', '1회차 · 초급', '2회차 · 중급', '3회차 · 고급'];
var ROUND_SUB = ['', '기본 문제', '응용·함정', '고난도'];
var SP = { dialog: '대화형', book: '책 읽기형', write: '어휘형', radio: '라디오형' };

/* ---------- 상태 (이 창 안에서만, 기록 안 함) ---------- */
var KEY = 'kg_sian_v1';
var S = { view: 'home', level: 1, topic: 'pos', xp: 0, hearts: 5, done: {}, best: {}, allOpen: false, partial: null, q: { gen: {}, rounds: {}, sp: 0 }, streakDays: 1 };
try{ var sv = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if(sv) for(var k in sv) S[k] = sv[k]; }catch(e){}
function save(){ try{ var o = {}; for(var k in S) if(k !== 'view') o[k] = S[k]; sessionStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }
var R = null;      /* 지금 푸는 회차 */
var G = null;      /* 지금 하는 게임 */
var sheet = null;  /* 단계 창 등 */

/* ---------- 데이터 ---------- */
var loaded = {}, loading = {};
var TOPIC_FILES = ['pos', 'morph', 'syn', 'phon', 'word', 'sent', 'expr', 'mk', 'norm', 'special'];
function loadScript(src){ return new Promise(function(ok){ var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.head.appendChild(s); }); }
function loadLevel(lv){
  if(loaded[lv]) return Promise.resolve();
  if(loading[lv]) return loading[lv];
  loading[lv] = Promise.all(TOPIC_FILES.map(function(t){ return loadScript('../data/lv' + lv + '_' + t + '.js?v=s1'); })).then(function(){ loaded[lv] = true; });
  return loading[lv];
}
function pack(lv, t){ return ((window.KGV2_PACK || {})['lv' + lv + '_' + t]) || []; }
var STAGE = {};
function vocabItems(st, r){
  var bank = (window.KGV2_VOCAB_BANK || {})[st.id] || (st.id === 1194 ? [0, 1, 2] : null);
  if(!bank) return [];
  var p = bank[Math.min(r, bank.length) - 1]; if(typeof p === 'number') p = (window.KGV2_VOCAB_PILOT || [])[p];
  return (p || []).slice();
}
function stageItems(st, r){
  var items = (st.items || []).slice();
  if(!items.length && st.sp === 'write') items = vocabItems(st, r);
  var t = items.filter(function(it){ return (it.tier || 1) === r; });
  if(t.length >= 4) items = t;
  return items;
}
function seq(lv, t){
  var key = lv + '_' + t;
  if(seq.c[key]) return seq.c[key];
  var reg = pack(lv, t).slice().sort(function(a, b){ return a.order - b.order; });
  var sps = pack(lv, 'special').filter(function(s){ return (s.slotTopic || s.topic) === t && s.sp !== 'radio'; });
  var out = [];
  reg.forEach(function(s, i){
    s._no = i + 1; out.push(s);
    sps.filter(function(x){ return x.afterOrder === s.order; }).forEach(function(x){ if(stageItems(x, 1).length) out.push(x); });
  });
  out.forEach(function(s){ STAGE[s.id] = s; });
  if(reg.length) seq.c[key] = out;
  return out;
}
seq.c = {};
function isDone(id){ return (S.done[id] || 0) >= 1; }
function currentOf(list){ for(var i = 0; i < list.length; i++) if(!isDone(list[i].id)) return list[i]; return null; }
function isOpen(st){
  if(S.allOpen) return true;
  var list = seq(st.level, st.slotTopic || st.topic);
  for(var i = 0; i < list.length; i++){ if(list[i].id === st.id) return true; if(!isDone(list[i].id)) return false; }
  return false;
}
function stLabel(st){ return st.sp ? SP[st.sp] + ' 스페셜' : LV[st.level] + ' ' + st._no + '단계'; }
function stTopic(st){ return st.slotTopic || st.topic; }

/* ---------- 공통 조각 ---------- */
var TAB_ICON = [6, 53, 8, 9, 41];
function tabs(on){
  var names = ['홈', '학습', '게임', '기록', '나'], go = ['home', 'map', 'games', 'record', 'me'];
  return '<nav class="tabs" aria-label="아래 탭">' + names.map(function(n, i){
    return '<a data-go="' + go[i] + '"' + (i === on ? ' class="on" aria-current="page"' : '') + '>' + IC(TAB_ICON[i]) + '<span>' + n + '</span></a>';
  }).join('') + '</nav>';
}
function toast(msg){
  var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(function(){ t.remove(); }, 1800);
}
function testPill(){ return '<button type="button" class="testpill" data-a="test">시안 테스트</button>'; }

/* ---------- 홈 (시안 01) ---------- */
function homeView(){
  var lv = S.level;
  var cont = null, contT = null;
  if(S.partial && STAGE[S.partial.id]){ cont = STAGE[S.partial.id]; }
  else { var l = seq(lv, S.topic); cont = currentOf(l) || l[0]; }
  var h = '<div class="ph scr">';
  h += '<div style="display:flex;align-items:center;gap:12px;padding:18px 18px 0">' + face(IMG.me, 46) + '<div style="flex:1"><p style="font-size:19px;font-weight:900">안녕, 서윤!</p><p class="sub">오늘도 문법 한 걸음</p></div><a class="ib" data-go="settings" aria-label="설정" style="background:#fff;border-radius:14px">' + IC(0) + '</a></div>';
  h += '<div style="display:flex;gap:8px;padding:12px 18px 0">' + chip(IC(33), S.xp.toLocaleString('ko-KR') + ' XP') + chip(IC(42), S.streakDays + '일 연속') + chip(IC(24), S.hearts) + '</div>';
  if(cont){
    var p = S.partial && S.partial.id === cont.id ? S.partial : null;
    var tot = p ? p.len : Math.min(10, stageItems(cont, 1).length), cur = p ? p.i : 0;
    h += '<a data-a="open-stage" data-id="' + cont.id + '" style="margin:14px 18px 0;border-radius:26px;background:#6B5BEF;color:#fff;padding:18px 20px;text-decoration:none;position:relative;overflow:hidden;box-shadow:0 6px 0 #4F3FD0;display:block;cursor:pointer"><span style="position:absolute;right:-30px;top:-40px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.08)"></span>' +
      '<span style="display:inline-flex;height:26px;align-items:center;padding:0 10px;border-radius:99px;background:rgba(255,255,255,.18);font-size:12.5px;font-weight:700">' + (p ? '이어서 풀기' : '여기서 시작') + '</span>' +
      '<p style="font-size:13px;opacity:.9;margin-top:10px">' + esc(T(stTopic(cont)).name) + ' · ' + esc(stLabel(cont)) + '</p><p style="font-size:21px;font-weight:900;margin-top:2px;padding-right:64px">' + esc(cont.title) + '</p>' +
      '<div style="display:flex;align-items:center;gap:10px;margin-top:12px"><span style="flex:1;height:10px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden"><i style="display:block;width:' + (tot ? Math.round(cur * 100 / tot) : 0) + '%;height:100%;background:#FFC531;border-radius:99px;min-width:' + (cur ? 0 : 6) + 'px"></i></span><span style="font-size:13px;font-weight:700">' + cur + '/' + tot + '문항</span></div>' +
      '<span style="position:absolute;right:18px;top:22px;width:52px;height:52px;border-radius:50%;background:#FFC531;color:#3B2DB8;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #E0A100">' + IC(43) + '</span></a>';
  }
  h += '<div role="group" aria-label="수준" style="display:flex;gap:4px;margin:18px 18px 0;padding:4px;border-radius:15px;background:#E9EAF1">' + [1, 2, 3, 4].map(function(l){
    var on = l === lv;
    return '<button type="button" data-a="lv" data-lv="' + l + '" aria-pressed="' + on + '" style="flex:1;height:40px;border:0;border-radius:12px;font:inherit;font-size:14px;font-weight:700;' + (on ? 'background:#fff;color:#4B3BC9;box-shadow:0 2px 6px rgba(30,32,48,.10)' : 'background:transparent;color:#686C7E') + '">' + LV[l] + '</button>';
  }).join('') + '</div>';
  h += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:12px 18px 0">' + TOPICS.map(function(t){
    var l = seq(lv, t.id).filter(function(s){ return !s.sp; }), d = l.filter(function(s){ return isDone(s.id); }).length;
    return '<a data-a="topic" data-t="' + t.id + '" class="card" style="height:86px;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;text-decoration:none;color:#1E2030;cursor:pointer"><span style="width:38px;height:38px;border-radius:13px;background:' + t.c + ';color:#fff;font-weight:900;font-size:17px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)">' + t.ch + '</span><span style="font-size:13.5px;font-weight:700">' + t.name + '</span><span style="font-size:11.5px;color:#686C7E;margin-top:-3px">' + d + '/' + (l.length || 10) + '단계</span></a>';
  }).join('') + '</div>';
  var qd = questDone();
  h += '<a data-go="quest" class="card" style="margin:12px 18px 0;height:62px;border-radius:20px;display:flex;align-items:center;gap:12px;padding:0 16px;text-decoration:none;color:#1E2030;cursor:pointer"><span style="width:38px;height:38px;border-radius:12px;background:#FFF4D6;color:#C98A00;display:flex;align-items:center;justify-content:center">' + IC(44) + '</span><span style="flex:1"><b style="font-size:15px">오늘의 퀘스트</b><span class="sub" style="display:block">' + (qd === 3 ? '3개 모두 끝!' : qd + '개 끝, ' + (3 - qd) + '개 남았어요') + '</span></span>' + IC(45) + '</a>';
  h += tabs(0) + testPill() + '</div>';
  return h;
}
function chip(icon, txt){ return '<span class="card" style="display:flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:12px;font-weight:700;font-size:14px">' + icon + txt + '</span>'; }

/* ---------- 오늘의 퀘스트 (시안 04) ---------- */
var QUESTS = [
  { name: '서로 다른 일반형 문제 5개 맞히기', goal: 5, x: '×1.5', c: '#18B47B', ic: 66, xc: '#0B7A51', xb: '#E7F8F0' },
  { name: '서로 다른 퀴즈 회차 2개 끝내기', goal: 2, x: '×2', c: '#6B5BEF', ic: 29, xc: '#4B3BC9', xb: '#EEEBFF' },
  { name: '특수 유형 퀴즈 한 회차 끝내기', goal: 1, x: '×3', c: '#F0A41E', ic: 29, xc: '#4B3BC9', xb: '#EEEBFF' }
];
function questCounts(){ return [Object.keys(S.q.gen).length, Object.keys(S.q.rounds).length, S.q.sp]; }
function questDone(){ var c = questCounts(); return QUESTS.filter(function(q, i){ return c[i] >= q.goal; }).length; }
function questView(){
  var c = questCounts(), done = questDone();
  var d = new Date(), nx = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 4); if(nx <= d) nx = new Date(nx.getTime() + 864e5);
  var left = Math.round((nx - d) / 6e4);
  var h = '<div class="ph scr"><div style="display:flex;align-items:center;gap:6px;padding:14px 12px 0"><a data-go="back" class="ib" aria-label="돌아가기">' + IC(63) + '</a><h1 style="font-size:20px;font-weight:900">오늘의 퀘스트</h1></div>';
  h += '<div style="margin:12px 18px 0;border-radius:26px;background:#FFF6DB;padding:20px;display:flex;align-items:center;gap:16px"><span style="width:70px;height:70px;border-radius:22px;background:#FFC531;color:#6B4500;display:flex;align-items:center;justify-content:center;box-shadow:0 5px 0 #E0A100;flex:none">' + IC(64) + '</span><div><p style="font-size:18px;font-weight:900">3개 중 ' + done + '개 끝!</p><p style="font-size:14px;color:#6B4D00;margin-top:4px;line-height:1.5">끝낸 퀘스트만큼 XP를 더 받아요.<br>새벽 4시에 새로 시작해요.</p></div></div>';
  h += '<div style="display:flex;align-items:center;gap:8px;margin:16px 20px 0" class="lbl">' + IC(65) + '<span>남은 시간 ' + Math.floor(left / 60) + '시간 ' + (left % 60) + '분</span></div>';
  h += '<div style="display:flex;flex-direction:column;gap:12px;padding:12px 18px 0">' + QUESTS.map(function(q, i){
    var cur = Math.min(q.goal, c[i]), ok = cur >= q.goal;
    return '<div class="card" style="padding:16px;display:flex;gap:14px;align-items:center"><span style="width:48px;height:48px;border-radius:16px;background:' + q.c + ';color:#fff;display:flex;align-items:center;justify-content:center;flex:none;box-shadow:inset 0 -4px 0 rgba(0,0,0,.15)">' + IC(ok ? 66 : q.ic) + '</span><span style="flex:1;min-width:0"><b style="font-size:15px;line-height:1.4;display:block">' + q.name + '</b><span style="display:flex;align-items:center;gap:8px;margin-top:8px"><span style="flex:1;height:10px;border-radius:99px;background:#ECEDF3;overflow:hidden"><i style="display:block;height:100%;width:' + Math.round(cur * 100 / q.goal) + '%;background:' + q.c + ';border-radius:99px"></i></span><span class="lbl">' + cur + '/' + q.goal + '</span></span></span><span style="font-size:13px;font-weight:900;color:' + (ok ? '#0B7A51' : q.xc) + ';background:' + (ok ? '#E7F8F0' : q.xb) + ';border-radius:10px;padding:5px 8px;flex:none">XP ' + q.x + '</span></div>';
  }).join('') + '</div>';
  h += '<a data-go="map" class="btn b-pri" style="margin:22px 18px 0">퀘스트 하러 가기</a>' + tabs(0) + '</div>';
  return h;
}

/* ---------- 지도 (시안 02) ---------- */
var XS = [250, 150, 230, 300, 205, 110, 190, 285, 220, 120];
function mapView(){
  var lv = S.level, t = T(S.topic), list = seq(lv, S.topic), cur = currentOf(list);
  var reg = list.filter(function(s){ return !s.sp; }), dn = reg.filter(function(s){ return isDone(s.id); }).length;
  var core = 0; ['pos', 'morph', 'syn'].forEach(function(x){ core += seq(lv, x).filter(function(s){ return !s.sp && isDone(s.id); }).length; });
  var need = Math.max(0, 24 - core);
  var h = '<div class="ph scr" style="overflow:hidden">';
  h += '<div style="position:relative;display:flex;align-items:center;gap:8px;padding:14px 16px 0;z-index:3"><button type="button" data-a="topic-sheet" class="card" style="flex:1;height:48px;border:0;border-radius:16px;display:flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-size:16px;font-weight:700;color:#1E2030"><span style="width:26px;height:26px;border-radius:9px;background:' + t.c + ';color:#fff;font-size:13px;font-weight:900;display:flex;align-items:center;justify-content:center">' + t.ch + '</span>' + t.name + ' · ' + LV[lv] + IC(48) + '</button><span class="card" style="height:48px;padding:0 12px;border-radius:16px;display:flex;align-items:center;gap:5px;font-weight:700;font-size:14px">' + IC(33) + S.xp.toLocaleString('ko-KR') + '</span><a data-go="quest" class="card ib" aria-label="오늘의 퀘스트" style="width:48px;height:48px;border-radius:16px;color:#C98A00;cursor:pointer">' + IC(44) + '</a></div>';
  h += '<p style="position:relative;text-align:center;margin-top:10px;z-index:3" class="lbl">' + reg.length + '단계 중 ' + dn + '단계 완료' + (lv < 4 && need ? ' · 다음 수준까지 ' + need + '단계' : '') + '</p>';
  if(!list.length){ h += '<p class="sub" style="text-align:center;padding:40px 20px">문항을 불러오는 중이에요…</p>' + tabs(1) + '</div>'; return h; }
  /* 노드 위치 */
  var pts = [], y = 60, nodes = '', curIdx = -1;
  list.forEach(function(s, i){
    var x = XS[i % XS.length];
    pts.push({ x: x, y: y + 33, s: s });
    if(cur && s.id === cur.id){ curIdx = i; y += 104 + 140; }
    else y += s.sp ? 120 : 98;
  });
  var H = y + 40;
  var d = 'M ' + pts[0].x + ' ' + (pts[0].y - 50) + ' L ' + pts[0].x + ' ' + pts[0].y;
  for(var i = 1; i < pts.length; i++){ var a = pts[i - 1], b = pts[i], my = (a.y + b.y) / 2; d += ' C ' + a.x + ' ' + my + ' ' + b.x + ' ' + my + ' ' + b.x + ' ' + b.y; }
  d += ' C ' + pts[pts.length - 1].x + ' ' + (pts[pts.length - 1].y + 60) + ' 70 ' + (H - 20) + ' 50 ' + (H + 40);
  var road = '<svg width="390" height="' + H + '" viewBox="0 0 390 ' + H + '" aria-hidden="true" style="position:absolute;left:0;top:0"><path d="' + d + '" fill="none" stroke="#E6E3FA" stroke-width="22" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 14"/></svg>';
  pts.forEach(function(p, i){
    var s = p.s, done = isDone(s.id), now = cur && s.id === cur.id, open = isOpen(s);
    var L = p.x - 36, Tp = p.y - 33;
    if(s.sp){
      var spic = s.sp === 'dialog' ? IC(51) : s.sp === 'book' ? IC(55).replace('width="22" height="22"', 'width="30" height="30"') : IC(70).replace('width="20" height="20"', 'width="28" height="28"');
      var col = done ? '#E0A100' : (open ? '#6B5BEF' : '#9C8FF5');
      nodes += '<a data-a="open-stage" data-id="' + s.id + '" aria-label="' + esc(s.title) + '" style="position:absolute;left:' + (p.x - 38) + 'px;top:' + (p.y - 35) + 'px;width:76px;height:70px;border-radius:24px;background:' + (done ? '#FFF6DB' : '#fff') + ';border:2.5px dashed ' + (done ? '#F0B323' : '#9C8FF5') + ';display:flex;align-items:center;justify-content:center;color:' + col + ';cursor:pointer' + (now ? ';box-shadow:0 0 0 8px rgba(107,91,239,.14)' : '') + '">' + spic + '</a>';
      nodes += '<span style="position:absolute;left:' + (p.x - 46) + 'px;width:92px;text-align:center;top:' + (p.y + 41) + 'px"><span style="font-size:12px;font-weight:700;color:#4B3BC9;background:#EEEBFF;border-radius:99px;padding:3px 9px;white-space:nowrap">' + SP[s.sp] + ' 스페셜</span></span>';
    } else if(done){
      nodes += '<a data-a="open-stage" data-id="' + s.id + '" aria-label="' + s._no + '단계 완료, 다시 풀기" style="position:absolute;left:' + L + 'px;top:' + Tp + 'px;width:72px;height:66px;border-radius:50%;background:#FFC531;box-shadow:0 7px 0 #E0A100;display:flex;align-items:center;justify-content:center;cursor:pointer">' + IC(49) + '</a>';
    } else if(now || open){
      if(now) nodes += '<span style="position:absolute;left:' + (p.x - 48) + 'px;top:' + (p.y - 43) + 'px;width:96px;height:92px;border-radius:50%;background:rgba(107,91,239,.14);animation:halo 2.4s infinite"></span>';
      nodes += '<a data-a="open-stage" data-id="' + s.id + '" aria-label="' + s._no + '단계 시작" style="position:absolute;left:' + L + 'px;top:' + Tp + 'px;width:72px;height:66px;border-radius:50%;background:#6B5BEF;box-shadow:0 7px 0 #4F3FD0;display:flex;align-items:center;justify-content:center;cursor:pointer">' + IC(50) + '</a>';
    } else {
      nodes += '<a data-a="locked" style="position:absolute;left:' + L + 'px;top:' + Tp + 'px;width:72px;height:66px;border-radius:50%;background:#E4E5EE;box-shadow:0 7px 0 #CFD1DD;display:flex;align-items:center;justify-content:center;color:#A3A6B6;cursor:pointer">' + IC(52) + '</a>';
    }
    if(now){
      var fx = p.x < 195 ? Math.min(p.x + 76, 280) : Math.max(p.x - 162, 20);
      nodes += '<img src="' + P('seoyun', 'talk', 'full') + '" alt="" style="position:absolute;left:' + fx + 'px;top:' + (p.y - 30) + 'px;width:86px;height:102px;object-fit:cover;border-radius:28px;box-shadow:0 6px 16px rgba(30,32,48,.10);background:#fff">';
      var pp = S.partial && S.partial.id === s.id ? S.partial : null, best = S.best[s.id];
      var round = Math.min(3, (S.done[s.id] || 0) + 1);
      nodes += '<div class="card" style="position:absolute;left:24px;right:24px;top:' + (p.y + (s.sp ? 70 : 72)) + 'px;padding:16px 16px 16px 18px;border:2px solid #DCD6FF;display:flex;align-items:center;gap:12px;animation:pop .3s"><span style="position:absolute;left:' + Math.max(20, Math.min(306, p.x - 34)) + 'px;top:-11px;width:20px;height:20px;background:#fff;border-left:2px solid #DCD6FF;border-top:2px solid #DCD6FF;transform:rotate(45deg)"></span><div style="flex:1;min-width:0"><span class="tag" style="height:24px;font-size:12px">' + (s.sp ? SP[s.sp] + ' 스페셜' : s._no + '단계') + '</span><p style="font-size:17px;font-weight:900;margin-top:6px">' + esc(s.title) + '</p><p class="sub" style="margin-top:2px">' + round + '회차 ' + (pp ? pp.i : 0) + '/' + (pp ? pp.len : Math.min(10, stageItems(s, round).length)) + ' · ' + (best ? '최고 ' + best + '점' : '최고 점수 없음') + '</p></div><a data-a="open-stage" data-id="' + s.id + '" class="btn b-pri" style="height:48px;font-size:15px;padding:0 16px;flex:none">시작</a></div>';
    }
  });
  h += '<div class="mapwrap" style="height:' + H + 'px">' + road + nodes + '</div>';
  h += tabs(1) + testPill() + '</div>';
  return h;
}
function topicSheet(){
  var h = '<div class="sheetbg" data-a="close-sheet"></div><section class="sheet" aria-label="과목 고르기"><span style="display:block;margin:0 auto;width:44px;height:5px;border-radius:99px;background:#DCDDE6"></span>';
  h += '<h1 style="font-size:20px;font-weight:900;margin-top:14px">과목 고르기</h1><div role="group" style="display:flex;gap:4px;margin:14px 0 0;padding:4px;border-radius:15px;background:#E9EAF1">' + [1, 2, 3, 4].map(function(l){
    var on = l === S.level; return '<button type="button" data-a="lv" data-lv="' + l + '" aria-pressed="' + on + '" style="flex:1;height:40px;border:0;border-radius:12px;font:inherit;font-size:14px;font-weight:700;' + (on ? 'background:#fff;color:#4B3BC9;box-shadow:0 2px 6px rgba(30,32,48,.10)' : 'background:transparent;color:#686C7E') + '">' + LV[l] + '</button>';
  }).join('') + '</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px">' + TOPICS.map(function(t){
    var on = t.id === S.topic;
    return '<button type="button" data-a="topic" data-t="' + t.id + '" class="card" style="height:80px;border:2px solid ' + (on ? '#6B5BEF' : 'transparent') + ';border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font:inherit;color:#1E2030;background:' + (on ? '#F4F2FF' : '#fff') + '"><span style="width:34px;height:34px;border-radius:12px;background:' + t.c + ';color:#fff;font-weight:900;font-size:16px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)">' + t.ch + '</span><span style="font-size:13px;font-weight:700">' + t.name + '</span></button>';
  }).join('') + '</div></section>';
  return h;
}

/* ---------- 단계 창 (시안 03) ---------- */
function stageSheet(st){
  var c = st.concept || {};
  if(st.sp === 'write' && !(st.items || []).length) c = { head: '뜻을 보고 알맞은 낱말 쓰기', blocks: [{ b: '뜻풀이와 예문', p: '위에 나온 뜻풀이를 읽고, 아래 예문의 빈칸에 들어갈 낱말을 직접 써요.' }, { b: '첫 글자 힌트', p: '힌트를 쓰면 그 문항은 0점이에요.' }] };
  var t = T(stTopic(st));
  var h = '<div class="sheetbg" data-a="close-sheet"></div><section class="sheet" aria-label="단계 정보" style="display:flex;flex-direction:column"><span style="align-self:center;width:44px;height:5px;border-radius:99px;background:#DCDDE6"></span>';
  h += '<div style="display:flex;align-items:flex-start;gap:8px;margin-top:12px"><div style="flex:1"><span class="tag">' + LV[st.level] + ' · ' + t.name + ' · ' + (st.sp ? SP[st.sp] + ' 스페셜' : st._no + '단계') + '</span><h1 style="font-size:24px;font-weight:900;margin-top:10px">' + esc(st.title) + '</h1><p class="sub" style="margin-top:3px">' + esc(st.sub || '') + '</p></div><a data-a="close-sheet" class="ib" aria-label="닫기" style="background:#F1F2F6;border-radius:50%;cursor:pointer">' + IC(79) + '</a></div>';
  if(c.head || (c.blocks || []).length){
    h += '<div style="margin-top:14px;background:#F4F2FF;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:8px"><p style="display:flex;align-items:center;gap:6px;font-size:15px;font-weight:900;color:#3B2DB8">' + IC(80) + esc(c.head || '') + '</p>' +
      (c.blocks || []).map(function(b){ return '<div style="background:#fff;border-radius:14px;padding:11px 13px"><p style="font-size:13px;font-weight:900;color:#4B3BC9">' + esc(b.b) + '</p><p style="font-size:14px;line-height:1.5;margin-top:2px">' + esc(b.p) + '</p></div>'; }).join('') + '</div>';
  }
  var open = isOpen(st);
  h += '<div style="margin-top:14px;display:flex;flex-direction:column;gap:9px">';
  var orb = [['#18B47B', '#0F8A5C'], ['#9AA3B5', '#7A8397'], ['#F0B323', '#C98A00']];
  [1, 2, 3].forEach(function(r){
    var n = Math.min(10, stageItems(st, r).length);
    var cleared = (S.done[st.id] || 0) >= r, rOpen = open && n > 0 && (S.allOpen || r === 1 || (S.done[st.id] || 0) >= r - 1);
    var pp = S.partial && S.partial.id === st.id && S.partial.round === r ? S.partial : null;
    var o = cleared || rOpen ? (r === 2 && !cleared && rOpen ? ['#6B5BEF', '#4F3FD0'] : orb[r - 1]) : ['#9AA3B5', '#7A8397'];
    var sub = ROUND_SUB[r] + ' ' + n + '문항 · ' + (cleared ? '완료' + (S.best[st.id + '_' + r] ? ' · 최고 ' + S.best[st.id + '_' + r] + '점' : '') : pp ? '진행 중 ' + pp.i + '/' + pp.len : rOpen ? '도전할 수 있어요' : (r === 1 ? '앞 단계를 끝내면 열림' : (r - 1) + '회차 뒤 열림'));
    h += '<div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;border:2px solid #ECEDF3;background:#fff"><span style="width:40px;height:40px;border-radius:50%;background:' + o[0] + ';box-shadow:0 3px 0 ' + o[1] + ';color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;flex:none">' + r + '</span><span style="flex:1"><b style="font-size:15px">' + ROUND[r] + '</b><span class="sub" style="display:block;font-size:12.5px">' + sub + '</span></span>' +
      (rOpen ? '<a data-a="start" data-id="' + st.id + '" data-r="' + r + '" class="btn ' + (cleared ? 'b-gho' : 'b-pri') + '" style="height:42px;font-size:14px;padding:0 14px;flex:none">' + (pp ? '이어 풀기' : cleared ? '다시 풀기' : '시작') + '</a>' : '<span style="color:#A3A6B6">' + IC(81) + '</span>') + '</div>';
  });
  h += '</div></section>';
  return h;
}

/* ---------- 문제 풀기 ---------- */
function startRun(st, r, items, opts){
  opts = opts || {};
  var all = items || shuffle(stageItems(st, r)).slice(0, 10);
  if(!all.length){ toast('이 회차에는 아직 문항이 없어요'); return; }
  R = { st: st, round: r, items: all, i: 0, len: all.length, hits: [], wrongs: [], streak: 0, xp: 0, t0: Date.now(), review: !!opts.review, test: !!opts.test, last: null };
  var pp = S.partial;
  if(!items && pp && pp.id === st.id && pp.round === r && pp.ids && pp.i < pp.len){
    var map = {}; stageItems(st, r).forEach(function(it){ map[it.id] = it; });
    var ok = pp.ids.every(function(id){ return map[id]; });
    if(ok){ R.items = pp.ids.map(function(id){ return map[id]; }); R.len = R.items.length; R.i = pp.i; R.hits = pp.hits || []; R.xp = pp.xp || 0; }
  }
  newDraft();
  sheet = null; go('quiz');
}
function cur(){ return R && R.items[R.i]; }
function newDraft(){
  var it = cur(); if(!it) return;
  R.last = null; R.showExp = false;
  var d = R.d = { sel: null };
  if(it.type === 'blank'){ d.slots = it.a.map(function(){ return -1; }); d.pool = shuffle(it.chips.map(function(_, i){ return i; })); }
  if(it.type === 'order'){ d.placed = []; d.pool = shuffle(it.cards.map(function(_, i){ return i; })); }
  if(it.type === 'match'){ d.map = {}; d.selL = null; d.selR = null; d.right = shuffle(it.pairs.map(function(_, i){ return i; })); }
  if(it.type === 'stack'){ d.cards = shuffle(it.cards); d.idx = 0; d.res = []; d.flash = null; }
  if(it.type === 'write'){ d.text = ''; d.hint = false; }
  if(it.type === 'dialog'){ d.shown = 0; d.typing = true; dialogPlay(); }
}
function saveP(){
  if(!R || R.review || R.test) return;
  S.partial = { id: R.st.id, round: R.round, i: R.i, len: R.len, ids: R.items.map(function(x){ return x.id; }), hits: R.hits, xp: R.xp };
  save();
}
var BUB = { mc: '알맞은 답을 고르세요.', ox: '맞으면 O, 틀리면 X를 고르세요.', stack: '카드를 한 장씩 넘기며 품사를 고르세요.' };
function qtop(){
  var pct = Math.round((R.i + (R.last ? 1 : 0)) * 100 / R.len);
  return '<div class="qtop"><a class="ib" data-a="quit" aria-label="문제 그만 풀기" style="cursor:pointer">' + IC(11) + '</a><div class="prog" role="progressbar" aria-label="진행" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%;transition:width .4s"></i></div><div style="display:flex;align-items:center;gap:4px;font-weight:700;font-size:16px;color:#D9434A">' + IC(12) + '<span>' + S.hearts + '</span></div><a class="ib" data-go="settings" aria-label="설정" style="cursor:pointer">' + IC(13) + '</a></div>';
}
function qmeta(){
  var st = R.st, t = T(stTopic(st));
  var left = R.review ? '틀린 문제 다시 보기' : t.name + ' · ' + (st.sp ? SP[st.sp] + ' 스페셜' : LV[st.level] + ' ' + st._no + '단계 · ' + R.round + '회차');
  return '<div style="display:flex;justify-content:space-between;align-items:center;padding:2px 20px 0"><span class="lbl">' + esc(left) + '</span><span class="lbl">' + (R.i + 1) + ' / ' + R.len + '</span></div>';
}
function isOld(){ return stTopic(R.st) === 'mk'; }
function bubble(text, who){
  var mood = R && R.last ? (R.last.ok ? 'joy' : 'sad') : 'talk';
  return '<div style="display:flex;align-items:flex-end;gap:10px;padding:14px 18px 0">' + face(who || P(isOld() ? 'hajun' : 'seoyun', mood), 52, mood !== 'talk' ? 'animation:' + (mood === 'joy' ? 'hop' : 'shake') + ' .45s' : '') + '<div class="bub" style="font-weight:700;font-size:17px">' + rich(text) + '</div></div>';
}
function tagHTML(txt, old){ return txt ? '<span class="tag" style="height:24px;font-size:12px' + (old ? ';background:#F1E4CF;color:#6B4426' : '') + '">' + esc(txt) + '</span>' : ''; }
function card(inner, extra){ return '<div class="card' + (isOld() ? ' old' : '') + '" style="margin:14px 18px 0;padding:16px 18px;' + (isOld() ? 'background:#FBF7EF;' : '') + (extra || '') + '">' + inner + '</div>'; }
function foot(label, on, act, hint){
  if(R.last) return '';
  return '<div class="fxb" style="padding:14px 18px 26px;display:flex;gap:10px;background:linear-gradient(rgba(244,245,249,0),#F4F5F9 30%)">' +
    (hint === false ? '' : '<button class="btn b-gho" type="button" data-a="hint" aria-label="힌트 보기" style="width:56px;padding:0;flex:none">' + IC(54) + '</button>') +
    (on ? '<button type="button" class="btn b-pri" data-a="' + act + '" style="flex:1">' + label + '</button>' : '<span class="btn b-off" style="flex:1">' + label + '</span>') + '</div>';
}
function key(n){ return '<span class="key">' + n + '</span>'; }
var CHK = function(ok){ return '<span style="margin-left:auto;width:26px;height:26px;border-radius:50%;background:' + (ok ? '#18B47B' : '#E5484D') + ';color:#fff;display:flex;align-items:center;justify-content:center;flex:none">' + IC(ok ? 14 : 17) + '</span>'; };
function optsHTML(it, cols){
  var L = R.last;
  return '<div style="display:' + (cols ? 'grid;grid-template-columns:repeat(2,minmax(0,1fr))' : 'flex;flex-direction:column') + ';gap:10px;padding:' + (cols ? '12px' : '16px') + ' 18px 0">' + it.options.map(function(o, i){
    var cls = 'opt', mark = '';
    if(L){ if(i === it.a){ cls += ' ok'; mark = CHK(true); } else if(i === L.picked){ cls += ' no'; mark = CHK(false); } }
    else if(R.d.sel === i) cls += ' sel';
    return '<button class="' + cls + '" type="button" data-a="sel" data-i="' + i + '"' + (L ? ' disabled' : '') + '>' + key(i + 1) + '<span>' + rich(o) + '</span>' + mark + '</button>';
  }).join('') + '</div>';
}
function quizView(){
  var it = cur(); if(!it) return resultView();
  var h = '<div class="ph" style="padding-bottom:' + (R.last ? 320 : 120) + 'px">' + qtop() + qmeta();
  var old = isOld();
  var tp = it.type;
  if(tp === 'mc'){
    if(it.sent){ h += bubble(it.q) + card(tagHTML(it.tag, old) + '<p style="font-size:' + (old ? 21 : 17) + 'px;line-height:1.75;margin-top:10px;' + (old ? 'color:#3A2A1C;font-weight:500' : '') + '">' + it.sent.map(rich).join('<br>') + '</p>'); }
    else h += bubble(BUB.mc) + card(tagHTML(it.tag, old) + '<p style="font-size:18px;font-weight:700;line-height:1.6;margin-top:10px">' + rich(it.q) + '</p>');
    h += optsHTML(it) + foot('확인', R.d.sel !== null, 'check');
  }
  else if(tp === 'ox'){
    h += bubble(BUB.ox) + card('<span class="tag" style="align-self:flex-start;height:24px;font-size:12px' + (old ? ';background:#F1E4CF;color:#6B4426' : '') + '">' + esc(it.tag || 'O / X') + '</span><p style="font-size:20px;font-weight:700;line-height:1.6">' + rich(it.q) + '</p>' + (it.sent ? '<p style="font-size:16px;line-height:1.7;color:#3A3D50">' + it.sent.map(rich).join('<br>') + '</p>' : ''), 'padding:26px 22px;min-height:190px;display:flex;flex-direction:column;justify-content:center;gap:14px');
    var L = R.last;
    h += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:20px 18px 0">' + [[true, 'O', 58, '맞아요'], [false, 'X', 59, '틀려요']].map(function(o){
      var st = 'border:2.5px solid #E8E9F0;background:#fff;box-shadow:0 5px 0 #E8E9F0;color:#1E2030';
      if(L){ if(o[0] === !!it.a) st = 'border:2.5px solid #18B47B;background:#EBF9F3;box-shadow:0 5px 0 #18B47B;color:#0B7A51'; else if(L.picked === o[0]) st = 'border:2.5px solid #E5484D;background:#FDF0F0;box-shadow:0 5px 0 #E5484D;color:#A52A30'; }
      else if(R.d.sel === o[0]) st = 'border:2.5px solid #6B5BEF;background:#F4F2FF;box-shadow:0 5px 0 #6B5BEF;color:#3B2DB8';
      return '<button type="button" data-a="ox" data-v="' + (o[0] ? 1 : 0) + '"' + (L ? ' disabled' : '') + ' style="position:relative;height:150px;border-radius:26px;' + st + ';font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px"><span class="key" style="position:absolute;left:12px;top:12px">' + o[1] + '</span>' + IC(o[2]) + '<b style="font-size:16px">' + o[3] + '</b></button>';
    }).join('') + '</div>' + foot('확인', R.d.sel !== null, 'check');
  }
  else if(tp === 'blank'){
    var d = R.d, used = {}, si = 0, L2 = R.last;
    d.slots.forEach(function(v){ if(v >= 0) used[v] = 1; });
    var body = it.sent.map(function(line){
      var parts = String(line).split('___'), out = '';
      parts.forEach(function(p, k){
        out += rich(p);
        if(k < parts.length - 1){
          var idx = si++, v = d.slots[idx];
          if(v >= 0){
            var bg = '#6B5BEF', sh = '#4F3FD0';
            if(L2){ var ok = String(it.chips[v]).trim() === String(it.a[idx]).trim(); bg = ok ? '#18B47B' : '#E5484D'; sh = ok ? '#0F8A5C' : '#B8353A'; }
            out += '<span class="slot" data-a="slot" data-i="' + idx + '" style="display:inline-flex;align-items:center;justify-content:center;min-width:64px;height:44px;padding:0 12px;margin:0 4px;vertical-align:middle;border-radius:12px;background:' + bg + ';color:#fff;font-weight:900;box-shadow:0 3px 0 ' + sh + ';animation:pop .25s">' + esc(it.chips[v]) + '</span>';
          } else out += '<span class="slot" data-a="slot" data-i="' + idx + '" style="display:inline-flex;min-width:64px;height:44px;margin:0 4px;vertical-align:middle;border-radius:12px;border:2px dashed #C9C2F7;background:#F8F7FF"></span>';
        }
      });
      return out;
    }).join('<br>');
    h += bubble(it.q.replace('다음 빈 칸', '빈칸').replace('다음 빈칸', '빈칸')) + card(tagHTML(it.tag, old) + '<p style="font-size:' + (body.length > 160 ? 17 : 20) + 'px;line-height:2.1;margin-top:12px;font-weight:500">' + body + '</p>', 'padding:24px 20px');
    if(!L2){
      h += '<p class="lbl" style="padding:22px 20px 0">낱말 카드</p><div style="display:flex;flex-wrap:wrap;gap:10px;padding:10px 18px 0">' + d.pool.map(function(ci){
        return used[ci] ? '<button type="button" disabled style="min-width:64px;height:52px;padding:0 18px;border-radius:16px;font:inherit;font-size:19px;font-weight:700;background:#ECEDF3;border:2px dashed #CFD1DD;color:transparent">' + esc(it.chips[ci]) + '</button>' :
          '<button type="button" class="pr" data-a="chip" data-i="' + ci + '" style="min-width:64px;height:52px;padding:0 18px;border-radius:16px;font:inherit;font-size:19px;font-weight:700;background:#fff;border:2px solid #E3E0F7;box-shadow:0 3px 0 #E3E0F7;color:#1E2030">' + esc(it.chips[ci]) + '</button>';
      }).join('') + '</div><p class="sub" style="padding:14px 20px 0">카드를 누르면 빈칸으로 날아가요. 빈칸을 누르면 돌아와요.</p>';
    }
    h += foot('확인', d.slots.every(function(v){ return v >= 0; }), 'check');
  }
  else if(tp === 'order'){
    var d3 = R.d, L3 = R.last;
    var tray = d3.placed.map(function(ci, p){
      var bg = '#6B5BEF', sh = '#4F3FD0';
      if(L3){ var ok = it.cards[ci] === it.cards[it.answer[p]]; bg = ok ? '#18B47B' : '#E5484D'; sh = ok ? '#0F8A5C' : '#B8353A'; }
      return '<span data-a="unplace" data-p="' + p + '" style="display:inline-flex;align-items:center;justify-content:center;min-width:58px;height:48px;padding:0 14px;border-radius:14px;background:' + bg + ';color:#fff;font-size:18px;font-weight:700;box-shadow:0 3px 0 ' + sh + ';cursor:pointer;animation:pop .25s">' + esc(it.cards[ci]) + '</span>';
    }).join('');
    for(var e = d3.placed.length; e < it.answer.length; e++) tray += '<span style="display:inline-block;width:58px;height:48px;border-radius:14px;border:2px dashed #C9C2F7;background:#F8F7FF"></span>';
    h += bubble(it.q) + card('<p class="lbl">조건</p><p style="margin-top:6px;font-size:15px;font-weight:700;color:#3B2DB8;background:#F4F2FF;border-radius:12px;padding:10px 12px">' + esc(it.cond || '') + '</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;padding:14px 0 16px;border-bottom:2px solid #ECEDF3;min-height:80px">' + tray + '</div>', 'padding:18px');
    if(!L3){
      h += '<div style="display:flex;flex-wrap:wrap;gap:10px;padding:22px 18px 0">' + d3.pool.map(function(ci){
        return d3.placed.indexOf(ci) >= 0 ? '<button type="button" disabled style="min-width:64px;height:52px;padding:0 18px;border-radius:16px;font:inherit;font-size:19px;font-weight:700;background:#ECEDF3;border:2px dashed #CFD1DD;color:transparent">' + esc(it.cards[ci]) + '</button>' :
          '<button type="button" class="pr" data-a="place" data-i="' + ci + '" style="min-width:64px;height:52px;padding:0 18px;border-radius:16px;font:inherit;font-size:19px;font-weight:700;background:#fff;border:2px solid #E3E0F7;box-shadow:0 3px 0 #E3E0F7;color:#1E2030">' + esc(it.cards[ci]) + '</button>';
      }).join('') + '</div><p class="sub" style="padding:16px 20px 0">' + (it.cards.length > it.answer.length ? '남는 카드도 있어요. 조건에 맞는 카드만 고르세요.' : '카드를 차례대로 눌러 문장을 만드세요.') + ' 놓인 카드를 누르면 빠져요.</p>';
    }
    h += foot('확인', d3.placed.length === it.answer.length, 'check');
  }
  else if(tp === 'match'){
    var d4 = R.d, L4 = R.last, PAST = [['#DFF3E7', '#8FD3AE'], ['#DEEFFF', '#8EC0EE'], ['#EEE4FA', '#BFA4EC'], ['#FCE7EA', '#EDA6B0'], ['#FFF1CC', '#EFCB6A'], ['#FCE9D8', '#EDB27C']];
    var usedBy = {}; Object.keys(d4.map).forEach(function(l){ usedBy[d4.map[l]] = +l; });
    var cells = '';
    it.pairs.forEach(function(p, i){
      var j = d4.right[i];
      [['L', i, rich(p[0]), d4.map[i] !== undefined ? i : null, d4.selL === i], ['R', j, '<b>' + esc(it.pairs[j][1]) + '</b>', usedBy[j] !== undefined ? usedBy[j] : null, d4.selR === j]].forEach(function(c){
        var st = 'background:#fff;border:2px solid #E8E9F0;box-shadow:0 3px 0 #E8E9F0';
        if(L4 && c[3] !== null){
          var ok = it.pairs[d4.map[c[3]]][1] === it.pairs[c[3]][1];
          st = ok ? 'background:#EBF9F3;border:2px solid #A6E3C9;color:#0B7A51' : 'background:#FDF0F0;border:2px solid #F3B1B4;color:#A52A30';
        } else if(c[4]) st = 'background:#F4F2FF;border:2px solid #6B5BEF;box-shadow:0 3px 0 #6B5BEF';
        else if(c[3] !== null){ var pc = PAST[c[3] % PAST.length]; st = 'background:' + pc[0] + ';border:2px solid ' + pc[1]; }
        cells += '<button type="button" data-a="m' + c[0] + '" data-i="' + c[1] + '"' + (L4 ? ' disabled' : '') + ' style="min-height:64px;border-radius:18px;font:inherit;font-size:16px;font-weight:500;color:#1E2030;padding:6px 10px;line-height:1.35;' + st + '">' + c[2] + '</button>';
      });
    });
    var np = Object.keys(d4.map).length, allp = np === it.pairs.length;
    h += bubble(it.q) + '<div style="display:flex;justify-content:space-between;padding:18px 22px 0" class="lbl"><span>' + (it.tag && /↔/.test(it.tag) ? esc(it.tag.split('↔')[0].trim()) : '왼쪽') + '</span><span>' + (it.tag && /↔/.test(it.tag) ? esc(it.tag.split('↔')[1].trim()) : '오른쪽') + '</span></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:10px 18px 0">' + cells + '</div>';
    if(!L4) h += '<div style="margin:18px 18px 0;display:flex;align-items:center;gap:10px;background:' + (np ? '#EBF9F3' : '#F4F2FF') + ';color:' + (np ? '#0B7A51' : '#4B3BC9') + ';border-radius:16px;padding:12px 14px;font-size:14px;font-weight:700">' + (np ? IC(57) + np + '쌍 이었어요 · ' + (it.pairs.length - np) + '쌍 남음' : '왼쪽과 오른쪽을 하나씩 눌러 이어 보세요. 이은 짝을 다시 누르면 풀려요.') + '</div>';
    h += foot(allp ? '확인' : '모두 짝지으면 확인', allp, 'check', false);
  }
  else if(tp === 'stack'){
    var d5 = R.d, c5 = d5.cards[d5.idx], L5 = R.last;
    var plh = c5 && /^[가-힣]{1,4}\s*\d+$/.test(String(c5.word || '').trim());
    h += bubble(BUB.stack);
    if(L5){
      h += card('<p style="font-size:16px;font-weight:900">' + d5.res.filter(function(r){ return r.ok; }).length + ' / ' + d5.cards.length + ' 정답</p><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">' + d5.res.map(function(r){
        return '<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:' + (r.ok ? '#EBF9F3' : '#FDF0F0') + '">' + CHK(r.ok).replace('margin-left:auto;', '') + '<span style="flex:1">' + rich(r.ex || r.word) + '</span><b>' + esc(r.pos) + '</b>' + (r.ok ? '' : '<span class="sub">내 답 ' + esc(r.mine) + '</span>') + '</div>';
      }).join('') + '</div>');
    } else {
      var fl = d5.flash;
      h += '<div style="position:relative;height:250px;margin:20px 34px 0"><div style="position:absolute;left:24px;right:24px;top:28px;bottom:-16px;border-radius:26px;background:#DCD6FF;' + (d5.cards.length - d5.idx < 3 ? 'display:none' : '') + '"></div><div style="position:absolute;left:12px;right:12px;top:14px;bottom:-8px;border-radius:26px;background:#EAE6FF;' + (d5.cards.length - d5.idx < 2 ? 'display:none' : '') + '"></div>' +
        '<div class="card' + (fl === false ? ' shake' : '') + '" style="position:absolute;inset:0;border-radius:26px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:2px solid ' + (fl === true ? '#18B47B' : fl === false ? '#E5484D' : '#E3E0F7') + ';' + (fl == null ? 'animation:slideIn .3s' : '') + '"><span class="lbl" style="position:absolute;top:16px;right:18px">' + (d5.idx + 1) + ' / ' + d5.cards.length + '</span><span class="lbl">' + esc(it.prompt || '이 단어의 품사는?') + '</span><p style="font-size:' + (plh ? 26 : 48) + 'px;font-weight:900;color:#3B2DB8;text-align:center;padding:0 14px">' + esc(plh ? plain(c5.ex) : c5.word) + '</p>' + (plh ? '' : '<p style="font-size:18px">' + rich(c5.ex || '') + '</p>') +
        (fl != null ? '<p style="font-size:14px;font-weight:900;color:' + (fl ? '#0B7A51' : '#A52A30') + '">' + (fl ? '맞았어요!' : '정답은 ' + esc(c5.pos)) + '</p>' : '') + '</div></div>';
      var opts5 = it.options || [];
      h += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:34px 18px 0">' + opts5.map(function(o){
        var on = d5.sel === o;
        return '<button type="button" data-a="ssel" data-v="' + esc(o) + '"' + (fl != null ? ' disabled' : '') + ' style="height:52px;border-radius:16px;font:inherit;font-size:16px;font-weight:700;color:#1E2030;background:' + (on ? '#F4F2FF' : '#fff') + ';border:2px solid ' + (on ? '#6B5BEF' : '#E8E9F0') + ';box-shadow:0 3px 0 ' + (on ? '#6B5BEF' : '#E8E9F0') + '">' + esc(o) + '</button>';
      }).join('') + '</div>';
      h += foot(d5.idx === d5.cards.length - 1 ? '마지막 카드 확인' : '이 카드 확인', d5.sel != null && fl == null, 'scheck');
    }
  }
  else if(tp === 'dialog'){
    var d6 = R.d, oth = IMG.hajun;
    h += '<div style="display:flex;justify-content:center;padding:10px 0 0"><span class="tag" style="background:#E3F4FA;color:#0E6A8C">' + IC(56) + '장면 · ' + esc(it.scene || '대화') + '</span></div>';
    h += '<div style="display:flex;flex-direction:column;gap:12px;padding:14px 18px 0">';
    it.lines.slice(0, d6.shown).forEach(function(ln){
      var m = String(ln.text).match(/^([^:：]{1,6})[:：]\s*/), name = m ? m[1] : '', txt = m ? ln.text.slice(m[0].length) : ln.text;
      if(ln.who === 'me') h += '<div style="display:flex;justify-content:flex-end;align-items:flex-end;gap:8px;animation:slideIn .3s"><div class="bub me" style="max-width:250px">' + rich(txt) + '</div>' + face(IMG.me, 40) + '</div>';
      else h += '<div style="display:flex;align-items:flex-end;gap:8px;animation:slideIn .3s">' + face(oth, 40) + '<div style="max-width:250px">' + (name ? '<p class="lbl" style="margin:0 0 4px 4px">' + esc(name) + '</p>' : '') + '<div class="bub">' + rich(txt) + '</div></div></div>';
    });
    if(d6.typing){
      var nx = it.lines[d6.shown]; var meNext = nx && nx.who === 'me';
      h += '<div style="display:flex;align-items:center;gap:8px;' + (meNext ? 'justify-content:flex-end' : '') + '">' + (meNext ? '' : face(oth, 40)) + '<div class="bub typing" style="padding:14px 16px;display:flex;gap:5px" aria-label="입력 중"><i style="width:8px;height:8px;border-radius:50%;background:#B6B9C8;display:block"></i><i style="width:8px;height:8px;border-radius:50%;background:#C9CBD6;display:block"></i><i style="width:8px;height:8px;border-radius:50%;background:#DCDDE6;display:block"></i></div>' + (meNext ? face(IMG.me, 40) : '') + '</div>';
    }
    h += '</div>';
    if(!d6.typing){
      h += '<div class="card" style="margin:16px 18px 0;padding:14px 16px;border-radius:20px;animation:pop .3s"><p style="font-size:16px;font-weight:700">' + rich(it.q) + '</p></div>' + optsHTML(it, it.options.every(function(o){ return plain(o).length <= 8; })) + foot('확인', R.d.sel !== null, 'check');
    }
  }
  else if(tp === 'book'){
    var yr = (String(it.src || '').match(/(1[5-9]\d\d)/) || [])[1] || '';
    var srcShort = String(it.src || '').replace(/^.*?\(/, '').replace(/\)\s*,?\s*/, ' · ').replace(/\s*\(\d{4}-\d\d-\d\d 판\)/, '');
    h += '<div style="display:flex;align-items:center;gap:12px;padding:14px 18px 0"><span style="width:48px;height:62px;border-radius:6px 12px 12px 6px;background:#B8573D;box-shadow:inset 5px 0 0 rgba(0,0,0,.18),0 4px 10px rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;color:#FFE9C2;flex:none">' + IC(55) + '</span><div><p style="font-size:17px;font-weight:900">' + esc(it.bookTitle || '') + '</p><p class="sub">' + [it.author, it.genre, yr].filter(Boolean).map(esc).join(' · ') + '</p></div></div>';
    h += '<div class="card" style="margin:14px 18px 0;padding:20px;background:#FFFCF5">' + (it.passage || []).map(function(p, k){ return '<p style="font-size:17px;line-height:1.9;color:#2B2A33' + (k ? ';margin-top:6px' : '') + '">' + rich(p) + '</p>'; }).join('') + (srcShort ? '<p style="font-size:11.5px;color:#6E7183;margin-top:10px">' + esc(srcShort) + '</p>' : '') + '</div>';
    h += '<p style="padding:16px 22px 0;font-size:16px;font-weight:700;line-height:1.5">' + rich(it.q) + '</p>' + optsHTML(it).replace('padding:16px 18px 0', 'padding:12px 18px 0') + foot('확인', R.d.sel !== null, 'check');
  }
  else if(tp === 'write'){
    var d7 = R.d, L7 = R.last;
    var def = it.vocabKind ? it.q : (it.hint || it.q), sentence = it.vocabKind ? (it.example || '___') : (it.frame || '___');
    var label = it.vocabKind ? it.vocabKind + ' · 뜻풀이' : (it.tag || '빈칸 쓰기');
    var box = L7 ? '<span style="display:inline-flex;vertical-align:middle;align-items:center;height:46px;padding:0 12px;border-radius:12px;background:' + (L7.ok ? '#18B47B' : '#E5484D') + ';color:#fff;font-weight:900">' + esc(d7.text || '　') + '</span>'
      : '<input id="wIn" data-a="winput" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="빈칸 답" value="' + esc(d7.text) + '" style="display:inline-block;vertical-align:middle;height:46px;width:' + Math.max(104, 40 + 22 * ((it.answer[0] || '').length)) + 'px;padding:0 12px;border-radius:12px;background:#EEF4FF;border:2px solid #6B5BEF;font:inherit;font-size:20px;font-weight:900;color:#3B2DB8;outline:none">';
    var sp = String(sentence).split('___');
    h += '<div class="card" style="margin:16px 18px 0;overflow:hidden;border-radius:26px"><div style="background:#F4F2FF;padding:20px 20px 18px;text-align:center"><span class="tag" style="background:#fff;height:24px;font-size:12px">' + esc(label) + '</span><p style="font-size:21px;font-weight:900;line-height:1.5;margin-top:10px;color:#2A2160">' + rich(def) + '</p></div><div style="padding:22px 20px 24px"><p style="font-size:20px;line-height:2;font-weight:500">' + rich(sp[0]) + ' ' + box + ' ' + rich(sp.slice(1).join('___')) + '</p></div></div>';
    if(!L7){
      h += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:16px 18px 0"><button type="button" data-a="w-hint" class="card" style="position:relative;height:72px;border:0;border-radius:18px;font:inherit;font-size:14px;font-weight:700;color:#4B3BC9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px' + (d7.hint ? ';opacity:.55' : '') + '"><span class="key" style="position:absolute;left:10px;top:-10px">' + (d7.hint ? 0 : 1) + '</span>' + IC(61) + '첫 글자 힌트</button><button type="button" data-a="w-read" class="card" style="position:relative;height:72px;border:0;border-radius:18px;font:inherit;font-size:14px;font-weight:700;color:#4B3BC9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px"><span class="key" style="position:absolute;left:10px;top:-10px">2</span>' + IC(62) + '뜻 읽어 주기</button></div>';
      h += '<p class="sub" style="padding:14px 20px 0;line-height:1.5">' + (d7.hint ? '첫 글자 힌트를 써서 이 문항은 0점이에요.' : '띄어쓰기가 조금 달라도 낱말이 맞으면 정답으로 쳐요. 힌트를 쓰면 0점이에요.') + '</p>';
    }
    h += foot('확인', true, 'check', false);
  }
  else {
    h += bubble('이 문항 종류는 시안에 아직 없어요.') + foot('다음', true, 'skip', false);
  }
  if(R.last) h += fbHTML(it);
  h += '</div>';
  return h;
}

/* ---------- 채점 ---------- */
function grade(){
  var it = cur(), d = R.d, ok = false, picked = null, mine = '';
  if(it.type === 'mc' || it.type === 'dialog' || it.type === 'book'){ picked = d.sel; ok = picked === it.a; mine = picked; }
  else if(it.type === 'ox'){ picked = d.sel; ok = picked === !!it.a; }
  else if(it.type === 'blank'){ ok = d.slots.every(function(v, i){ return String(it.chips[v]).trim() === String(it.a[i]).trim(); }); }
  else if(it.type === 'order'){ ok = d.placed.length === it.answer.length && d.placed.every(function(ci, p){ return it.cards[ci] === it.cards[it.answer[p]]; }); }
  else if(it.type === 'match'){ ok = it.pairs.every(function(p, i){ return d.map[i] !== undefined && it.pairs[d.map[i]][1] === p[1]; }); }
  else if(it.type === 'stack'){ ok = d.res.every(function(r){ return r.ok; }); }
  else if(it.type === 'write'){
    var n = function(s){ return String(s || '').normalize('NFC').replace(/\s+/g, ''); };
    var hit = n(d.text) && it.answer.some(function(a){ return n(a) === n(d.text); });
    ok = !!hit && !d.hint;
  }
  R.last = { ok: ok, picked: picked };
  R.hits[R.i] = ok;
  if(ok){ R.streak++; R.xp += 10; S.xp += 10; if(!R.st.sp && !R.review && !R.test) S.q.gen[it.id] = 1; }
  else { R.streak = 0; R.wrongs.push(it); S.hearts = Math.max(0, S.hearts - 1); }
  save(); render();
  try{ if(navigator.vibrate && !ok) navigator.vibrate(60); }catch(e){}
}
function answerText(it){
  if(it.type === 'blank') return it.a.join(', ');
  if(it.type === 'order') return it.answer.map(function(i){ return it.cards[i]; }).join(' ');
  if(it.type === 'match') return it.pairs.map(function(p){ return plain(p[0]) + ' → ' + p[1]; }).join(' / ');
  if(it.type === 'write') return it.answer[0];
  if(it.type === 'stack') return '';
  return '';
}
function fbHTML(it){
  var L = R.last, ok = L.ok, exp = it.exp || '';
  var circ = ['①', '②', '③', '④', '⑤', '⑥'];
  if(ok){
    var line = '+10 XP' + (R.streak >= 2 ? ' · ' + R.streak + '문제 연속 정답' : '');
    return '<section class="fbs" aria-label="채점 결과" style="background:#E7F8F0;border-radius:28px 28px 0 0;padding:22px 20px 26px;box-shadow:0 -8px 24px rgba(15,138,92,.12)"><div style="display:flex;align-items:center;gap:12px"><span class="hop" style="width:48px;height:48px;border-radius:50%;background:#18B47B;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #0F8A5C;flex:none">' + IC(15) + '</span><div style="flex:1"><p style="font-size:22px;font-weight:900;color:#0B7A51">정답이에요!</p><p style="font-size:14px;color:#0B6A47;font-weight:700">' + line + '</p></div><span style="animation:pop .4s">' + IC(16) + '</span></div>' +
      (R.showExp && exp ? expBox(it, '#0B7A51') : '') +
      '<div style="display:flex;gap:10px;margin-top:18px">' + (exp ? '<button type="button" data-a="exp" class="btn" style="flex:1;background:#fff;color:#0B7A51;border:2px solid #BFEBD8;box-shadow:0 4px 0 #BFEBD8">' + (R.showExp ? '해설 접기' : '해설 보기') + '</button>' : '') + '<button type="button" data-a="next" class="btn b-grn" style="flex:1.4">계속하기</button></div></section>';
  }
  var sub = '';
  if(L.picked !== null && L.picked !== undefined && it.options) sub = '고른 답 ' + circ[L.picked] + ' ' + plain(it.options[L.picked]) + ' · 정답 ' + circ[it.a] + ' ' + plain(it.options[it.a]);
  else if(it.type === 'ox') sub = '고른 답 ' + (L.picked ? 'O' : 'X') + ' · 정답 ' + (it.a ? 'O' : 'X');
  else if(it.type === 'write') sub = (R.d.hint && it.answer.some(function(a){ return a.replace(/\s/g, '') === R.d.text.replace(/\s/g, ''); }) ? '힌트를 써서 0점 · ' : '') + '정답 ' + it.answer[0];
  else if(answerText(it)) sub = '정답 ' + answerText(it);
  else sub = '틀린 카드가 있어요';
  var showE = R.showExp !== 'closed';
  return '<section class="fbs" aria-label="채점 결과" style="background:#FDEDED;border-radius:28px 28px 0 0;padding:20px 20px 26px;box-shadow:0 -8px 24px rgba(201,56,61,.12);max-height:70dvh;overflow:auto"><div style="display:flex;align-items:center;gap:12px"><span class="shake" style="width:48px;height:48px;border-radius:50%;background:#E5484D;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #B8353A;flex:none">' + IC(18) + '</span><div><p style="font-size:22px;font-weight:900;color:#A52A30">아쉬워요</p><p style="font-size:14px;color:#8F2328;font-weight:700">' + esc(sub) + '</p></div></div>' +
    (showE && exp ? expBox(it, '#4B3BC9') : '') +
    '<div style="display:flex;gap:10px;margin-top:16px">' + (exp ? '<button type="button" data-a="exp2" class="btn" style="flex:1;background:#fff;color:#A52A30;border:2px solid #F6C9CB;box-shadow:0 4px 0 #F6C9CB">' + (showE ? '해설 접기' : '해설 보기') + '</button>' : '') + '<button type="button" data-a="next" class="btn b-red" style="flex:1.4">계속하기</button></div></section>';
}
function expBox(it, col){ return '<div style="margin-top:14px;background:#fff;border-radius:18px;padding:14px 16px"><p style="font-size:13px;font-weight:900;color:' + col + '">해설' + (it.base ? ' · ' + esc(it.base) : '') + '</p><p style="font-size:14.5px;line-height:1.65;margin-top:6px">' + rich(it.exp) + '</p></div>'; }
function next(){
  R.i++;
  if(R.i >= R.len){ finish(); return; }
  newDraft(); saveP(); render(); window.scrollTo(0, 0);
}
function finish(){
  var c = R.hits.filter(Boolean).length, pct = Math.round(c * 100 / R.len);
  R.pct = pct; R.secs = Math.round((Date.now() - R.t0) / 1000);
  if(!R.review && !R.test){
    S.partial = null;
    S.q.rounds[R.st.id + '_' + R.round] = 1; if(R.st.sp) S.q.sp = 1;
    var bk = R.st.id + '_' + R.round; S.best[bk] = Math.max(S.best[bk] || 0, pct); S.best[R.st.id] = Math.max(S.best[R.st.id] || 0, pct);
    if(pct >= 80) S.done[R.st.id] = Math.max(S.done[R.st.id] || 0, R.round);
    if(pct === 100){ S.xp += 20; R.xp += 20; }
  }
  save(); go('result');
}
function resultView(){
  var pct = R.pct || 0, c = R.hits.filter(Boolean).length, stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
  var title = pct === 100 ? '모두 맞혔어요!' : pct >= 90 ? '아주 좋아요!' : pct >= 80 ? '잘했어요!' : pct >= 50 ? '조금만 더!' : '다시 해 봐요';
  var st = R.st, t = T(stTopic(st));
  var conf = [[40, 70, 10, '#FFC531'], [330, 90, 12, '#6B5BEF'], [70, 200, 8, '#F0565B'], [318, 220, 10, '#18B47B'], [190, 50, 8, '#2D9CDB'], [110, 120, 14, '#C9C1FF'], [285, 150, 7, '#FFC531']];
  var h = '<div class="ph scr" style="align-items:center;overflow:hidden">' + (pct >= 70 ? conf.map(function(q){ return '<i aria-hidden="true" style="position:absolute;left:' + (q[0] / 390 * 100) + '%;top:' + q[1] + 'px;width:' + q[2] + 'px;height:' + q[2] + 'px;border-radius:3px;background:' + q[3] + ';transform:rotate(25deg);animation:pop .5s ' + (Math.random() * .4).toFixed(2) + 's both"></i>'; }).join('') : '');
  h += '<div style="position:relative;margin-top:70px;width:170px;height:170px;border-radius:50%;background:#EEEBFF;display:flex;align-items:center;justify-content:center;animation:pop .45s">' + face(P('seoyun', pct === 100 ? 'cheer' : pct >= 80 ? 'joy' : pct < 50 ? 'sad' : 'talk', 'full'), 146) + '<span style="position:absolute;right:-6px;bottom:6px;background:#FFC531;color:#5A3A00;font-weight:900;border-radius:14px;padding:6px 10px;font-size:15px;box-shadow:0 3px 0 #E0A100">' + pct + '점</span></div>';
  h += '<div style="display:flex;gap:6px;margin-top:20px">' + [0, 1, 2].map(function(i){ var s = IC(i === 1 ? 73 : 72); if(i >= stars) s = IC(74).replace(i === 1 ? 'width="40" height="40"' : 'x', i === 1 ? 'width="46" height="46"' : 'x'); return '<span style="animation:pop .4s ' + (0.3 + i * 0.15) + 's both">' + s + '</span>'; }).join('') + '</div>';
  h += '<h1 style="font-size:28px;font-weight:900;margin-top:10px">' + title + '</h1><p class="sub" style="margin-top:4px;font-size:14px">' + esc(t.name) + ' · ' + esc(st.sp ? SP[st.sp] + ' 스페셜' : LV[st.level] + ' ' + st._no + '단계') + ' · ' + R.round + '회차 · 정답 ' + c + '/' + R.len + '</p>';
  var mm = Math.floor(R.secs / 60), ss = ('0' + (R.secs % 60)).slice(-2);
  h += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:100%;padding:22px 18px 0">' + [[75, '#FFF4D6', '#9D6700', '얻은 XP', R.xp], [76, '#E4F1FB', '#1E6FA8', '정답률', pct + '%'], [69, '#E7F8F0', '#0B7A51', '걸린 시간', mm + ':' + ss]].map(function(x){
    return '<div style="background:#fff;border-radius:18px;padding:12px 6px;text-align:center;box-shadow:0 1px 2px rgba(30,32,48,.05),0 6px 16px rgba(30,32,48,.05)"><span style="width:34px;height:34px;border-radius:11px;background:' + x[1] + ';color:' + x[2] + ';display:inline-flex;align-items:center;justify-content:center">' + IC(x[0]) + '</span><p style="font-size:12px;color:#5F6375;margin-top:6px">' + x[3] + '</p><p style="font-size:22px;font-weight:900;color:' + x[2] + '">' + x[4] + '</p></div>';
  }).join('') + '</div>';
  var list = seq(st.level, stTopic(st)), idx = list.map(function(s){ return s.id; }).indexOf(st.id), nxt = list[idx + 1];
  var pass = pct >= 80 || R.test;
  h += '<div style="display:flex;flex-direction:column;gap:12px;width:100%;padding:26px 18px 0">';
  if(R.review || R.test) h += '<a data-a="to-map" class="btn b-pri">지도로 돌아가기</a>';
  else if(pass && nxt) h += '<a data-a="open-stage" data-id="' + nxt.id + '" class="btn b-pri">다음 단계로 · ' + esc(nxt.title.length > 14 ? nxt.title.slice(0, 13) + '…' : nxt.title) + '</a>';
  else if(pass) h += '<a data-a="to-map" class="btn b-pri">지도로 돌아가기</a>';
  else h += '<a data-a="retry" class="btn b-pri">다시 풀기 · 80점이면 통과</a>';
  if(!R.review && !R.test){
    var canNext = pass && R.round < 3 && stageItems(st, R.round + 1).length;
    h += '<div style="display:flex;gap:10px"><a data-a="retry" class="btn b-gho" style="flex:1;font-size:15px">' + IC(19) + '다시 풀기</a>' + (canNext ? '<a data-a="start" data-id="' + st.id + '" data-r="' + (R.round + 1) + '" class="btn b-gho" style="flex:1;font-size:15px">' + (R.round + 1) + '회차 풀기</a>' : '<a data-a="to-map" class="btn b-gho" style="flex:1;font-size:15px">지도로</a>') + '</div>';
  }
  if(R.wrongs.length && !R.review) h += '<a data-a="review" style="text-align:center;color:#4B3BC9;font-weight:700;font-size:15px;padding:8px;text-decoration:none;cursor:pointer">틀린 문제 ' + R.wrongs.length + '개 다시 보기</a>';
  h += '</div></div>';
  return h;
}
function dialogPlay(){
  var it = cur(), myR = R, myI = R.i;
  function step(){
    if(R !== myR || R.i !== myI || !R.d || R.d.shown === undefined) return;
    var d = R.d;
    if(d.shown < it.lines.length){ d.typing = true; render(); setTimeout(function(){ if(R !== myR || R.i !== myI) return; d.shown++; d.typing = d.shown < it.lines.length; render(); setTimeout(step, 650); }, 700); }
    else { d.typing = false; render(); }
  }
  setTimeout(step, 250);
}

/* ---------- 미니게임 (시안 17~22) ---------- */
var GT = { pos: '품사', morph: '형태소', syn: '문장 성분' };
function gamesView(){
  var lv = S.gLv || 1, tp = S.gTp || 'pos';
  var h = '<div class="ph scr"><div style="padding:18px 20px 0;display:flex;align-items:center;justify-content:space-between"><h1 style="font-size:24px;font-weight:900">미니게임</h1><span class="card" style="display:flex;align-items:center;gap:6px;height:38px;padding:0 12px;border-radius:12px;font-weight:900;font-size:15px;color:#1E2030">' + IC(33) + '오늘 최고 ' + (S.gBest || 0) + '</span></div>';
  h += '<div style="display:flex;gap:8px;padding:12px 18px 0"><button type="button" data-a="g-lv" class="card" style="height:40px;border:0;border-radius:12px;padding:0 12px;font:inherit;font-size:14px;font-weight:700;display:flex;align-items:center;gap:4px;color:#1E2030">수준 · ' + LV[lv] + IC(34) + '</button><button type="button" data-a="g-tp" class="card" style="height:40px;border:0;border-radius:12px;padding:0 12px;font:inherit;font-size:14px;font-weight:700;display:flex;align-items:center;gap:4px;color:#1E2030">주제 · ' + GT[tp] + IC(34) + '</button></div>';
  h += '<p class="sub" style="padding:10px 20px 0">푼 단계가 많을수록 함정 낱말이 늘고 시간이 짧아져요.</p>';
  var tiles = [['mole', '#FFE9E3', 35, '두더지 잡기', '#B33B2E', '미션 카드만 콩!'], ['mem', '#FFF1DB', 36, '짝 맞추기', '#9A5A00', '낱말과 답 짝 찾기'], ['relay', '#E2F6EA', 37, '고양이와 달리기', '#17784A', '먼저 다섯 칸 가면 승리'], ['cookie', '#E6F0FF', 38, '도토리 행운 쿠키', '#1F5FAF', '쓰다듬고 행운 뽑기']];
  h += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:14px 18px 0">' + tiles.map(function(x){
    return '<a data-a="game" data-g="' + x[0] + '" style="border-radius:24px;background:' + x[1] + ';padding:16px;text-decoration:none;color:#1E2030;display:flex;flex-direction:column;justify-content:space-between;gap:8px;min-height:158px;cursor:pointer"><span style="display:flex">' + IC(x[2]) + '</span><span><b style="font-size:16px;display:block">' + x[3] + '</b><span style="font-size:12.5px;color:' + x[4] + ';font-weight:700">' + x[5] + '</span></span></a>';
  }).join('') + '<a data-a="game" data-g="claw" style="grid-column:1 / -1;border-radius:24px;background:#F1E9FF;padding:16px;text-decoration:none;color:#1E2030;display:flex;flex-direction:row;align-items:center;gap:8px;min-height:104px;cursor:pointer"><span style="display:flex">' + IC(39) + '</span><span><b style="font-size:16px;display:block">인형 뽑기</b><span style="font-size:12.5px;color:#6236B8;font-weight:700">미션 인형을 집어라</span></span></a></div>';
  h += tabs(2) + '</div>';
  return h;
}
function gpool(){ var P = window.KGV2_MGPOOL || {}; var lv = S.gLv || 1, tp = S.gTp || 'pos'; return ((P[tp] || {})[lv] || (P[tp] || {})[1] || []).filter(function(x){ return x && x.w && x.ans; }); }
function gq(n){
  var pool = gpool(), it = pick(pool), ans = {};
  pool.forEach(function(x){ ans[x.ans] = 1; });
  var others = shuffle(Object.keys(ans).filter(function(a){ return a !== it.ans; })).slice(0, (n || 3) - 1);
  return { w: it.w, ans: it.ans, trap: it.trap, opts: shuffle(others.concat([it.ans])) };
}
function gHead(title, chipTxt, chipCol, icon){
  return '<div style="display:flex;align-items:center;gap:8px;padding:14px 12px 0"><a data-a="g-quit" class="ib" aria-label="게임 그만하기" style="cursor:pointer">' + IC(11) + '</a><h1 style="flex:1;font-size:18px;font-weight:900">' + title + '</h1><span class="card" style="display:flex;align-items:center;gap:6px;height:38px;padding:0 12px;border-radius:12px;font-weight:900;font-size:15px;color:' + chipCol + '">' + IC(icon) + '<span data-gt>' + chipTxt + '</span></span></div>';
}
function gEnd(msg, sub, mood){
  return '<div class="sheetbg" style="background:rgba(24,24,40,.35)"></div><section class="sheet" style="text-align:center;padding:26px 20px 30px">' + face(P('seoyun', mood || 'joy', 'full'), 110, 'margin:0 auto;animation:pop .4s') + '<h1 style="font-size:24px;font-weight:900;margin-top:14px">' + msg + '</h1><p class="sub" style="margin-top:6px;font-size:14px">' + sub + '</p><div style="display:flex;gap:10px;margin-top:20px"><a data-a="g-quit" class="btn b-gho" style="flex:1">미니게임으로</a><a data-a="g-again" class="btn b-pri" style="flex:1.3">다시 하기</a></div></section>';
}
function startGame(g){
  stopGame();
  G = { g: g, score: 0, over: false };
  if(g === 'relay'){ G.me = 0; G.cat = 0; G.q = gq(3); G.sel = null; G.left = 10; G.tick = setInterval(function(){ if(G.over) return; var full = false; G.left--; G.catT = (G.catT || 0) + 1; if(G.catT >= 4){ G.catT = 0; G.cat++; full = true; } if(G.left <= 0){ G.left = 10; G.q = gq(3); full = true; } if(G.cat >= 5){ G.over = 'lose'; full = true; } if(full) render(); else gt(G.left + '초'); }, 1000); }
  if(g === 'claw'){ G.chances = 3; clawRound(); }
  if(g === 'mole'){ G.time = 30; G.combo = 0; G.mission = pick(Object.keys(gpool().reduce(function(o, x){ o[x.ans] = 1; return o; }, {}))); G.holes = [null, null, null, null, null, null, null, null, null]; G.tick = setInterval(moleTick, 900); G.clock = setInterval(function(){ if(G.over) return; G.time--; if(G.time <= 0){ G.over = 'end'; render(); } else gt('0:' + ('0' + G.time).slice(-2)); }, 1000); moleTick(); }
  if(g === 'mem'){ var pool = shuffle(gpool()), seen = {}, pairs = []; pool.forEach(function(x){ if(pairs.length < 6 && !seen[x.ans] && !seen[x.w]){ seen[x.ans] = 1; seen[x.w] = 1; pairs.push(x); } }); G.cards = shuffle(pairs.reduce(function(a, x, i){ a.push({ t: x.w, k: i }); a.push({ t: x.ans, k: i }); return a; }, [])); G.open = []; G.found = {}; G.miss = 0; G.time = 0; G.clock = setInterval(function(){ if(!G.over){ G.time++; gt(Math.floor(G.time / 60) + ':' + ('0' + (G.time % 60)).slice(-2)); } }, 1000); G.note = null; }
  if(g === 'cookie'){ G.left = 3; G.stage = 0; G.q = gq(2); G.fortune = pick(['조사 하나가 문장을 살려 줄 거예요.', '오늘은 관형사처럼 남을 꾸며 주면 좋은 날이에요.', '부사처럼 꼭 필요한 곳에 힘을 보태 보세요.', '감탄사처럼 기쁜 소리를 낼 일이 생겨요.', '어미 하나 바꾸면 뜻이 달라지듯, 작은 변화가 큰 차이를 만들어요.']); }
  go('game');
}
function gt(t){ var e = document.querySelector('[data-gt]'); if(e) e.textContent = t; }
function stopGame(){ if(G){ clearInterval(G.tick); clearInterval(G.clock); } }
function clawRound(){ var pool = gpool(), keys = Object.keys(pool.reduce(function(o, x){ o[x.ans] = 1; return o; }, {})); G.mission = pick(keys); var right = shuffle(pool.filter(function(x){ return x.ans === G.mission; })).slice(0, 2), wrong = shuffle(pool.filter(function(x){ return x.ans !== G.mission; })).slice(0, 5 - right.length); G.dolls = shuffle(right.concat(wrong)); G.pos = 2; G.drop = false; G.msg = null; }
function moleTick(){ if(!G || G.over) return; var pool = gpool(); G.holes = G.holes.map(function(h){ return h && h.age < 2 ? { w: h.w, ans: h.ans, age: h.age + 1 } : null; }); var free = G.holes.map(function(h, i){ return h ? -1 : i; }).filter(function(i){ return i >= 0; }); for(var k = 0; k < 2 && free.length; k++){ var i = free.splice(Math.floor(Math.random() * free.length), 1)[0]; var x = Math.random() < .45 ? pick(pool.filter(function(p){ return p.ans === G.mission; })) : pick(pool); G.holes[i] = { w: x.w, ans: x.ans, age: 0 }; } render(); }
var CAT = 32, STAR31 = 31;
function gameView(){
  var g = G.g, h = '';
  if(g === 'relay'){
    h += '<div class="ph" style="background:#EEF8F1">' + gHead('고양이와 달리기', G.left + '초', '#17784A', 27);
    var lane = function(who){ var pos = who === 'me' ? G.me : G.cat, c = ''; for(var i = 0; i < 6; i++){ var goal = i === 5; c += '<span style="flex:1;height:56px;border-radius:14px;background:' + (goal ? '#FFF4D6' : '#FFFFFF') + ';display:flex;align-items:center;justify-content:center;position:relative">' + (i === pos ? (who === 'me' ? face(IMG.me, 46) : IC(CAT)) : goal ? '<span style="color:#C98A00">' + IC(STAR31) + '</span>' : '') + '</span>'; } return c; };
    h += '<div style="padding:14px 18px 0;display:flex;flex-direction:column;gap:10px"><p class="lbl" style="padding-left:4px">나</p><div style="display:flex;gap:6px;padding:6px;border-radius:18px;background:#D4F0DE">' + lane('me') + '</div><p class="lbl" style="padding-left:4px">고양이</p><div style="display:flex;gap:6px;padding:6px;border-radius:18px;background:#E4E5EE">' + lane('cat') + '</div></div>';
    h += '<div class="card" style="margin:18px 18px 0;padding:18px;text-align:center"><p class="lbl">한 문제 맞히면 한 칸!</p><p style="font-size:24px;font-weight:900;margin-top:8px"><span class="ul">' + esc(G.q.w) + '</span></p><p class="sub" style="margin-top:4px">이 말의 ' + (S.gTp === 'syn' ? '문장 성분' : S.gTp === 'morph' ? '형태소 갈래' : '품사') + '는?</p></div>';
    h += '<div style="display:flex;flex-direction:column;gap:10px;padding:14px 18px 0">' + G.q.opts.map(function(o, i){ var cls = 'opt' + (G.flash && G.flash.v === o ? (G.flash.ok ? ' ok' : ' no') : ''); return '<button class="' + cls + '" type="button" data-a="r-ans" data-v="' + esc(o) + '">' + key(i + 1) + '<span>' + esc(o) + '</span></button>'; }).join('') + '</div>';
    if(G.over) h += gEnd(G.over === 'win' ? '이겼어요!' : '고양이가 먼저 왔어요', '맞힌 문제 ' + G.score + '개', G.over === 'win' ? 'cheer' : 'sad');
    h += '</div>';
  }
  if(g === 'claw'){
    var xs = [14, 86, 178, 248, 120], bs = [8, 20, 6, 18, 78], cols = ['#FFC531', '#F0565B', '#2D9CDB', '#18B47B', '#9A5CF0'];
    var dollX = function(i){ return [44, 120, 205, 280, 155][i]; };
    h += '<div class="ph" style="background:#F5F0FF">' + gHead('인형 뽑기', '남은 기회 ' + G.chances, '#6236B8', 19);
    h += '<div class="card" style="margin:14px 18px 0;padding:14px 16px;display:flex;align-items:center;gap:12px"><span style="width:42px;height:42px;border-radius:14px;background:#F1E9FF;color:#6236B8;display:flex;align-items:center;justify-content:center">' + IC(20) + '</span><div><p class="lbl">미션</p><p style="font-size:17px;font-weight:900">‘' + esc(G.mission) + '’ 인형을 집어라</p></div><span style="margin-left:auto;font-weight:900;color:#6236B8">' + G.score + '개</span></div>';
    h += '<div style="margin:14px 18px 0;border-radius:30px;background:#8E5BE8;padding:14px;box-shadow:0 8px 0 #6236B8"><div style="position:relative;height:330px;border-radius:20px;background:linear-gradient(#EAF6FF,#D8ECFF);overflow:hidden"><span style="position:absolute;left:0;right:0;top:0;height:10px;background:#B9C3D6"></span>';
    h += '<div style="position:absolute;left:' + (dollX(G.pos) - 35) + 'px;top:' + (G.drop ? 190 : 6) + 'px;transition:left .3s,top .5s">' + IC(21) + '</div>';
    G.dolls.forEach(function(x, i){ if(!x) return; var w = x.w.length > 2 ? 86 : 66; h += '<span style="position:absolute;left:' + (dollX(i) - w / 2) + 'px;bottom:' + bs[i] + 'px;width:' + w + 'px;height:66px;border-radius:33px;background:' + cols[i] + ';color:#fff;font-weight:900;font-size:' + (x.w.length > 2 ? 15 : 20) + 'px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -6px 0 rgba(0,0,0,.15)">' + esc(x.w) + '</span>'; });
    if(G.msg) h += '<div style="position:absolute;left:16px;right:16px;top:120px;text-align:center"><span class="bub" style="display:inline-block;font-weight:900;font-size:16px;animation:pop .3s">' + esc(G.msg) + '</span></div>';
    h += '</div></div>';
    h += '<div style="display:flex;gap:10px;padding:22px 18px 0"><button type="button" data-a="c-l" class="btn b-gho" aria-label="왼쪽으로" style="width:64px;padding:0">' + IC(22) + '</button><button type="button" data-a="c-go" class="btn b-pri" style="flex:1">집기</button><button type="button" data-a="c-r" class="btn b-gho" aria-label="오른쪽으로" style="width:64px;padding:0">' + IC(23) + '</button></div>';
    if(G.over) h += gEnd('기회를 다 썼어요', '집은 인형 ' + G.score + '개');
    h += '</div>';
  }
  if(g === 'mole'){
    h += '<div class="ph" style="background:#EAF6E6">' + gHead('두더지 잡기', '0:' + ('0' + Math.max(0, G.time)).slice(-2), '#B33B2E', 27);
    h += '<div class="card" style="margin:14px 18px 0;padding:16px;display:flex;align-items:center;gap:12px;background:#fff"><span style="width:44px;height:44px;border-radius:14px;background:#FFE9E3;color:#B33B2E;display:flex;align-items:center;justify-content:center">' + IC(29) + '</span><div style="flex:1"><p class="lbl">미션</p><p style="font-size:18px;font-weight:900">‘' + esc(G.mission) + '’ 카드만 콩!</p></div></div>';
    h += '<div style="display:flex;justify-content:space-between;padding:14px 22px 0"><span style="font-weight:900;font-size:18px">점수 ' + G.score + '</span><span style="font-weight:900;font-size:16px;color:#C9661A">' + (G.combo >= 2 ? G.combo + ' 콤보' : '') + '</span></div>';
    h += '<div style="margin:12px 18px 0;border-radius:28px;background:#7BC86C;padding:18px 10px 14px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;box-shadow:inset 0 -8px 0 rgba(0,0,0,.08)">' + G.holes.map(function(x, i){
      return '<div data-a="mole" data-i="' + i + '" style="position:relative;height:104px;display:flex;align-items:flex-end;justify-content:center;cursor:pointer">' + (x ? '<div style="position:absolute;bottom:18px;display:flex;flex-direction:column;align-items:center;' + (x.age ? '' : 'animation:pop .25s') + '"><span style="background:#fff;border:2px solid #E8E9F0;border-radius:10px;padding:2px 10px;font-weight:900;font-size:16px;margin-bottom:-6px;position:relative;z-index:1;white-space:nowrap">' + esc(x.w) + '</span>' + IC(30) + '</div>' : '') + '<span style="width:92px;max-width:100%;height:30px;border-radius:50%;background:#5C3B26;box-shadow:inset 0 6px 0 rgba(0,0,0,.25)"></span></div>';
    }).join('') + '</div>';
    h += '<p class="sub" style="text-align:center;padding:16px 24px 0;line-height:1.5">' + esc(G.note || '미션과 같은 ' + (S.gTp === 'syn' ? '문장 성분' : '갈래') + '의 낱말만 누르세요. 다른 낱말을 누르면 콤보가 끊겨요.') + '</p>';
    if(G.over) h += gEnd('시간 끝!', '점수 ' + G.score);
    h += '</div>';
  }
  if(g === 'mem'){
    var nf = Object.keys(G.found).length;
    h += '<div class="ph" style="background:#FFF6EA">' + gHead('짝 맞추기', Math.floor(G.time / 60) + ':' + ('0' + (G.time % 60)).slice(-2), '#9A5A00', 27);
    h += '<div style="display:flex;justify-content:space-between;align-items:center;padding:16px 22px 0"><span style="font-weight:900;font-size:17px">찾은 짝 ' + nf + ' / ' + (G.cards.length / 2) + '</span><span class="lbl">틀린 횟수 ' + G.miss + '</span></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:14px 18px 0">' + G.cards.map(function(c, i){
      var f = G.found[c.k], o = G.open.indexOf(i) >= 0;
      if(f) return '<button type="button" disabled style="height:104px;border-radius:18px;border:2.5px solid #A6E3C9;background:#EBF9F3;font:inherit;font-size:' + (c.t.length > 3 ? 16 : 20) + 'px;font-weight:900;color:#0B7A51;opacity:.8">' + esc(c.t) + '</button>';
      if(o) return '<button type="button" style="height:104px;border-radius:18px;border:2.5px solid #F2913A;background:#fff;box-shadow:0 4px 0 #F2913A;font:inherit;font-size:' + (c.t.length > 3 ? 16 : 20) + 'px;font-weight:900;color:#1E2030;animation:pop .2s">' + esc(c.t) + '</button>';
      return '<button type="button" data-a="flip" data-i="' + i + '" aria-label="뒤집힌 카드" style="height:104px;border-radius:18px;border:0;background:#F2913A;box-shadow:0 4px 0 #C9661A;display:flex;align-items:center;justify-content:center"><span style="width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.55)"></span></button>';
    }).join('') + '</div>';
    if(G.note) h += '<div style="margin:16px 18px 0;border-radius:18px;background:' + (G.note.ok ? '#EBF9F3' : '#FDEDED') + ';color:' + (G.note.ok ? '#0B7A51' : '#A52A30') + ';padding:12px 14px;font-size:14px;font-weight:700;display:flex;gap:8px;align-items:center">' + IC(G.note.ok ? 14 : 28) + esc(G.note.t) + '</div>';
    if(G.over) h += gEnd('모두 찾았어요!', Math.floor(G.time / 60) + '분 ' + (G.time % 60) + '초 · 틀린 횟수 ' + G.miss);
    h += '</div>';
  }
  if(g === 'cookie'){
    h += '<div class="ph" style="background:#EEF4FF;align-items:center"><div style="width:100%">' + gHead('도토리 행운 쿠키', G.left + ' / 3', '#D9434A', 24) + '</div>';
    h += '<div style="margin-top:18px;position:relative;cursor:pointer" data-a="pet"><span class="' + (G.petAnim ? 'hop' : '') + '" style="display:block">' + IC(25) + '</span><div class="bub" style="position:absolute;left:96px;top:-4px;width:150px;font-size:14px;font-weight:700">' + (G.stage ? '고마워! 쿠키 하나 줄게' : '나를 세 번 쓰다듬어 줘!') + '</div></div>';
    if(G.stage){
      h += '<div style="margin-top:8px;display:flex;align-items:center;gap:6px;animation:pop .4s">' + IC(26) + '</div><div style="margin:6px 24px 0;align-self:stretch;background:#fff;border-radius:14px;padding:14px 16px;text-align:center;box-shadow:0 4px 0 #DCE6F7"><p class="lbl">오늘의 운세</p><p style="font-size:17px;font-weight:900;margin-top:4px;line-height:1.5">' + esc(G.fortune) + '</p></div>';
      h += '<div class="card" style="margin:16px 18px 0;padding:16px;align-self:stretch"><p style="font-size:13px;font-weight:900;color:#1F5FAF">보너스 문제 · 맞히면 XP 2배</p><p style="font-size:17px;font-weight:700;margin-top:6px">‘' + esc(G.q.w) + '’은(는)?</p><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px">' + G.q.opts.map(function(o, i){ var cls = 'opt' + (G.cAns ? (o === G.q.ans ? ' ok' : o === G.cAns ? ' no' : '') : ''); return '<button class="' + cls + '" type="button" data-a="ck-ans" data-v="' + esc(o) + '"' + (G.cAns ? ' disabled' : '') + '>' + key(i + 1) + '<span>' + esc(o) + '</span></button>'; }).join('') + '</div>' + (G.cAns ? '<button type="button" data-a="g-again" class="btn b-pri" style="width:100%;margin-top:14px">쿠키 하나 더</button>' : '') + '</div>';
    }
    h += '</div>';
  }
  return h;
}

/* ---------- 고정 화면(기록·나·순위표·설정) ---------- */
function staticView(name){ return '<div class="scr">' + window.SIAN_STATIC[name] + '</div>'; }

/* ---------- 시안 테스트 창 ---------- */
var TEST_TYPES = [['mc', '4지선다'], ['ox', 'O / X'], ['blank', '빈칸 채우기'], ['order', '카드 배열'], ['match', '짝짓기'], ['stack', '카드 더미'], ['mk', '중세 국어'], ['dialog', '대화형'], ['book', '책 읽기형'], ['write', '어휘형']];
function testSheet(){
  var h = '<div class="sheetbg" data-a="close-sheet"></div><section class="sheet" aria-label="시안 테스트"><span style="display:block;margin:0 auto;width:44px;height:5px;border-radius:99px;background:#DCDDE6"></span><h1 style="font-size:20px;font-weight:900;margin-top:14px">시안 테스트</h1><p class="sub" style="margin-top:4px;line-height:1.5">이 시안에서 푼 기록은 이 창을 닫으면 사라져요. 4차 베타 기록과 섞이지 않아요.</p>';
  h += '<p class="lbl" style="margin-top:16px">문항 종류별로 한 문제씩 풀기</p><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px">' + TEST_TYPES.map(function(x){ return '<button type="button" class="btn b-gho" data-a="test-type" data-t="' + x[0] + '" style="height:46px;font-size:15px">' + x[1] + '</button>'; }).join('') + '</div>';
  h += '<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px"><button type="button" class="btn ' + (S.allOpen ? 'b-pri' : 'b-gho') + '" data-a="all-open">' + (S.allOpen ? '모든 단계 열림 · 끄기' : '모든 단계 열기') + '</button><button type="button" class="btn b-gho" data-a="heart">하트 5개로 채우기</button><button type="button" class="btn b-gho" data-a="reset" style="color:#A52A30">처음 상태로 되돌리기</button></div></section>';
  return h;
}
function testType(t){
  loadLevel(1).then(function(){
    var found = null, st = null;
    var packs = t === 'mk' ? ['mk'] : t === 'dialog' || t === 'book' || t === 'write' ? ['special'] : ['pos', 'expr', 'morph', 'syn'];
    packs.forEach(function(p){ pack(1, p).forEach(function(s){
      if(found) return;
      if(t === 'write' && s.sp === 'write'){ var v = vocabItems(s, 1); if(v.length){ found = v[0]; st = s; } return; }
      (s.items || []).forEach(function(it){ if(!found && (it.type === t || (t === 'mk' && it.type === 'mc' && it.sent))){ found = it; st = s; } });
    }); });
    if(!found){ toast('이 종류의 문항을 찾지 못했어요'); return; }
    seq(1, stTopic(st));
    if(!st._no) st._no = 1;
    startRun(st, 1, [found], { test: true });
  });
}

/* ---------- 화면 전환 ---------- */
var hist = [];
function go(v, noPush){
  if(v === 'back'){ v = hist.pop() || 'home'; noPush = true; }
  else if(!noPush && S.view !== v && S.view !== 'quiz' && S.view !== 'result' && S.view !== 'game') hist.push(S.view);
  if(S.view === 'game' && v !== 'game') stopGame();
  S.view = v; sheet = (v === 'map' || v === 'home') ? sheet : null;
  render(); window.scrollTo(0, 0);
}
function render(){
  var v = S.view, h = '';
  if(v === 'home') h = homeView();
  else if(v === 'map') h = mapView();
  else if(v === 'quest') h = questView();
  else if(v === 'quiz') h = quizView();
  else if(v === 'result') h = resultView();
  else if(v === 'games') h = gamesView();
  else if(v === 'game') h = gameView();
  else if(v === 'record') h = staticView('Record');
  else if(v === 'me') h = staticView('Avatar');
  else if(v === 'rank') h = staticView('Rank');
  else if(v === 'settings') h = staticView('Settings');
  if(sheet === 'topic') h += topicSheet();
  else if(sheet === 'test') h += testSheet();
  else if(sheet === 'hint') h += hintSheet();
  else if(sheet && sheet.stage) h += stageSheet(sheet.stage);
  var foc = document.activeElement && document.activeElement.id === 'wIn';
  app.innerHTML = h;
  if(foc || (v === 'quiz' && cur() && cur().type === 'write' && !R.last)){ var w = document.getElementById('wIn'); if(w){ w.focus({ preventScroll: true }); try{ w.setSelectionRange(w.value.length, w.value.length); }catch(e){} } }
}
function hintSheet(){
  var st = R && R.st, c = (st && st.concept) || {};
  var it = cur();
  var h = '<div class="sheetbg" data-a="close-sheet"></div><section class="sheet" aria-label="힌트"><span style="display:block;margin:0 auto;width:44px;height:5px;border-radius:99px;background:#DCDDE6"></span><h1 style="font-size:20px;font-weight:900;margin-top:14px;display:flex;gap:8px;align-items:center">' + IC(54) + '힌트</h1>';
  h += '<div style="margin-top:12px;background:#F4F2FF;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:8px"><p style="font-size:15px;font-weight:900;color:#3B2DB8">' + esc(c.head || '이 단계의 개념') + '</p>' + (c.blocks || []).map(function(b){ return '<div style="background:#fff;border-radius:14px;padding:11px 13px"><p style="font-size:13px;font-weight:900;color:#4B3BC9">' + esc(b.b) + '</p><p style="font-size:14px;line-height:1.5;margin-top:2px">' + esc(b.p) + '</p></div>'; }).join('') + '</div>';
  h += '<button type="button" class="btn b-pri" data-a="close-sheet" style="width:100%;margin-top:16px">문제로 돌아가기</button></section>';
  return h;
}

/* ---------- 누르기 ---------- */
document.addEventListener('click', function(e){
  var el = e.target.closest('[data-go],[data-a],[data-tog],[data-seg]');
  if(!el) return;
  if(el.tagName === 'A') e.preventDefault();
  if(el.hasAttribute('data-tog')){ var on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on); el.style.background = on ? '#6B5BEF' : '#D3D5DF'; el.style.justifyContent = on ? 'flex-end' : 'flex-start'; return; }
  if(el.hasAttribute('data-seg')){ Array.prototype.forEach.call(el.parentNode.children, function(b){ var o = b === el; b.setAttribute('aria-pressed', o); b.style.background = o ? '#fff' : 'transparent'; b.style.color = o ? '#4B3BC9' : '#686C7E'; }); return; }
  var g = el.getAttribute('data-go');
  if(g){
    var map = { Main: 'home', Map: 'map', Games: 'games', Record: 'record', Avatar: 'me', Settings: 'settings', Rank: 'rank', Quest: 'quest' };
    g = map[g] || g;
    if(g === 'settings' && S.view === 'quiz'){ sheet = null; hist.push('quiz'); S.view = 'settings'; render(); return; }
    if(S.view === 'settings' && (g === 'home') && hist[hist.length - 1] === 'quiz'){ hist.pop(); S.view = 'quiz'; render(); return; }
    if(g === 'map') loadLevel(S.level).then(function(){ go('map'); });
    else go(g);
    return;
  }
  var a = el.getAttribute('data-a'), it = cur(), d = R && R.d;
  switch(a){
    case 'lv': S.level = +el.getAttribute('data-lv'); save(); loadLevel(S.level).then(render); render(); break;
    case 'topic': S.topic = el.getAttribute('data-t'); save(); sheet = null; loadLevel(S.level).then(function(){ go('map'); }); break;
    case 'topic-sheet': sheet = 'topic'; render(); break;
    case 'close-sheet': sheet = null; render(); break;
    case 'locked': toast('앞 단계를 끝내면 열려요'); break;
    case 'open-stage': var st = STAGE[+el.getAttribute('data-id')]; if(!st) return; if(!isOpen(st)){ toast('앞 단계를 80점 이상으로 끝내면 열려요'); return; } if(S.view !== 'map'){ S.topic = stTopic(st); S.level = st.level; S.view = 'map'; } sheet = { stage: st }; render(); break;
    case 'start': startRun(STAGE[+el.getAttribute('data-id')], +el.getAttribute('data-r')); break;
    case 'quit': if(R && !R.review && !R.test && R.i > 0) saveP(); S.view = 'map'; render(); break;
    case 'sel': if(R.last) return; d.sel = +el.getAttribute('data-i'); render(); break;
    case 'ox': if(R.last) return; d.sel = el.getAttribute('data-v') === '1'; render(); break;
    case 'chip': var ei = d.slots.indexOf(-1); if(ei < 0) return; d.slots[ei] = +el.getAttribute('data-i'); render(); break;
    case 'slot': if(R.last) return; var si = +el.getAttribute('data-i'); if(d.slots[si] >= 0){ d.slots[si] = -1; render(); } break;
    case 'place': if(d.placed.length >= it.answer.length) { toast('칸이 다 찼어요. 놓인 카드를 눌러 빼세요'); return; } d.placed.push(+el.getAttribute('data-i')); render(); break;
    case 'unplace': if(R.last) return; d.placed.splice(+el.getAttribute('data-p'), 1); render(); break;
    case 'mL': case 'mR':
      if(R.last) return;
      var mi = +el.getAttribute('data-i');
      if(a === 'mL'){ if(d.map[mi] !== undefined){ delete d.map[mi]; d.selL = null; render(); return; } d.selL = d.selL === mi ? null : mi; }
      else { var owner = null; Object.keys(d.map).forEach(function(l){ if(d.map[l] === mi) owner = l; }); if(owner !== null){ delete d.map[owner]; d.selR = null; render(); return; } d.selR = d.selR === mi ? null : mi; }
      if(d.selL !== null && d.selR !== null){ d.map[d.selL] = d.selR; d.selL = null; d.selR = null; }
      render(); break;
    case 'ssel': d.sel = el.getAttribute('data-v'); render(); break;
    case 'scheck':
      var c5 = d.cards[d.idx], ok5 = d.sel === c5.pos;
      d.res.push({ word: c5.word, ex: c5.ex, pos: c5.pos, mine: d.sel, ok: ok5 }); d.flash = ok5; render();
      setTimeout(function(){ if(!R || R.d !== d) return; d.flash = null; d.sel = null; if(d.idx < d.cards.length - 1){ d.idx++; render(); } else grade(); }, ok5 ? 650 : 1300);
      break;
    case 'w-hint': if(d.hint) return; d.hint = true; d.text = Array.from(String(it.answer[0]).replace(/\s/g, ''))[0]; render(); break;
    case 'w-read': try{ var u = new SpeechSynthesisUtterance(plain(it.vocabKind ? it.q : (it.hint || it.q))); u.lang = 'ko-KR'; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(err){ toast('이 기기에서는 읽어 주기가 안 돼요'); } break;
    case 'check': if(it.type === 'write'){ var w = document.getElementById('wIn'); d.text = w ? w.value : d.text; if(!d.text.trim()){ toast('낱말을 써 주세요'); return; } } grade(); break;
    case 'skip': R.hits[R.i] = true; next(); break;
    case 'exp': R.showExp = !R.showExp; render(); break;
    case 'exp2': R.showExp = R.showExp === 'closed' ? false : 'closed'; render(); break;
    case 'next': next(); break;
    case 'hint': sheet = 'hint'; render(); break;
    case 'retry': startRun(R.st, R.round); break;
    case 'review': var w2 = R.wrongs.slice(); var st2 = R.st, r2 = R.round; startRun(st2, r2, w2, { review: true }); break;
    case 'to-map': S.view = 'map'; sheet = null; render(); window.scrollTo(0, 0); break;
    case 'test': sheet = 'test'; render(); break;
    case 'test-type': sheet = null; testType(el.getAttribute('data-t')); break;
    case 'all-open': S.allOpen = !S.allOpen; save(); render(); break;
    case 'heart': S.hearts = 5; save(); toast('하트를 5개로 채웠어요'); sheet = null; render(); break;
    case 'reset': try{ sessionStorage.removeItem(KEY); }catch(err){} location.reload(); break;
    /* 게임 */
    case 'g-lv': S.gLv = (S.gLv || 1) % 4 + 1; render(); break;
    case 'g-tp': var ks = ['pos', 'morph', 'syn']; S.gTp = ks[(ks.indexOf(S.gTp || 'pos') + 1) % 3]; render(); break;
    case 'game': startGame(el.getAttribute('data-g')); break;
    case 'g-quit': stopGame(); if(G && G.score > (S.gBest || 0) && G.g !== 'mem') S.gBest = G.score * 10; G = null; S.view = 'games'; render(); break;
    case 'g-again': startGame(G.g); break;
    case 'r-ans':
      if(G.over || G.flash) return; var v = el.getAttribute('data-v'), okr = v === G.q.ans; G.flash = { v: v, ok: okr };
      if(okr){ G.me++; G.score++; } render();
      setTimeout(function(){ if(!G) return; G.flash = null; if(G.me >= 5){ G.over = 'win'; } else { G.q = gq(3); G.left = 10; } render(); }, 500);
      break;
    case 'c-l': if(G.drop || G.over) return; G.pos = Math.max(0, G.pos - 1); G.msg = null; render(); break;
    case 'c-r': if(G.drop || G.over) return; G.pos = Math.min(4, G.pos + 1); G.msg = null; render(); break;
    case 'c-go':
      if(G.drop || G.over) return; G.drop = true; render();
      setTimeout(function(){ if(!G) return; var x = G.dolls[G.pos]; if(x && x.ans === G.mission){ G.score++; G.msg = '‘' + x.w + '’ 성공! ' + x.ans + '예요'; G.dolls[G.pos] = null; } else { G.chances--; G.msg = x ? '‘' + x.w + '’은(는) ' + x.ans + '예요' : '빈자리예요'; } G.drop = false; if(G.chances <= 0) G.over = true; else if(!G.dolls.some(function(y){ return y && y.ans === G.mission; })) clawRound(); render(); }, 800);
      break;
    case 'mole':
      if(G.over) return; var hx = G.holes[+el.getAttribute('data-i')]; if(!hx) return;
      if(hx.ans === G.mission){ G.combo++; G.score += 10 * Math.max(1, G.combo); G.note = '‘' + hx.w + '’ 콩! ' + hx.ans + '예요'; } else { G.combo = 0; G.note = '‘' + hx.w + '’은(는) ' + hx.ans + '예요. 함정에 조심!'; }
      G.holes[+el.getAttribute('data-i')] = null; render(); break;
    case 'flip':
      var fi = +el.getAttribute('data-i'); if(G.open.length >= 2 || G.over) return; G.open.push(fi); render();
      if(G.open.length === 2){ var A = G.cards[G.open[0]], B = G.cards[G.open[1]]; setTimeout(function(){ if(!G) return; if(A.k === B.k){ G.found[A.k] = 1; G.note = { ok: true, t: '‘' + A.t + '’와 ‘' + B.t + '’ 짝을 찾았어요!' }; } else { G.miss++; G.note = { ok: false, t: '짝이 아니에요. 다시 찾아봐요!' }; } G.open = []; if(Object.keys(G.found).length === G.cards.length / 2){ G.over = true; clearInterval(G.clock); } render(); }, 700); }
      break;
    case 'pet': if(G.stage) return; G.left--; G.petAnim = true; render(); setTimeout(function(){ if(G) G.petAnim = false; }, 450); if(G.left <= 0){ G.stage = 1; setTimeout(render, 300); } break;
    case 'ck-ans': G.cAns = el.getAttribute('data-v'); if(G.cAns === G.q.ans){ S.xp += 20; toast('정답! +20 XP'); } render(); break;
  }
});
document.addEventListener('input', function(e){ if(e.target.id === 'wIn' && R && R.d) R.d.text = e.target.value; });
document.addEventListener('keydown', function(e){
  if(S.view !== 'quiz' || !R) return;
  if(e.key === 'Enter'){ var b = document.querySelector('[data-a="check"],[data-a="scheck"],[data-a="next"]'); if(b){ e.preventDefault(); b.click(); } }
  else if(/^[1-6]$/.test(e.key) && e.target.id !== 'wIn'){ var o = document.querySelectorAll('[data-a="sel"],[data-a="ssel"]')[+e.key - 1]; if(o) o.click(); }
});
window.addEventListener('popstate', function(){ if(sheet){ sheet = null; render(); } else if(S.view !== 'home'){ S.view = S.view === 'quiz' || S.view === 'result' ? 'map' : 'home'; render(); } history.pushState({}, ''); });
try{ history.pushState({}, ''); }catch(e){}

/* 시작 */
S.view = 'home';
render();
loadLevel(S.level).then(function(){ render(); var m = location.search.match(/[?&]t=(\w+)/); if(m) testType(m[1]); var gm = location.search.match(/[?&]g=(\w+)/); if(gm) startGame(gm[1]); });
window.SIAN = { S: S, go: go, render: render, testType: testType, get R(){ return R; } };
})();
