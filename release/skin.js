/* 4차 베타 새 화면 (2026-12-25)
   '문법 앱 새 디자인 시안' 28화면(작동 시안 v4/sian)의 모습을 4차 베타 앱에 그대로 입힌다.
   화면만 새로 그리고, 채점·기록·하트·퀘스트·XP는 앱의 원래 함수(doAction·gradeItem·finishRun 등)가 그대로 처리한다.
   라디오형과 어휘(지피티 어휘 시안) 문제 화면은 예전 화면을 그대로 쓴다. 설정의 '새 디자인'을 끄면 예전 모습으로 돌아간다. */
(function(){
'use strict';
var root = document.documentElement;
var IC = function(i){ return (window.SIAN_IC || [])[i] || ''; };
function P(who, mood, kind){ return 'img/poses/' + who + '_' + (mood || 'talk') + '_' + (kind || 'face') + '.webp' + (window.MG_VER || ''); }
function face(src, size, extra){ return '<img class="sk-face" src="' + src + '" alt="" style="width:' + size + 'px;height:' + size + 'px;box-shadow:0 0 0 3px #fff;' + (extra || '') + '">'; }
var GEAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
function meWho(){ try{ var a = JSON.parse(localStorage.getItem('kgrel_v1.v1.avatar.v1') || 'null'); return a && a.gender === 'hajun' ? 'hajun' : 'seoyun'; }catch(e){ return 'seoyun'; } }
function E(s){ return esc(s); }
function Rt(s){ return rich(s); }
var RDK = 'kgrel_v1.v1.rd.';
function rdGet(k, d){ try{ var v = localStorage.getItem(RDK + k); return v === null ? d : v; }catch(e){ return d; } }
function ON(){ return rdGet('off', '0') !== '1'; }
function calm(){ return root.hasAttribute('data-calm'); }
function n0(v){ v = parseInt(v, 10); return isNaN(v) ? 0 : v; }

var SK = { page: null, sheet: null, sel: null, key: '', flash: null, timer: null, last: '', fbInit: null, g: null, gctx: null };
var box = document.createElement('div');
box.id = 'sk';
function mount(){ if(!box.parentNode){ var a = document.getElementById('app'); if(a) document.body.insertBefore(box, a); else document.body.appendChild(box); } }
function sktoast(m){ try{ toast(m); }catch(e){} }
function act(name, attrs){
  var el = { getAttribute: function(k){ return attrs && attrs[k] !== undefined ? String(attrs[k]) : null; }, classList: { contains: function(){ return false; } } };
  try{ window.doAction(name, el); }catch(err){ try{ console.error(err); }catch(e){} sktoast('잠시 문제가 생겼어요: ' + err.message); }
}

/* ---------- 앱 데이터 읽기 ---------- */
function stInfo(m){ return levelInfo(m.level); }
function course(){ try{ return courseNow(); }catch(e){ return 'pos'; } }
function cInfo(id){ return courseInfo(id); }
function cName(id){ return String(cInfo(id).name).replace('·바른 문장', ''); }
function stTopicOf(m){ return m.topic === 'special' ? (m.slotTopic || 'pos') : m.topic; }
function stLabel(m){ return m.sp ? spLabel(m.sp) : levelInfo(m.level).name + ' ' + m.order + '단계'; }
function stTitle(m){ return specialTitle(m).replace(/\s*스페셜(?=\s*\d*$)/g, '').trim(); }
function spsAfter(m, c){
  return (MF.stages || []).filter(function(x){ return x.topic === 'special' && x.slotTopic === c && x.afterStageId === m.id && stageCountMeta(x).total > 0; })
    .sort(function(a, b){ return (a.order || 0) - (b.order || 0); });
}
function pathOf(level, c){
  var out = [];
  stagesOf(level, c).forEach(function(m){ out.push(m); spsAfter(m, c).forEach(function(s){ out.push(s); }); });
  return out;
}
/* 미니게임 자리: 다섯 게임을 길의 3·6·9·12·15번째 버튼 뒤에 둔다(길이 짧으면 마지막 버튼 뒤).
   게임은 바로 앞 버튼 3개를 모두 깨면 열린다. 게임 탭도 같은 규칙(mgSpotOpen)으로 잠근다. */
var MG_ORDER = ['mole', 'mem', 'relay', 'pet', 'claw'];
function mgSpots(list){
  var N = list.length, out = {};
  if(N < 3) return out;
  MG_ORDER.forEach(function(g, k){ var at = Math.min(3 * (k + 1), N) - 1; (out[at] = out[at] || []).push(g); });
  return out;
}
function mgSpotAfter(g, N){ var k = MG_ORDER.indexOf(g); return k < 0 || N < 3 ? -1 : Math.min(3 * (k + 1), N) - 1; }
function mgSpotOpenIn(list, g){
  var at = mgSpotAfter(g, list.length); if(at < 0) return list.length > 0 && list.every(function(x){ return isDone(x.id); }); /* 버튼이 3개보다 적으면 모두 깼을 때 열림 */
  for(var i = Math.max(0, at - 2); i <= at; i++) if(!isDone(list[i].id)) return false;
  return true;
}
function mgSpotOpen(g, lv, tp){
  try{ var list = pathOf(+lv || 1, (tp === 'special' || !tp) ? 'pos' : tp); return mgSpotOpenIn(list, g); }catch(e){ return false; }
}
function nowOf(list){
  for(var i = 0; i < list.length; i++){ var m = list[i]; if(m.status === 'ready' && isStageOpen(m) && !isDone(m.id)) return m; }
  return null;
}
function questState(){ try{ return kqRead(Date.now()); }catch(e){ return { counts: [[], [], []], extra: 0, pending: '' }; } }
function totalXP(){ var x = 0; try{ x = xp(); }catch(e){} return x + (questState().extra || 0); }
function heartsNow(){ try{ var h = heartsSync(); return h.free ? '∞' : h.hearts; }catch(e){ return 5; } }
function nick(){ try{ var o = JSON.parse(localStorage.getItem('kgrel_v1.rank.v1') || 'null'); return o && o.nick ? o.nick : ''; }catch(e){ return ''; } }
function bestOf(id){ var b = 0; for(var r = 1; r <= 3; r++) b = Math.max(b, num(K.best(id, r))); return b; }

/* ---------- 공통 조각 ---------- */
var TAB_ICON = [6, 53, 8, 9, 41];
var TROPHY_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>';
function tabs(on){
  /* M103: 하단 탭 바에 '리그' 탭(트로피 아이콘) 추가 — 모바일 360/390px 한 줄 맞춤 */
  var isLg = false; try{ isLg = !!(window.KGLeague && KGLeague.isOpen && KGLeague.isOpen() && SK.page === 'record'); }catch(e){}
  var names = ['홈', '학습', '게임', '기록', '리그', '나', '설정'], to = ['home', 'map', 'games', 'record', 'league', 'me', 'settings'];
  return '<nav class="sk-tabs sk-tabs-7" aria-label="아래 탭">' + names.map(function(n, i){
    var active = isLg ? (to[i] === 'league') : (to[i] !== 'league' && ((i < 4 && i === on) || (i > 4 && (i - 1) === on)));
    var icon = to[i] === 'league' ? TROPHY_IC : to[i] === 'settings' ? GEAR : IC(TAB_ICON[i > 4 ? i - 1 : i]);
    return '<a data-sk="tab" data-to="' + to[i] + '" role="button" tabindex="0"' + (active ? ' class="sk-on" aria-current="page"' : '') + (to[i] === 'settings' ? ' data-kgo-tab' : '') + '>' + icon + '<span>' + n + '</span></a>';
  }).join('') + '</nav>';
}
function chip(icon, txt){ return '<span class="sk-card" style="display:flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:12px;font-weight:700;font-size:14px">' + icon + txt + '</span>'; }
/* 홈의 다이아 칸: 누르면 상점이 열린다 */
function diaChip(){ try{ var n = KGShop.sync().dia; return '<button type="button" data-sk="shop-char" class="sk-card sk-diachip" aria-label="다이아 ' + n + '개, 상점 열기" style="display:flex;align-items:center;gap:4px;height:36px;padding:0 10px;border-radius:12px;font-weight:700;font-size:14px;white-space:nowrap"><span aria-hidden="true">💎</span>' + n.toLocaleString('ko-KR') + '</button>'; }catch(e){ return ''; } }
function grip(){ return '<span style="display:block;margin:0 auto;width:44px;height:5px;border-radius:99px;background:#DCDDE6"></span>'; }
function lvSeg(cur, actName){
  return '<div role="group" aria-label="수준" style="display:flex;gap:4px;padding:4px;border-radius:15px;background:#E9EAF1">' + MF.levels.map(function(L){
    var on = L.id === cur, lock = !levelUnlocked(L.id);
    return '<button type="button" data-sk="' + actName + '" data-lv="' + L.id + '" aria-pressed="' + on + '"' + (lock ? ' aria-label="' + E(L.name) + ' 잠김"' : '') + ' style="flex:1;height:40px;border:0;border-radius:12px;font:inherit;font-size:14px;font-weight:700;' + (on ? 'background:#fff;color:#4B3BC9;box-shadow:0 2px 6px rgba(30,32,48,.10)' : 'background:transparent;color:#686C7E') + '">' + (lock ? '<span style="opacity:.55">🔒 </span>' : '') + E(L.name) + '</button>';
  }).join('') + '</div>';
}

/* ---------- 홈 (시안 01) ---------- */
function homeView(){
  var lv = state.level, c = course();
  var list = pathOf(lv, c), cont = nowOf(list) || list.filter(function(m){ return m.status === 'ready'; })[0] || null;
  var nm = nick();
  var h = '<div class="sk-ph sk-scr">';
  var avHead = ''; try{ if(window.V2Avatar && V2Avatar.hasSaved && V2Avatar.hasSaved() && V2Avatar.thumbHTML) avHead = '<span class="sk-avhome">' + V2Avatar.thumbHTML(52, 'joy') + '</span>'; }catch(e){}
  h += '<div style="display:flex;align-items:center;gap:12px;padding:18px 18px 0">' + (avHead || face(P(meWho()), 46)) + '<div style="flex:1"><p style="font-size:19px;font-weight:900">' + (nm ? '안녕, ' + E(nm) + '!' : '안녕하세요!') + '</p><p class="sk-sub">오늘도 문법 한 걸음</p></div></div>';
  h += '<div style="display:flex;flex-wrap:wrap;gap:8px;padding:12px 18px 0">' + chip(IC(33), totalXP().toLocaleString('ko-KR') + ' XP') + chip(IC(42), streakDays() + '일 연속') + chip(IC(24), heartsNow()) + diaChip() + '</div>';
  if(cont){
    var reg = stagesOf(lv, c).filter(function(m){ return m.status === 'ready'; });
    var dn = reg.filter(function(m){ return isDone(m.id); }).length;
    var round = Math.min(3, tierOf(cont.id) + 1);
    h += '<a data-sk="stage" data-id="' + cont.id + '" role="button" tabindex="0" style="margin:14px 18px 0;border-radius:26px;background:#6B5BEF;color:#fff;padding:18px 20px;text-decoration:none;position:relative;overflow:hidden;box-shadow:0 6px 0 #4F3FD0;display:block;cursor:pointer"><span style="position:absolute;right:-30px;top:-40px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.08)"></span>' +
      '<span style="display:inline-flex;height:26px;align-items:center;padding:0 10px;border-radius:99px;background:rgba(255,255,255,.18);font-size:12.5px;font-weight:700">' + (dn ? '이어서 하기' : '여기서 시작') + '</span>' +
      '<p style="font-size:13px;opacity:.9;margin-top:10px">' + E(cName(c)) + ' · ' + E(stLabel(cont)) + ' · ' + round + '회차</p><p style="font-size:21px;font-weight:900;margin-top:2px;padding-right:64px">' + E(stTitle(cont)) + '</p>' +
      '<div style="display:flex;align-items:center;gap:10px;margin-top:12px"><span style="flex:1;height:10px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden"><i style="display:block;width:' + (reg.length ? Math.round(dn * 100 / reg.length) : 0) + '%;height:100%;background:#FFC531;border-radius:99px;min-width:6px"></i></span><span style="font-size:13px;font-weight:700">' + dn + '/' + reg.length + '단계</span></div>' +
      '<span style="position:absolute;right:18px;top:22px;width:52px;height:52px;border-radius:50%;background:#FFC531;color:#3B2DB8;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #E0A100">' + IC(43) + '</span></a>';
  }
  h += '<div style="margin:18px 18px 0">' + lvSeg(lv, 'lv') + '</div>';
  try{ if(lv < 4 && !levelUnlocked(lv + 1)) h += '<p class="sk-sub" style="padding:8px 22px 0;font-size:12.5px;line-height:1.5">다음 수준은 ' + E(levelInfo(lv).name) + '의 핵심 단계를 80% 이상 끝내면 열려요.</p>'; }catch(e){}
  h += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:12px 18px 0">' + COURSES.map(function(t){
    var l = stagesOf(lv, t.id).filter(function(s){ return s.status === 'ready'; }), d = l.filter(function(s){ return isDone(s.id); }).length;
    var ok = l.length > 0;
    return '<a data-sk="topic" data-c="' + t.id + '" role="button" tabindex="0" class="sk-card" style="height:86px;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;text-decoration:none;color:#1E2030;cursor:pointer' + (ok ? '' : ';opacity:.55') + (t.id === c ? ';box-shadow:0 0 0 2px #6B5BEF' : '') + '"><span style="width:38px;height:38px;border-radius:13px;background:' + t.c + ';color:#fff;font-weight:900;font-size:17px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)">' + E(t.icon) + '</span><span style="font-size:13.5px;font-weight:700">' + E(cName(t.id)) + '</span><span style="font-size:11.5px;color:#686C7E;margin-top:-3px">' + (ok ? d + '/' + l.length + '단계' : '준비 중') + '</span></a>';
  }).join('') + '</div>';
  try{ var allS = (MF.stages || []).filter(function(x){ return x.status === 'ready'; }), allD = allS.filter(function(x){ return isDone(x.id); }).length, nItems = MF.counts && MF.counts.items; h += '<p class="sk-sub" style="padding:10px 22px 0;font-size:12.5px">전체 ' + allS.length + '단계 중 ' + allD + '단계 완료' + (nItems ? ' · 문항 ' + Number(nItems).toLocaleString('ko-KR') + '개' : '') + '</p>'; }catch(e){}
  var qd = questDone();
  h += '<a data-act="winter-quest-open" role="button" tabindex="0" class="sk-card" style="margin:12px 18px 0;height:62px;border-radius:20px;display:flex;align-items:center;gap:12px;padding:0 16px;text-decoration:none;color:#1E2030;cursor:pointer"><span style="width:38px;height:38px;border-radius:12px;background:#FFF4D6;color:#C98A00;display:flex;align-items:center;justify-content:center">' + IC(44) + '</span><span style="flex:1"><b style="font-size:15px">오늘의 퀘스트</b><span class="sk-sub" style="display:block">' + (qd === 3 ? '3개 모두 끝!' : qd + '개 끝, ' + (3 - qd) + '개 남았어요') + '</span></span>' + IC(45) + '</a>';
  h += tabs(0) + '</div>';
  return h;
}

/* ---------- 오늘의 퀘스트 (시안 04) ---------- */
var QSTY = [{ c: '#18B47B', ic: 66, xc: '#0B7A51', xb: '#E7F8F0' }, { c: '#6B5BEF', ic: 29, xc: '#4B3BC9', xb: '#EEEBFF' }, { c: '#F0A41E', ic: 29, xc: '#9D6700', xb: '#FFF4D6' }];
function questDone(){ var s = questState(); return KQ_GOALS.filter(function(g, i){ return (s.counts[i] || []).length >= g; }).length; }
function questView(){
  var now = Date.now(), s = questState(), done = questDone();
  var d = new Date(now), nx = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 4); if(nx <= d) nx = new Date(nx.getTime() + 864e5);
  var left = Math.round((nx - d) / 6e4);
  var h = '<div class="sk-ph sk-scr" data-kq-day="' + kqDay(now) + '"><div style="display:flex;align-items:center;gap:6px;padding:14px 12px 0"><a data-act="winter-quest-close" role="button" tabindex="0" class="sk-ib" aria-label="돌아가기" style="cursor:pointer">' + IC(63) + '</a><h1 id="kq-heading" tabindex="-1" style="font-size:20px;font-weight:900">오늘의 퀘스트</h1><span class="sk-lbl" style="margin-left:auto;padding-right:8px">' + E(kqDay(now)) + ' 학습일</span></div>';
  h += '<div style="margin:12px 18px 0;border-radius:26px;background:#FFF6DB;padding:20px;display:flex;align-items:center;gap:16px"><span style="width:70px;height:70px;border-radius:22px;background:#FFC531;color:#6B4500;display:flex;align-items:center;justify-content:center;box-shadow:0 5px 0 #E0A100;flex:none">' + IC(64) + '</span><div><p style="font-size:18px;font-weight:900">3개 중 ' + done + '개 끝!</p><p style="font-size:14px;color:#6B4D00;margin-top:4px;line-height:1.5">끝낸 퀘스트만큼 XP를 더 받아요.<br>새벽 4시에 새로 시작해요.</p></div></div>';
  h += '<div style="display:flex;align-items:center;gap:8px;margin:16px 20px 0" class="sk-lbl">' + IC(65) + '<span>남은 시간 ' + Math.floor(left / 60) + '시간 ' + (left % 60) + '분 · <span id="kq-live" role="timer">' + E(kqStatus(s, now)) + '</span></span></div>';
  h += '<div style="display:flex;flex-direction:column;gap:12px;padding:12px 18px 0">' + KQ_LABELS.map(function(name, i){
    var q = QSTY[i], goal = KQ_GOALS[i], cur = Math.min(goal, (s.counts[i] || []).length), ok = cur >= goal;
    return '<div class="sk-card" style="padding:16px;display:flex;gap:14px;align-items:center"><span style="width:48px;height:48px;border-radius:16px;background:' + q.c + ';color:#fff;display:flex;align-items:center;justify-content:center;flex:none;box-shadow:inset 0 -4px 0 rgba(0,0,0,.15)">' + IC(ok ? 66 : q.ic) + '</span><span style="flex:1;min-width:0"><b style="font-size:15px;line-height:1.4;display:block">' + (i + 1) + '. ' + E(name) + '</b><span style="display:block;font-size:12px;color:#5F6375;margin-top:2px">' + (i === 2 ? (ok ? '예약 완료' : '다음 날 첫 접속에 시작') : ok ? '지급 완료' : '끝내면 바로 지급') + '</span><span style="display:flex;align-items:center;gap:8px;margin-top:8px"><span style="flex:1;height:10px;border-radius:99px;background:#ECEDF3;overflow:hidden"><i style="display:block;height:100%;width:' + Math.round(cur * 100 / goal) + '%;background:' + q.c + ';border-radius:99px"></i></span><span class="sk-lbl">' + cur + '/' + goal + '</span></span></span><span style="font-size:13px;font-weight:900;color:' + (ok ? '#0B7A51' : q.xc) + ';background:' + (ok ? '#E7F8F0' : q.xb) + ';border-radius:10px;padding:5px 8px;flex:none">XP ×' + KQ_RATES[i] + '</span></div>';
  }).join('') + '</div>';
  h += '<p class="sk-sub" style="padding:14px 22px 0;line-height:1.6">' + (s.pending ? '3배 선물이 예약됐어요. 다음 학습일에 앱을 열면 시작돼요. ' : '') + '보상은 받은 뒤 10분 동안 정답·회차 완료 XP에 붙어요. 겹치면 가장 큰 배율만 적용돼요. 나의 XP ' + totalXP().toLocaleString('ko-KR') + ' (기본 ' + xp().toLocaleString('ko-KR') + ' · 퀘스트 보너스 ' + (s.extra || 0) + '). 보너스 XP는 이 기기에만 저장되고 순위표에는 기본 XP만 올라가요.</p>';
  h += '<a data-act="go-map-keep" role="button" tabindex="0" class="sk-btn sk-b-pri" style="margin:18px 18px 0">퀘스트 하러 가기</a>' + tabs(0) + '</div>';
  return h;
}

/* ---------- 지도 (시안 02) ---------- */
var XS = [250, 150, 230, 300, 205, 110, 190, 285, 220, 120];
function spIc(sp){ return sp === 'dialog' ? IC(51) : sp === 'book' ? IC(55).replace('width="22" height="22"', 'width="30" height="30"') : sp === 'radio' ? IC(62).replace('width="22" height="22"', 'width="30" height="30"') : IC(70).replace('width="20" height="20"', 'width="28" height="28"'); }
function mapView(){
  /* Nam 12-27: 통합 길 — 고른 과목의 기본·중급·고급·최고급 구간을 하나로 이어 붙인다. 단계 ID·해금 규칙(isStageOpen·levelUnlocked)·저장 키는 그대로 쓴다 */
  var lv = state.level, c = course(), t = cInfo(c), L = levelInfo(lv);
  var lvLists = [], list = [];
  [1, 2, 3, 4].forEach(function(Lv){ var ls0 = pathOf(Lv, c); if(ls0.length){ lvLists.push({ lv: Lv, list: ls0 }); list = list.concat(ls0); } });
  var cur = null;
  try{ for(var ci0 = 0; ci0 < list.length; ci0++){ var cm = list[ci0]; if(cm.status === 'ready' && levelUnlocked(cm.level) && isStageOpen(cm) && !isDone(cm.id)){ cur = cm; break; } } }catch(e){}
  var reg = list.filter(function(s){ return s.status === 'ready'; }), dn = reg.filter(function(s){ return isDone(s.id); }).length;
  var need = 0, lockNext = 0;
  try{ for(var Ln = 2; Ln <= 4; Ln++){ if(!levelUnlocked(Ln)){ lockNext = Ln; break; } } if(lockNext){ var core = levelStages(lockNext - 1).filter(function(s){ return CORE3[s.topic]; }); need = Math.max(0, Math.ceil(core.length * 0.8) - levelCoreDone(lockNext - 1)); } }catch(e){}
  var h = '<div class="sk-ph sk-scr" style="overflow:hidden">';
  h += '<div style="position:relative;display:flex;align-items:center;gap:8px;padding:14px 16px 0;z-index:3"><button type="button" data-sk="topic-sheet" class="sk-card" style="flex:1;min-width:0;height:48px;border:0;border-radius:16px;display:flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-size:16px;font-weight:700;color:#1E2030"><span style="width:26px;height:26px;border-radius:9px;background:' + t.c + ';color:#fff;font-size:13px;font-weight:900;display:flex;align-items:center;justify-content:center;flex:none">' + E(t.icon) + '</span><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + E(cName(c)) + ' · 전체 길' + '</span>' + IC(48) + '</button><span class="sk-card" style="height:48px;padding:0 12px;border-radius:16px;display:flex;align-items:center;gap:5px;font-weight:700;font-size:14px">' + IC(33) + totalXP().toLocaleString('ko-KR') + '</span><a data-act="winter-quest-open" role="button" tabindex="0" class="sk-card sk-ib" aria-label="오늘의 퀘스트" style="width:48px;height:48px;border-radius:16px;color:#C98A00;cursor:pointer">' + IC(44) + '</a></div>';
  h += '<p style="position:relative;text-align:center;margin-top:10px;z-index:3" class="sk-lbl">기본~최고급 ' + reg.length + '단계 중 ' + dn + '단계 완료' + (need ? ' · ' + E(levelInfo(lockNext).name) + '까지 ' + need + '단계' : '') + '</p>';
  if(!list.length){
    h += '<div style="padding:40px 22px;text-align:center"><p class="sk-sub" style="font-size:15px;line-height:1.6">' + E(cName(c)) + ' 단계는 아직 준비 중이에요.</p><button type="button" data-sk="topic-sheet" class="sk-btn sk-b-gho" style="margin:18px auto 0">다른 과목·수준 고르기</button></div>' + tabs(1) + '</div>';
    return h;
  }
  /* 빠른 이동 칩(기본·중급·고급·최고급) — 누르면 그 수준 표지판으로 스크롤 */
  h += '<div class="sk-lvjump" role="group" aria-label="수준 빠른 이동">' + [1, 2, 3, 4].map(function(Lj){
    var has = false; for(var q0 = 0; q0 < lvLists.length; q0++) if(lvLists[q0].lv === Lj) has = true;
    return '<button type="button" data-sk="lvjump" data-lv="' + Lj + '" class="' + (cur && cur.level === Lj ? 'on' : '') + '"' + (has ? '' : ' disabled aria-disabled="true"') + '>' + E(levelInfo(Lj).name) + '</button>';
  }).join('') + '</div>';
  var MW = Math.max(300, Math.min(390, (box.clientWidth || window.innerWidth || 390))), KX = MW / 390;
  var pts = [], marks = [], y = 60, pxi = 0;
  lvLists.forEach(function(seg){
    marks.push({ lv: seg.lv, y: y, locked: !levelUnlocked(seg.lv) });
    y += 58;
    var spots = window.MG2 ? mgSpots(seg.list) : {};
    seg.list.forEach(function(s, i){
      var x = Math.round(XS[pxi % XS.length] * KX); pxi++;
      pts.push({ x: x, y: y + 33, s: s });
      y += 76;
      (spots[i] || []).forEach(function(g){ pts.push({ g: g, y: y + 29, at: i, lv: seg.lv, llist: seg.list }); y += 90; });
      if(i % 3 === 1 && i < seg.list.length - 1){
        var _cx = Math.round(XS[pxi % XS.length] * KX); pxi++;
        pts.push({ x: _cx, y: y + 29, chest: true, prevStage: s, lv: seg.lv, idx: i });
        y += 68; /* M117: 버튼(h=66)-상자(h=58)-버튼 엣지 간격 10px 동일화 */
      }
    });
  });
  /* 게임 자리는 앞뒤 버튼 사이, 길 옆에(Nam 12-26: 길 위가 아니라 옆) */
  var gside = 0;
  pts.forEach(function(p, k){
    if(!p.g) return;
    var a = null, b = null, j;
    for(j = k - 1; j >= 0; j--) if(!pts[j].g){ a = pts[j]; break; }
    for(j = k + 1; j < pts.length; j++) if(!pts[j].g){ b = pts[j]; break; }
    var mid = Math.round(b ? (a.x + b.x) / 2 : a.x), sd = mid >= MW / 2 ? -1 : 1;
    if(pts[k - 1] && pts[k - 1].g) sd = -gside; /* 한 자리에 둘이면 반대쪽 */
    var cx = Math.max(62, Math.min(MW - 62, mid + sd * 120));
    if(Math.abs(cx - mid) < 84){ sd = -sd; cx = Math.max(62, Math.min(MW - 62, mid + sd * 120)); }
    p.x = cx; gside = sd;
  });
  var road = pts.filter(function(p){ return !p.g; });
  var H = y + 40;
  var d = 'M ' + road[0].x + ' ' + (road[0].y - 50) + ' L ' + road[0].x + ' ' + road[0].y;
  for(var i = 1; i < road.length; i++){ var a = road[i - 1], b = road[i], my = (a.y + b.y) / 2; d += ' C ' + a.x + ' ' + my + ' ' + b.x + ' ' + my + ' ' + b.x + ' ' + b.y; }
  d += ' C ' + road[road.length - 1].x + ' ' + (road[road.length - 1].y + 60) + ' ' + Math.round(70 * KX) + ' ' + (H - 20) + ' ' + Math.round(50 * KX) + ' ' + (H + 40);
  var nodes = '<svg width="' + MW + '" height="' + H + '" viewBox="0 0 ' + MW + ' ' + H + '" aria-hidden="true" style="position:absolute;left:0;top:0"><path d="' + d + '" fill="none" stroke="#E6E3FA" stroke-width="22" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 14"/></svg>';
  /* M105/M115/M117: 보물 상자를 경로 위 전용 슬롯(버튼-상자-버튼 엣지 간격 10px 균일)으로 배치 */
  var _cl = {}; try{ _cl = JSON.parse(localStorage.getItem('kgrel_v1.claimedChests') || '{}') || {}; }catch(e){}
  /* M117: 보물상자 개봉 전 다음 단계 잠금 맵(기존 진행자 호환: 뒤 단계 기록이 있으면 유지) */
  var _chestBlocked = {};
  pts.forEach(function(p, k){
    if(!p.chest) return;
    var _ps = p.prevStage, _sid = _ps ? _ps.id : '';
    var _ck = (p.lv || lv) + ':' + c + ':' + (_sid || p.idx);
    if(_cl[_ck]) return;
    for(var nk = k + 1; nk < pts.length; nk++){
      if(pts[nk].s){
        var ns = pts[nk].s;
        var hasProg = false;
        try{ hasProg = isDone(ns.id) || (typeof tierOf === 'function' && tierOf(ns.id) > 0) || (typeof bestOf === 'function' && bestOf(ns.id) > 0); }catch(e){}
        if(!hasProg && _sid && isDone(_sid)) _chestBlocked[ns.id] = _ck;
        break;
      }
    }
  });
  if(cur && _chestBlocked[cur.id]) cur = null;
  var gtp = c === 'special' ? 'pos' : c;
  pts.forEach(function(p){
    if(p.g){
      var gi = MGT.filter(function(x){ return x[0] === p.g; })[0], gOpen = mgSpotOpenIn(p.llist, p.g), t = mgTier(p.g, p.lv, gtp);
      var gbox = 'position:absolute;left:' + (p.x - 54) + 'px;top:' + (p.y - 44) + 'px;width:108px;padding:4px 2px 2px;border:none;background:transparent;box-shadow:none;display:flex;flex-direction:column;align-items:center;gap:2px;text-decoration:none;cursor:pointer;z-index:3;';
      var lockMsg = p.llist.length < 3 ? '모두 깨면 열려요' : '버튼 3개 깨면 열려요';
      if(gOpen) nodes += '<a class="kgm-mg-slot is-open" data-act="mg2-open" data-game="' + p.g + '" data-lv="' + p.lv + '" data-tp="' + gtp + '" role="button" tabindex="0" aria-label="' + gi[3] + ' 게임 · 난이도 ' + t + '/5 클리어" style="' + gbox + 'color:#1E2030">' + (window.KGMapFx ? KGMapFx.mascotImgHTML(true, p.g) : '<span class="sk-gicon" style="display:flex;width:40px;height:40px;overflow:visible;align-items:center;justify-content:center">' + mgIc(p.g, 42, gi[2]) + '</span>') + '<b style="font-size:11px;white-space:nowrap">' + gi[3] + '</b>' + mgStars(t, 9) + '</a>';
      else nodes += '<a class="kgm-mg-slot is-lock" data-sk="mg-lock" role="button" tabindex="0" aria-label="' + gi[3] + ' 게임 잠김 · ' + lockMsg + '" style="' + gbox + 'color:#5B5F73">' + (window.KGMapFx ? KGMapFx.mascotImgHTML(false, p.g) + KGMapFx.emptyStarsHTML() : '<span class="sk-gicon" style="display:flex;width:40px;height:40px;overflow:visible;align-items:center;justify-content:center;filter:grayscale(1);opacity:.62">' + mgIc(p.g, 42, gi[2]) + '</span>') + '<b style="font-size:11px;white-space:nowrap">' + gi[3] + '</b><span style="max-width:100%;font-size:10.5px;font-weight:700;line-height:1.2;text-align:center;white-space:normal;word-break:keep-all">' + lockMsg + '</span></a>';
      return;
    }
    if(p.chest){
      var _ps = p.prevStage, _sid = _ps ? _ps.id : '';
      var _ck = (p.lv || lv) + ':' + c + ':' + (_sid || p.idx);
      var _got = !!_cl[_ck];
      var _unlocked = _sid ? isDone(_sid) : false;
      var _locked = !_got && !_unlocked;
      var _badge = _got
        ? '<span class="sk-chest-badge is-claimed" aria-hidden="true">✓</span>'
        : (_locked ? '<span class="sk-chest-badge is-locked" aria-hidden="true">🔒</span>' : '');
      var _csrc = _got ? 'img/map/chest_open.webp' : 'img/map/chest.webp';
      var _svg = '<img class="sk-chest-img" src="' + _csrc + (window.MG_VER || '?v=1229m117') + '" alt="" draggable="false">' + _badge;
      var _cls = 'sk-chest-btn' + (_got ? ' is-claimed' : (_locked ? ' is-locked' : ' is-ready'));
      var _aria = _got ? '이미 연 보물 상자' : (_locked ? '잠긴 보물 상자 (앞 단계를 완료하면 열려요)' : '보물 상자 열기 (+15 XP, +5 다이아)');
      nodes += '<button type="button" class="' + _cls + '" data-sk="claim-chest" data-chest="' + E(_ck) + '" data-stage-id="' + E(_sid) + '"' + (_locked ? ' data-locked="1" aria-disabled="true"' : '') + (_got ? ' disabled' : '') + ' aria-label="' + _aria + '" style="position:absolute;left:' + (p.x - 30) + 'px;top:' + (p.y - 29) + 'px;width:60px;height:58px;border:none;border-radius:16px;background:transparent;box-shadow:none;padding:0;display:flex;align-items:center;justify-content:center;cursor:' + (_got ? 'default' : 'pointer') + ';z-index:2">' + _svg + '</button>';
      return;
    }
    var s = p.s, done = isDone(s.id), now = cur && s.id === cur.id, soon = s.status === 'soon', lvLock = !levelUnlocked(s.level), chestLock = !!_chestBlocked[s.id], open = !soon && isStageOpen(s) && !lvLock && !chestLock;
    var Lx = p.x - 36, Tp = p.y - 33, lbl = E(stTitle(s));
    if(s.sp && done){
      /* 2차 베타처럼 끝낸 스페셜도 일반 단계와 같은 회차 색(구리·은·금)과 체크로 표시 */
      var tS = tierOf(s.id), rS = [1, 2, 3].filter(function(r){ return roundCount(s, r) > 0; }).length || 1, TS = tS >= 3 ? ['#FFC531', '#E0A100'] : tS === 2 ? ['#C3CAD6', '#959DAE'] : ['#E59A5C', '#B96F33'];
      nodes += '<a data-act="open-stage" data-id="' + s.id + '" role="button" tabindex="0" aria-label="' + lbl + ' 완료 · ' + tS + '/' + rS + '회차" style="position:absolute;left:' + (p.x - 38) + 'px;top:' + (p.y - 35) + 'px;width:76px;height:70px;border-radius:24px;background:' + TS[0] + ';box-shadow:0 7px 0 ' + TS[1] + ';display:flex;align-items:center;justify-content:center;cursor:pointer">' + IC(49) + '</a>';
      nodes += '<span aria-hidden="true" style="position:absolute;left:' + (p.x - 60) + 'px;width:120px;text-align:center;top:' + (p.y + 43) + 'px"><span style="font-size:12px;font-weight:700;color:#7A5A00;background:#FFF1C7;border-radius:99px;padding:3px 9px;white-space:nowrap">' + E(spLabel(s.sp)) + ' · ' + tS + '/' + rS + '회차</span></span>';
    } else if(s.sp){
      var col = done ? '#E0A100' : (open ? '#6B5BEF' : '#9C8FF5');
      nodes += '<a data-act="open-stage" data-id="' + s.id + '" role="button" tabindex="0" aria-label="' + lbl + '" style="position:absolute;left:' + (p.x - 38) + 'px;top:' + (p.y - 35) + 'px;width:76px;height:70px;border-radius:24px;background:' + (done ? '#FFF6DB' : '#fff') + ';border:2.5px dashed ' + (done ? '#F0B323' : '#9C8FF5') + ';display:flex;align-items:center;justify-content:center;color:' + col + ';cursor:pointer' + (open ? '' : ';opacity:.6') + (now ? ';box-shadow:0 0 0 8px rgba(107,91,239,.14)' : '') + '">' + spIc(s.sp) + '</a>';
      nodes += '<span style="position:absolute;left:' + (p.x - 46) + 'px;width:92px;text-align:center;top:' + (p.y + 41) + 'px"><span style="font-size:12px;font-weight:700;color:#4B3BC9;background:#EEEBFF;border-radius:99px;padding:3px 9px;white-space:nowrap">' + E(spLabel(s.sp)) + '</span></span>';
    } else if(done){
      var tno = tierOf(s.id), rMax = [1, 2, 3].filter(function(r){ return roundCount(s, r) > 0; }).length || 1, TC = tno >= 3 ? ['#FFC531', '#E0A100'] : tno === 2 ? ['#C3CAD6', '#959DAE'] : ['#E59A5C', '#B96F33'];
      nodes += '<span aria-hidden="true" style="position:absolute;left:' + (p.x - 24) + 'px;top:' + (p.y + 40) + 'px;width:48px;text-align:center;font-size:11px;font-weight:900;color:#7A5A00">' + tno + '/' + rMax + '회차</span>';
      nodes += '<a class="sk-node-coin" data-act="open-stage" data-id="' + s.id + '" role="button" tabindex="0" aria-label="' + s.order + '단계 ' + lbl + ' 완료 · ' + tno + '/' + rMax + '회차" style="position:absolute;left:' + Lx + 'px;top:' + Tp + 'px;width:72px;height:66px;border-radius:50%;background:' + TC[0] + ';box-shadow:0 7px 0 ' + TC[1] + ';display:flex;align-items:center;justify-content:center;cursor:pointer">' + IC(49) + '</a>';
    } else if(now || open){
      if(now){
        var _rN = [1, 2, 3].filter(function(r){ return roundCount(s, r) > 0; }).length || 1;
        var _rDone = Math.min(_rN, tierOf(s.id));
        if(window.KGMapFx){ nodes += KGMapFx.ringHTML(_rN, _rDone, p.x, p.y) + KGMapFx.lightningHTML(p.x, p.y); }
        else { nodes += '<span style="position:absolute;left:' + (p.x - 48) + 'px;top:' + (p.y - 43) + 'px;width:96px;height:92px;border-radius:50%;background:rgba(107,91,239,.14);animation:sk-halo 2.4s infinite"></span>'; }
      }
      nodes += '<a class="sk-node-coin" ' + (now ? ('data-sk="pop-toggle" data-pop-btn="' + s.id + '" aria-expanded="' + (SK.popClosedId === s.id ? 'false' : 'true') + '"') : ('data-act="open-stage"')) + ' data-id="' + s.id + '" role="button" tabindex="0" aria-label="' + s.order + '단계 ' + lbl + (now ? ' 설명 열기 또는 닫기' : '') + '" style="position:absolute;left:' + Lx + 'px;top:' + Tp + 'px;width:72px;height:66px;border-radius:50%;background:#6B5BEF;box-shadow:0 7px 0 #4F3FD0;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:3">' + IC(50) + '</a>';
    } else {
      var lkAttr = chestLock ? ('data-sk="chest-lock" data-chest="' + E(_chestBlocked[s.id]) + '"') : (lvLock ? ('data-sk="lvl-lock" data-lv="' + s.level + '"') : ('data-act="open-stage" data-id="' + s.id + '"'));
      nodes += '<a class="sk-node-coin" ' + lkAttr + ' role="button" tabindex="0" aria-label="' + s.order + '단계 ' + lbl + (soon ? ' 준비 중' : (lvLock ? ' 수준 잠김' : ' 잠김')) + '" style="position:absolute;left:' + Lx + 'px;top:' + Tp + 'px;width:72px;height:66px;border-radius:50%;background:#E4E5EE;box-shadow:0 7px 0 #CFD1DD;display:flex;align-items:center;justify-content:center;color:#A3A6B6;cursor:pointer">' + (soon ? '<b style="font-size:13px">준비 중</b>' : IC(52)) + '</a>';
    }
    if(now){
      var fx = p.x < MW / 2 ? Math.min(p.x + 76, MW - 110) : Math.max(p.x - 162, 20);
      var myAv = ''; try{ if(window.V2Avatar && V2Avatar.hasSaved()) myAv = V2Avatar.thumbHTML(78, 'glad', null, 98); }catch(e){}
      if(myAv) nodes += '<span class="sk-mapme" style="left:' + fx + 'px;top:' + (p.y - 30) + 'px">' + myAv + '</span>';
      else nodes += '<img class="sk-mapme-img" src="' + P(meWho(), 'talk', 'full') + '" alt="" style="position:absolute;left:' + fx + 'px;top:' + (p.y - 30) + 'px;width:86px;height:102px;object-fit:contain;object-position:50% 100%;background:transparent;border:none;box-shadow:none;pointer-events:none;z-index:2">';
      var round = Math.min(3, tierOf(s.id) + 1), best = bestOf(s.id);
      var _popOx = Math.max(0, p.x - 24), _popOy = -(s.sp ? 70 : 72), _popCls = (SK.popClosedId === s.id ? ' is-closed' : '');
      nodes += '<div class="sk-card sk-map-pop' + _popCls + '" data-pop-id="' + s.id + '" style="position:absolute;z-index:40;left:24px;right:24px;top:' + (p.y + (s.sp ? 66 : 68)) + 'px;padding:18px 18px 18px 18px;border:2px solid #DCD6FF;display:flex;flex-direction:column;align-items:stretch;gap:14px;transform-origin:' + _popOx + 'px ' + _popOy + 'px"><span style="position:absolute;left:' + Math.max(20, Math.min(MW - 84, p.x - 34)) + 'px;top:-11px;width:20px;height:20px;background:#fff;border-left:2px solid #DCD6FF;border-top:2px solid #DCD6FF;transform:rotate(45deg)"></span><div style="flex:1;min-width:0"><span class="sk-tag" style="height:24px;font-size:12px">' + E(s.sp ? spLabel(s.sp) : s.order + '단계') + '</span><p style="font-size:18px;font-weight:900;margin-top:6px">' + lbl + '</p><p class="sk-sub" style="margin-top:2px">' + round + '회차 · ' + roundCount(s, round) + '문항 · ' + (best ? '최고 ' + best + '점' : '최고 점수 없음') + '</p></div><a data-act="open-stage" data-id="' + s.id + '" role="button" tabindex="0" class="sk-btn sk-b-pri sk-pop-start">시작</a></div>';
    }
  });
  var LVCOL = { 1: '#6B5BEF', 2: '#0E9F8E', 3: '#E8772A', 4: '#9B4DE5' };
  var signs = marks.map(function(mk){
    return '<div class="sk-lvsign' + (mk.locked ? ' sk-lock' : '') + '" id="skLv' + mk.lv + '" data-lv-sign="' + mk.lv + '" style="top:' + mk.y + 'px;background:' + (mk.locked ? '#C9CCD8' : (LVCOL[mk.lv] || '#6B5BEF')) + '"><i aria-hidden="true"></i><b>' + E(levelInfo(mk.lv).name) + '</b>' + (mk.locked ? '<span class="sk-lvs-lock" aria-hidden="true">🔒</span>' : '') + '</div>';
  }).join('');
  h += '<div class="sk-mapwrap" id="skMap" style="width:' + MW + 'px;height:' + H + 'px">' + signs + nodes + '</div>';
  if(cur) h += '<button type="button" class="sk-mypos" data-sk="mypos" data-id="' + cur.id + '" hidden><span class="sk-mypos-a" aria-hidden="true">↓</span><span>내 위치</span></button>';
  h += tabs(1) + '</div>';
  return h;
}
function topicSheet(){
  var c = course();
  var h = '<div class="sk-sheetbg" data-sk="close"></div><section class="sk-sheet" role="dialog" aria-modal="true" aria-label="과목과 수준 고르기">' + grip();
  h += '<h1 style="font-size:20px;font-weight:900;margin-top:14px">과목 고르기</h1><div style="margin-top:14px">' + lvSeg(state.level, 'lv') + '</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px">' + COURSES.map(function(t){
    var on = t.id === c, ok = stagesOf(state.level, t.id).length > 0;
    return '<button type="button" data-sk="topic" data-c="' + t.id + '" class="sk-card" style="height:80px;border:2px solid ' + (on ? '#6B5BEF' : 'transparent') + ';border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font:inherit;color:#1E2030;background:' + (on ? '#F4F2FF' : '#fff') + (ok ? '' : ';opacity:.55') + '"><span style="width:34px;height:34px;border-radius:12px;background:' + t.c + ';color:#fff;font-weight:900;font-size:16px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)">' + E(t.icon) + '</span><span style="font-size:13px;font-weight:700">' + E(cName(t.id)) + '</span></button>';
  }).join('') + '</div>';
  h += '</section>';
  return h;
}

/* ---------- 단계 창 (시안 03) ---------- */
function conceptOf(st){
  if(!st) return { head: '핵심 개념 안내', blocks: [{ b: '학습 안내', p: '문제의 발문과 보기를 꼼꼼히 읽고 알맞은 답을 골라 보세요.' }] };
  var full = (typeof STAGE_FULL !== 'undefined' && STAGE_FULL && STAGE_FULL[st.id]) ? STAGE_FULL[st.id] : null;
  var meta = (typeof STAGE_BY_ID !== 'undefined' && STAGE_BY_ID && STAGE_BY_ID[st.id]) ? STAGE_BY_ID[st.id] : null;
  var c = st.concept || (full && full.concept) || (meta && meta.concept) || {};
  if(window.VP_STAGES && VP_STAGES[st.id]) c = { head: '뜻을 보고 알맞은 낱말 쓰기', blocks: [
    { b: '뜻풀이와 예문', p: '위에 나온 뜻풀이를 읽고, 아래 예문의 빈칸에 들어갈 낱말을 직접 써요.' },
    { b: '첫 글자 힌트', p: '숫자 1을 누르거나 빈칸에서 엔터를 누르면 첫 글자가 들어가요. 힌트를 쓰면 그 문항은 0점이에요.' },
    { b: '한 번 더 기회', p: "자음·모음 하나를 틀렸거나 끝 글자 '다'를 틀리면 한 번 다시 쓸 수 있어요." },
    { b: '회차', p: '회차가 올라갈수록 어려운 낱말이 나오고, 15개 중 10개씩 무작위로 나와요. 80점 이상이면 다음 회차가 열려요.' }] };
  if(!c || (!c.head && !(c.blocks || []).length) || !(c.blocks || []).length){
    var blocks = (c && c.blocks && c.blocks.length) ? c.blocks.slice() : [];
    var tpName = ''; try{ tpName = cName(stTopicOf(st)); }catch(e){}
    var tTitle = st.title || (meta && meta.title) || '';
    var tSub = st.sub || (meta && meta.sub) || '';
    if(tSub) blocks.push({ b: '핵심 내용', p: tSub });
    if(tpName && tTitle) blocks.push({ b: '학습 주제', p: tpName + ' · ' + tTitle });
    try{
      var ci = curIt();
      if(ci && ci.base) blocks.push({ b: '기준 개념', p: String(ci.base) });
    }catch(e){}
    if(!blocks.length) blocks.push({ b: '풀이 팁', p: '문항의 밑줄·조건·예문을 함께 확인하며 알맞은 답을 골라 보세요.' });
    c = { head: (c && c.head) || tTitle || '이 단계의 개념', blocks: blocks, foot: (c && c.foot) || '' };
  }
  return c;
}
var ROUND_SUB = ['', '기본 문제', '응용·함정', '고난도'];
function stageSheet(st){
  if(!st) return '';
  var c = conceptOf(st), tp = stTopicOf(st), open = st.status === 'ready' && isStageOpen(st);
  var h = '<div class="sk-sheetbg" data-sk="close"></div><section class="sk-sheet" role="dialog" aria-modal="true" aria-label="' + E(stTitle(st)) + '" style="display:flex;flex-direction:column">' + grip();
  h += '<div style="display:flex;align-items:flex-start;gap:8px;margin-top:12px"><div style="flex:1;min-width:0"><span class="sk-tag">' + E(levelInfo(st.level).name) + ' · ' + E(cName(tp)) + ' · ' + E(st.sp ? spLabel(st.sp) : st.order + '단계') + '</span><h1 style="font-size:24px;font-weight:900;margin-top:10px">' + E(stTitle(st)) + '</h1><p class="sk-sub" style="margin-top:3px">' + E(st.sub || '') + '</p></div><a data-sk="close" role="button" tabindex="0" class="sk-ib" aria-label="닫기" style="background:#F1F2F6;border-radius:50%;cursor:pointer">' + IC(79) + '</a></div>';
  if(st.sp === 'write' && !(window.VP_STAGES && VP_STAGES[st.id]) && !(st.items || []).some(function(x){ return x.vocabKind; })) h += '<p class="sk-sub" style="margin-top:10px;line-height:1.5">현재는 기존 문법 연습이에요. 고사성어·격언·한자어·순우리말 퀴즈는 준비 중이에요.</p>';
  if(c.head || (c.blocks || []).length){
    h += '<div style="margin-top:14px;background:#F4F2FF;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:8px"><p style="display:flex;align-items:center;gap:6px;font-size:15px;font-weight:900;color:#3B2DB8">' + IC(80) + E(c.head || '') + '</p>' +
      (c.blocks || []).map(function(b){ return '<div style="background:#fff;border-radius:14px;padding:11px 13px"><p style="font-size:13px;font-weight:900;color:#4B3BC9">' + E(b.b) + '</p><p style="font-size:14px;line-height:1.5;margin-top:2px">' + E(b.p) + '</p></div>'; }).join('') +
      (c.foot ? '<p style="font-size:13px;color:#4B3BC9;line-height:1.5">' + E(c.foot) + '</p>' : '') + '</div>';
  }
  if(st.status === 'soon') h += '<p style="margin-top:14px;background:#F4F5F9;border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.5">준비 중인 단계예요. 문항이 채워지면 바로 풀 수 있어요.</p>';
  else if(!open) h += '<p style="margin-top:14px;background:#F4F5F9;border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.5;display:flex;gap:8px;align-items:center">' + IC(81) + '<span>앞 단계를 80점 이상으로 끝내면 열려요.</span></p>';
  h += '<div style="margin-top:14px;display:flex;flex-direction:column;gap:9px">';
  var orb = [['#18B47B', '#0F8A5C'], ['#9AA3B5', '#7A8397'], ['#F0B323', '#C98A00']];
  var _maxR = 3;
  try{ if(st.rounds && st.rounds.length > _maxR) _maxR = st.rounds.length; if(st.totalRounds && st.totalRounds > _maxR) _maxR = st.totalRounds; }catch(e){}
  var _rArr = []; for(var _ri = 1; _ri <= _maxR; _ri++) _rArr.push(_ri);
  _rArr.forEach(function(r){
    var n = roundCount(st, r), rd = MF.rounds[r - 1];
    var cleared = tierOf(st.id) >= r, rOpen = n > 0 && isRoundOpen(st, r);
    var o = cleared || rOpen ? (r === 2 && !cleared ? ['#6B5BEF', '#4F3FD0'] : (orb[r - 1] || orb[2])) : ['#9AA3B5', '#7A8397'];
    var best = num(K.best(st.id, r));
    var sub = (ROUND_SUB[r] || (r + '회차')) + ' ' + n + '문항 · ' + (n === 0 ? '준비 중' : cleared ? '완료' + (best ? ' · 최고 ' + best + '점' : '') : rOpen ? '도전할 수 있어요' : (r === 1 ? '앞 단계를 끝내면 열림' : (r - 1) + '회차를 80점 이상으로 끝내면 열림'));
    if(rOpen){
      h += '<button type="button" data-act="start-round" data-id="' + st.id + '" data-round="' + r + '" class="sk-round-card" aria-label="' + E((rd ? rd.name + ' · ' + rd.medal : r + '회차') + ' ' + (cleared ? '다시 풀기' : '시작')) + '"><span class="sk-rc-orb" style="background:' + o[0] + ';box-shadow:0 3px 0 ' + o[1] + '">' + r + '</span><span class="sk-rc-txt"><b style="font-size:15px">' + E(rd ? rd.name + ' · ' + rd.medal : r + '회차') + '</b><span class="sk-sub" style="display:block;font-size:12.5px">' + E(sub) + '</span></span><span class="sk-btn ' + (cleared ? 'sk-b-gho' : 'sk-b-pri') + ' sk-rc-cta">' + (cleared ? '다시 풀기' : '시작') + '</span></button>';
    } else {
      h += '<div class="sk-round-card is-locked" aria-disabled="true"><span class="sk-rc-orb" style="background:' + o[0] + ';box-shadow:0 3px 0 ' + o[1] + '">' + r + '</span><span class="sk-rc-txt"><b style="font-size:15px">' + E(rd ? rd.name + ' · ' + rd.medal : r + '회차') + '</b><span class="sk-sub" style="display:block;font-size:12.5px">' + E(sub) + '</span></span><span style="color:#A3A6B6;flex:none">' + IC(81) + '</span></div>';
    }
  });
  h += '</div></section>';
  return h;
}

/* ---------- 문제 풀기 (시안 05~14) ---------- */
function curIt(){ try{ return currentItem(); }catch(e){ return null; } }
function stageNow(){ return run ? STAGE_BY_ID[run.stageId] : null; }
function isOld(){ var m = stageNow(); return !!m && stTopicOf(m) === 'mk'; }
function itemKey(){ return run ? run.stageId + '.' + run.round + '.' + run.startedAt + '.' + run.i : ''; }
function qtop(){
  var pct = Math.round((run.i + (last ? 1 : 0)) * 100 / Math.max(1, run.len));
  return '<div class="sk-qtop"><a class="sk-ib" data-act="quit" role="button" tabindex="0" aria-label="문제 그만 풀기(학습 길)" title="그만 풀기" style="cursor:pointer">' + IC(11) + '</a><a class="sk-ib sk-ib-home" data-act="quit-home" role="button" tabindex="0" aria-label="홈으로 돌아가기" title="홈으로" style="cursor:pointer"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/></svg></a><div class="sk-prog" role="progressbar" aria-label="진행" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%;transition:width .4s"></i></div><div style="display:flex;align-items:center;gap:4px;font-weight:700;font-size:16px;color:#D9434A">' + IC(12) + '<span>' + heartsNow() + '</span>' + heartWait() + '</div><a class="sk-ib" data-sk="page" data-p="settings" role="button" tabindex="0" aria-label="설정" style="cursor:pointer">' + GEAR + '</a></div>';
}
function heartWait(){ try{ var h = heartsSync(); if(h.free || h.hearts >= HEART_MAX) return ''; return '<span style="font-size:11px;font-weight:700;color:#8F2328;margin-left:2px" title="다음 하트까지">' + fmtMMSS(heartRemainMs()) + '</span>'; }catch(e){ return ''; } }
function qmeta(){
  var m = stageNow();
  var left = cName(stTopicOf(m)) + ' · ' + stLabel(m) + ' · ' + run.round + '회차';
  var hits = run.hits || [], dots = '';
  if(run.len <= 20) for(var k = 0; k < run.len; k++){ var hv = hits[k], col = hv === true ? '#18B47B' : hv === false ? '#F08A24' : (k === run.i ? '#6B5BEF' : '#DCDDE6'); dots += '<i style="display:inline-block;width:' + (k === run.i ? 14 : 7) + 'px;height:7px;border-radius:4px;background:' + col + '"></i>'; }
  var stk = run.streak >= 2 ? '<span class="sk-stk" style="flex:none;font-size:12px;font-weight:900;color:#B5530A;background:#FFF1E0;border-radius:10px;padding:2px 8px">' + run.streak + '연속 정답</span>' : '';
  var prevBtn = (run && run.i > 0 && !last && run.hits[run.i] === undefined) ? '<button type="button" data-sk="prev-q" class="sk-prevq-btn" aria-label="이전 문제 보기">‹ 이전</button>' : '';
  return '<div class="sk-qmeta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:2px 20px 0">' + prevBtn + '<span class="sk-lbl" style="min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1">' + E(left) + '</span>' + stk + '<span class="sk-lbl" style="flex:none">' + (run.i + 1) + ' / ' + run.len + '</span></div>' + (dots ? '<div class="sk-dots" aria-hidden="true" style="display:flex;gap:4px;align-items:center;padding:8px 20px 0">' + dots + '</div>' : '') + (run.review ? '<p class="sk-revnote" role="note">복습 합산 90% 이상이면 통과해요<br><small>맞힌 문항 XP의 20%를 받아요</small></p>' : run.redo ? '<p class="sk-revnote" role="note">이미 통과한 회차라 보너스는 없어요<br><small>맞힌 문항 XP의 20%를 받아요</small></p>' : '');
}
function bubble(text, isHtml){
  var mood = last ? (last.correct ? 'joy' : 'sad') : 'talk';
  return '<div data-sk-ask="1" style="display:flex;align-items:flex-end;gap:10px;padding:14px 18px 0">' + face(P(isOld() ? (meWho() === 'hajun' ? 'seoyun' : 'hajun') : meWho(), mood), 52, mood === 'sad' ? 'animation:sk-shake .45s' : '') + '<div class="sk-bub" style="font-weight:700;font-size:17px">' + (isHtml ? text : Rt(text)) + '</div></div>';
}
function tagHTML(txt){ var old = isOld(); return txt ? '<span class="sk-tag" style="height:24px;font-size:12px' + (old ? ';background:#F1E4CF;color:#6B4426' : '') + '">' + E(txt) + '</span>' : ''; }
function card(inner, extra){ var old = isOld(); return '<div class="sk-card' + (old ? ' sk-old' : '') + '" style="margin:14px 18px 0;padding:16px 18px;' + (old ? 'background:#FBF7EF;' : '') + (extra || '') + '">' + inner + '</div>'; }
/* 아래 고정 단추: attrs는 앱 동작(data-act=...) 또는 시안 동작(data-sk=...) */
function foot(label, on, attrs, hint){
  if(last) return '';
  return '<div class="sk-fxb" style="padding:14px 18px 26px;display:flex;gap:10px;background:linear-gradient(rgba(244,245,249,0),#F4F5F9 30%)">' +
    (hint === false ? '' : '<button class="sk-btn sk-b-gho" type="button" data-sk="hint" aria-label="개념 다시 보기" style="width:56px;padding:0;flex:none">' + IC(54) + '</button>') +
    '<button type="button" class="sk-btn ' + (on ? 'sk-b-pri' : 'sk-b-off') + '" ' + attrs + (on ? '' : ' disabled') + ' style="flex:1">' + E(label) + '</button></div>';
}
function key(n){ return '<span class="sk-key">' + n + '</span>'; }
function CHK(ok){ return '<span style="margin-left:auto;width:26px;height:26px;border-radius:50%;background:' + (ok ? '#18B47B' : '#F08A24') + ';color:#fff;display:flex;align-items:center;justify-content:center;flex:none">' + IC(ok ? 14 : 17) + '</span>'; }
function oxBadge(isAns, isMine){ if(!isAns && !isMine) return ''; var t = isAns ? (isMine ? '정답 · 내 답' : '정답') : '내 답'; return '<span style="position:absolute;right:10px;top:10px;font-size:12px;font-weight:900;border-radius:10px;padding:3px 8px;color:#fff;background:' + (isAns ? '#18B47B' : '#F08A24') + '">' + t + '</span>'; }
function optLabel(it, i){ return it._quizSourceLabels ? String.fromCharCode(65 + i) : String(i + 1); }
function optsHTML(it, cols, pad){
  var picked = last && typeof last.picked === 'number' ? last.picked : null;
  return '<div style="display:' + (cols ? 'grid;grid-template-columns:repeat(2,minmax(0,1fr))' : 'flex;flex-direction:column') + ';gap:7px;padding:' + (pad || (cols ? '10px' : '10px')) + ' 16px 0">' + it.options.map(function(o, i){
    var cls = 'sk-opt', mark = '';
    if(last){ if(i === it.a){ cls += ' sk-ok'; mark = CHK(true) + '<span class="sk-sr"> · 정답 보기' + (i === picked ? ' · 선택한 보기' : '') + '</span>'; } else if(i === picked){ cls += ' sk-no'; mark = CHK(false) + '<span class="sk-sr"> · 선택한 보기</span>'; } }
    else if(SK.sel === i) cls += ' sk-sel';
    return '<button class="' + cls + '" type="button" data-sk="sel" data-i="' + i + '"' + (last ? ' disabled' : '') + ' aria-pressed="' + (SK.sel === i) + '">' + key(optLabel(it, i)) + '<span>' + Rt(o) + '</span>' + mark + '</button>';
  }).join('') + '</div>';
}
function answerFoot(){ return foot('확인', SK.sel !== null, 'data-act="answer" data-v="' + (SK.sel === null ? '' : SK.sel) + '"'); }
var BUB = { mc: '알맞은 답을 고르세요.', ox: '맞으면 O, 틀리면 X를 고르세요.', stack: '카드를 한 장씩 넘기며 알맞은 답을 고르세요.' };
var PAST = [['#DFF3E7', '#8FD3AE'], ['#DEEFFF', '#8EC0EE'], ['#EEE4FA', '#BFA4EC'], ['#FCE7EA', '#EDA6B0'], ['#FFF1CC', '#EFCB6A'], ['#FCE9D8', '#EDB27C']];
var CARDBTN = 'min-width:64px;height:52px;padding:0 18px;border-radius:16px;font:inherit;font-size:19px;font-weight:700;';
function stkPh(c){ var w = String((c && c.word) || '').trim(); return (w === '' || /^[가-힣]{1,4}\s*\d+$/.test(w)) && String((c && c.ex) || '').trim() !== ''; }
/* Nam 12-26 2차: 대화의 '나'는 학생이 고른 캐릭터(서윤·하준), 상대 하준과 겹치면 상대를 서윤으로 */
function dlgArt(cast, who){ if(who === 'me') return P(meWho()); var k = cast && cast[who] ? cast[who] : 'hajun'; if(k === 'student') return P(meWho()); if(k === 'hajun' && meWho() === 'hajun') return P('seoyun'); return artOf(k); }
function artOf(key){ if(key === 'student') return P(meWho()); if(key === 'hajun') return P('hajun'); try{ return WINTER_ART[key] || P('hajun'); }catch(e){ return P('hajun'); } }

function dlgLine(ln, cast, anim, old){
  var R2 = old ? function(t){ return E(plain(t)); } : Rt;
  if(ln.who === 'nar') return '<p style="' + anim + 'text-align:center;font-size:14px;color:#5F6375;background:#ECEDF3;border-radius:12px;padding:8px 12px;line-height:1.5">' + R2(ln.text) + '</p>';
  var raw = String(ln.text || ''), m = /^([가-힣a-zA-Z ]{1,14})[：:]\s*/.exec(raw), name = m ? m[1] : '', txt = m ? raw.slice(m[0].length) : raw;
  var self = ln.who === 'me';
  var src = dlgArt(cast, ln.who);
  if(self) return '<div style="display:flex;justify-content:flex-end;align-items:flex-end;gap:8px;' + anim + '"><div class="sk-bub sk-me" style="max-width:250px">' + R2(txt) + '</div>' + face(src, 40) + '</div>';
  return '<div style="display:flex;align-items:flex-end;gap:8px;' + anim + '">' + face(src, 40) + '<div style="max-width:250px">' + (name ? '<p class="sk-lbl" style="margin:0 0 4px 4px">' + E(name) + '</p>' : '') + '<div class="sk-bub">' + R2(txt) + '</div></div></div>';
}
function quizView(){
  var it = curIt(); if(!it) return resultView();
  var h = '<div class="sk-ph" style="padding-bottom:calc(' + (last ? 340 : 130) + 'px + env(safe-area-inset-bottom))">' + (curIt() && curIt().type === 'dialog' ? '<div class="sk-qhd">' + qtop() + qmeta() + '</div>' : qtop() + qmeta());
  var old = isOld(), tp = it.type;
  if(tp === 'mc'){
    if(it.sent) h += bubble(it.q) + card(tagHTML(it.tag) + '<p style="font-size:' + (old ? 21 : 17) + 'px;line-height:1.75;margin-top:' + (it.tag ? 10 : 0) + 'px;' + (old ? 'color:#3A2A1C;font-weight:500' : '') + '">' + it.sent.map(Rt).join('<br>') + '</p>');
    else h += bubble(BUB.mc) + card(tagHTML(it.tag) + '<p style="font-size:18px;font-weight:700;line-height:1.6;margin-top:' + (it.tag ? 10 : 0) + 'px">' + Rt(it.q) + '</p>');
    h += optsHTML(it) + answerFoot();
  }
  else if(tp === 'ox'){
    h += bubble(BUB.ox) + card('<span class="sk-tag" style="align-self:flex-start;height:24px;font-size:12px' + (old ? ';background:#F1E4CF;color:#6B4426' : '') + '">' + E(it.tag || 'O / X') + '</span><p style="font-size:20px;font-weight:700;line-height:1.6">' + Rt(it.q) + '</p>' + (it.sent ? '<p style="font-size:16px;line-height:1.7;color:#3A3D50">' + it.sent.map(Rt).join('<br>') + '</p>' : ''), 'padding:26px 22px;min-height:170px;display:flex;flex-direction:column;justify-content:center;gap:14px');
    var picked = last ? last.picked : null;
    h += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:20px 18px 0">' + [[true, 'O', 58, '맞아요', 'o'], [false, 'X', 59, '틀려요', 'x']].map(function(o){
      var st = 'border:2.5px solid #E8E9F0;background:#fff;box-shadow:0 5px 0 #E8E9F0;color:#1E2030';
      if(last){ if(o[0] === !!it.a) st = 'border:2.5px solid #18B47B;background:#EBF9F3;box-shadow:0 5px 0 #18B47B;color:#0B7A51'; else if(picked === o[0]) st = 'border:2.5px solid #F08A24;background:#FFF5E6;box-shadow:0 5px 0 #F08A24;color:#B45309'; }
      else if(SK.sel === o[4]) st = 'border:2.5px solid #6B5BEF;background:#F4F2FF;box-shadow:0 5px 0 #6B5BEF;color:#3B2DB8';
      return '<button type="button" data-sk="sel" data-i="' + o[4] + '"' + (last ? ' disabled' : '') + ' aria-pressed="' + (SK.sel === o[4]) + '" style="position:relative;height:140px;border-radius:26px;' + st + ';font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px"><span class="sk-key" style="position:absolute;left:12px;top:12px">' + o[1] + '</span>' + IC(o[2]) + '<b style="font-size:16px">' + o[3] + '</b>' + (last ? oxBadge(o[0] === !!it.a, picked === o[0]) : '') + '</button>';
    }).join('') + '</div>' + foot('확인', SK.sel !== null, 'data-act="ox" data-v="' + (SK.sel || '') + '"');
  }
  else if(tp === 'blank'){
    var d = run.draft, used = {}, si = 0;
    d.slots.forEach(function(v){ if(v >= 0) used[v] = 1; });
    var body = (it.sent || [it.q]).map(function(line){
      var parts = String(line).split('___'), out = '';
      parts.forEach(function(p, k){
        out += Rt(p);
        if(k < parts.length - 1){
          var idx = si++, v = d.slots[idx];
          if(v >= 0){
            var bg = '#6B5BEF', sh = '#4F3FD0';
            if(last){ var ok = String(it.chips[v]).trim() === String(it.a[idx]).trim(); bg = ok ? '#18B47B' : '#F08A24'; sh = ok ? '#0F8A5C' : '#C96A12'; }
            out += '<button type="button" class="sk-slot' + (last && bg === '#F08A24' ? ' sk-no' : '') + '" data-si="' + idx + '"' + (last ? ' disabled' : ' data-act="slot" data-i="' + idx + '"') + ' style="display:inline-flex;align-items:center;justify-content:center;min-width:64px;height:44px;padding:0 12px;margin:0 4px;vertical-align:middle;border:0;border-radius:12px;background:' + bg + ';color:#fff;font:inherit;font-weight:900;box-shadow:0 3px 0 ' + sh + '">' + E(it.chips[v]) + '</button>';
          } else out += '<span class="sk-slot" role="img" aria-label="빈칸 ' + (idx + 1) + '" style="display:inline-flex;min-width:64px;height:44px;margin:0 4px;vertical-align:middle;border-radius:12px;border:2px dashed #C9C2F7;background:#F8F7FF"></span>';
        }
      });
      return out;
    }).join('<br>');
    var q = String(it.q || '').replace('다음 빈 칸', '빈칸').replace('다음 빈칸', '빈칸');
    h += bubble(q) + card(tagHTML(it.tag) + '<p style="font-size:' + (body.length > 400 ? 17 : 20) + 'px;line-height:2.1;margin-top:' + (it.tag ? 12 : 0) + 'px;font-weight:500">' + body + '</p>', 'padding:24px 20px');
    if(last && !last.correct) h += card('<p class="sk-lbl">정답</p><p style="font-size:17px;font-weight:700;margin-top:4px">' + E(it.a.join(' · ')) + '</p>', 'padding:14px 18px');
    if(!last){
      h += '<p class="sk-lbl" style="padding:22px 20px 0">낱말 카드</p><div style="display:flex;flex-wrap:wrap;gap:10px;padding:10px 18px 0">' + d.pool.map(function(ci){
        return used[ci] ? '<button type="button" disabled style="' + CARDBTN + 'background:#ECEDF3;border:2px dashed #CFD1DD;color:transparent">' + E(it.chips[ci]) + '</button>' :
          '<button type="button" class="sk-pr" data-act="chip" data-i="' + ci + '" style="' + CARDBTN + 'background:#fff;border:2px solid #E3E0F7;box-shadow:0 3px 0 #E3E0F7;color:#1E2030">' + E(it.chips[ci]) + '</button>';
      }).join('') + '</div><p class="sk-sub" style="padding:14px 20px 0">카드를 누르면 빈칸에 들어가요. 빈칸을 누르면 돌아와요.</p>';
    }
    h += foot('확인', d.slots.length > 0 && d.slots.every(function(v){ return v >= 0; }), 'data-act="blank-check"');
  }
  else if(tp === 'order'){
    var d3 = run.draft;
    var tray = d3.placed.map(function(ci, p){
      var bg = '#6B5BEF', sh = '#4F3FD0';
      if(last){ var ok = ci === it.answer[p]; bg = ok ? '#18B47B' : '#F08A24'; sh = ok ? '#0F8A5C' : '#C96A12'; }
      return '<button type="button"' + (last && bg === '#F08A24' ? ' class="sk-no"' : '') + ' data-tp="' + p + '"' + (last ? ' disabled' : ' data-act="oplace" data-p="' + p + '"') + ' style="display:inline-flex;align-items:center;justify-content:center;min-width:58px;height:48px;padding:0 14px;border:0;border-radius:14px;background:' + bg + ';color:#fff;font:inherit;font-size:18px;font-weight:700;box-shadow:0 3px 0 ' + sh + '">' + E(it.cards[ci]) + '</button>';
    }).join('');
    for(var e = d3.placed.length; e < it.answer.length; e++) tray += '<span style="display:inline-block;width:58px;height:48px;border-radius:14px;border:2px dashed #C9C2F7;background:#F8F7FF"></span>';
    h += bubble(it.q) + card((it.cond ? '<p class="sk-lbl" style="display:flex;justify-content:space-between"><span>조건</span><span>' + run.draft.placed.length + ' / ' + it.answer.length + '</span></p><p style="margin-top:6px;font-size:15px;font-weight:700;color:#3B2DB8;background:#F4F2FF;border-radius:12px;padding:10px 12px">' + E(it.cond) + '</p>' : '') + '<div class="sk-tray" style="display:flex;flex-wrap:wrap;align-items:flex-start;align-content:flex-start;gap:8px;margin-top:' + (it.cond ? 16 : 0) + 'px;padding:14px 0 16px;border-bottom:2px solid #ECEDF3;min-height:80px">' + tray + '</div>', 'padding:18px');
    if(last && !last.correct) h += card('<p class="sk-lbl">정답</p><p style="font-size:17px;font-weight:700;margin-top:4px">' + E(it.answer.map(function(i){ return it.cards[i]; }).join(' ')) + '</p>', 'padding:14px 18px');
    if(!last){
      h += '<div class="sk-chips" style="display:flex;flex-wrap:wrap;gap:10px;padding:22px 18px 0">' + d3.pool.map(function(ci){
        return d3.placed.indexOf(ci) >= 0 ? '<button type="button" disabled style="' + CARDBTN + 'background:#ECEDF3;border:2px dashed #CFD1DD;color:transparent">' + E(it.cards[ci]) + '</button>' :
          '<button type="button" class="sk-pr" data-act="ocard" data-i="' + ci + '" style="' + CARDBTN + 'background:#fff;border:2px solid #E3E0F7;box-shadow:0 3px 0 #E3E0F7;color:#1E2030">' + E(it.cards[ci]) + '</button>';
      }).join('') + '</div><p class="sk-sub" style="padding:16px 20px 0">' + (it.cards.length > it.answer.length ? '남는 카드도 있어요. 조건에 맞는 카드만 고르세요.' : '카드를 차례대로 눌러 문장을 만드세요.') + ' 놓인 카드를 누르면 빠지고, 누른 채로 끌면 자리를 옮겨요.</p>' + (d3.placed.length ? '<div style="padding:12px 18px 0"><button type="button" data-act="oclear" class="sk-btn sk-b-gho" style="height:42px;font-size:14px;padding:0 14px">처음부터 다시 놓기</button></div>' : '');
    }
    h += foot('확인', d3.placed.length === it.answer.length, 'data-act="order-check"');
  }
  else if(tp === 'match'){
    var d4 = run.draft;
    var usedBy = {}; Object.keys(d4.map).forEach(function(l){ if(d4.map[l] !== undefined) usedBy[d4.map[l]] = +l; });
    var cells = '';
    it.pairs.forEach(function(p, i){
      var j = d4.right[i];
      [['mleft', 'data-i', i, Rt(p[0]), d4.map[i] !== undefined ? i : null, d4.sel === i], ['mright', 'data-j', j, '<b>' + E(it.pairs[j][1]) + '</b>', usedBy[j] !== undefined ? usedBy[j] : null, d4.selR === j]].forEach(function(c){
        var st = 'background:#fff;border:2px solid #E8E9F0;box-shadow:0 3px 0 #E8E9F0';
        if(last && c[4] !== null){
          var ok = it.pairs[d4.map[c[4]]][1] === it.pairs[c[4]][1];
          st = ok ? 'background:#EBF9F3;border:2px solid #A6E3C9;color:#0B7A51' : 'background:#FFF5E6;border:2px solid #F7D199;color:#B45309';
        } else if(!last && c[5]) st = 'background:#F4F2FF;border:2px solid #6B5BEF;box-shadow:0 3px 0 #6B5BEF';
        else if(c[4] !== null){ var pc = PAST[c[4] % PAST.length]; st = 'background:' + pc[0] + ';border:2px solid ' + pc[1]; }
        var mk = ''; if(last && c[4] !== null){ var ok2 = it.pairs[d4.map[c[4]]][1] === it.pairs[c[4]][1]; mk = '<span aria-hidden="true" style="position:absolute;right:6px;top:6px;width:20px;height:20px;border-radius:50%;background:' + (ok2 ? '#18B47B' : '#F08A24') + ';color:#fff;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center">' + (ok2 ? '✓' : '✕') + '</span><span class="sk-sr"> · ' + (ok2 ? '맞게 이음' : '틀리게 이음') + '</span>'; }
        var mcls = ''; if(last && c[4] !== null) mcls = it.pairs[d4.map[c[4]]][1] === it.pairs[c[4]][1] ? ' class="sk-mok"' : ' class="sk-no"';
        cells += '<button type="button"' + mcls + (last ? ' disabled' : ' data-act="' + c[0] + '" ' + c[1] + '="' + c[2] + '"') + ' aria-pressed="' + (!!c[5]) + '" style="position:relative;min-height:64px;border-radius:18px;font:inherit;font-size:16px;font-weight:500;color:#1E2030;padding:6px 10px;line-height:1.35;' + st + '">' + c[3] + mk + '</button>';
      });
    });
    var np = Object.keys(d4.map).filter(function(k){ return d4.map[k] !== undefined; }).length, allp = np === it.pairs.length;
    var tg = it.tag && /↔/.test(it.tag) ? it.tag.split('↔') : null;
    h += bubble(it.q) + (it.sent ? card('<p style="font-size:15px;line-height:1.75;color:#3A3D50">' + it.sent.map(Rt).join('<br>') + '</p>', 'padding:14px 18px') : '') + '<div style="display:flex;justify-content:space-between;padding:18px 22px 0" class="sk-lbl"><span>' + (tg ? E(tg[0].trim()) : '왼쪽') + '</span><span>' + (tg ? E(tg[1].trim()) : '오른쪽') + '</span></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:10px 18px 0">' + cells + '</div>';
    if(last && !last.correct) h += card('<p class="sk-lbl">정답</p><p style="font-size:15px;font-weight:700;margin-top:4px;line-height:1.6">' + it.pairs.map(function(p){ return E(plain(p[0])) + ' → ' + E(p[1]); }).join('<br>') + '</p>', 'padding:14px 18px');
    if(!last) h += '<div style="margin:18px 18px 0;display:flex;align-items:center;gap:10px;background:' + (np ? '#EBF9F3' : '#F4F2FF') + ';color:' + (np ? '#0B7A51' : '#4B3BC9') + ';border-radius:16px;padding:12px 14px;font-size:14px;font-weight:700">' + (np ? IC(57) + np + '쌍 이었어요 · ' + (it.pairs.length - np) + '쌍 남음' : '왼쪽과 오른쪽을 하나씩 눌러 이어 보세요. 다른 짝을 누르면 다시 이어져요.') + '</div>';
    h += foot(allp ? '확인' : '모두 짝지으면 확인', allp, 'data-act="match-check"', false);
  }
  else if(tp === 'stack'){
    var d5 = run.draft;
    h += bubble(BUB.stack) + (it.sent ? card('<p style="font-size:15px;line-height:1.75;color:#3A3D50">' + it.sent.map(Rt).join('<br>') + '</p>', 'padding:14px 18px') : '');
    if(last){
      var cn = d5.results.filter(function(r){ return r.ok; }).length;
      h += card('<p style="font-size:16px;font-weight:900">' + cn + ' / ' + d5.cards.length + ' 정답</p><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">' + d5.results.map(function(r){
        return '<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:' + (r.ok ? '#EBF9F3' : '#FFF5E6') + '">' + CHK(r.ok).replace('margin-left:auto;', '') + '<span style="flex:1">' + Rt(stkPh(r) ? r.ex : (r.word + (r.ex ? ' · ' + r.ex : ''))) + '</span><b>' + E(r.pos) + '</b>' + (r.ok ? '' : '<span class="sk-sub">내 답 ' + E(r.mine) + '</span>') + '</div>';
      }).join('') + '</div>');
    } else {
      var c5 = d5.cards[d5.idx] || {}, fl = SK.flash, plh = stkPh(c5), left5 = d5.cards.length - d5.idx;
      h += '<div style="display:flex;justify-content:center;gap:5px;padding:14px 18px 0" aria-hidden="true">' + d5.cards.map(function(_, j){ var r = d5.results[j]; return '<i style="width:' + (j === d5.idx ? 18 : 8) + 'px;height:8px;border-radius:99px;background:' + (r ? (r.ok ? '#18B47B' : '#F08A24') : j === d5.idx ? '#6B5BEF' : '#DCDDE6') + '"></i>'; }).join('') + '</div>';
      h += '<div style="position:relative;height:250px;margin:16px 34px 0"><div class="sk-under" data-p="2" style="position:absolute;inset:0;border-radius:26px;background:#fff;border:1.5px solid #DCD6FF;box-shadow:0 8px 14px -12px rgba(32,37,43,.22);transform-origin:50% 100%;transform:translateY(14px) rotate(1.4deg) scale(.932);' + (left5 < 3 ? 'display:none' : '') + '"></div><div class="sk-under" data-p="1" style="position:absolute;inset:0;border-radius:26px;background:#fff;border:1.5px solid #E3E0F7;box-shadow:0 8px 14px -12px rgba(32,37,43,.22);transform-origin:50% 100%;transform:translateY(7px) rotate(-1.2deg) scale(.966);' + (left5 < 2 ? 'display:none' : '') + '"></div>' +
        '<div class="sk-card sk-stkcard' + (fl === false ? ' sk-shake' : '') + '" style="position:absolute;inset:0;border-radius:26px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:2px solid ' + (fl === true ? '#18B47B' : fl === false ? '#F08A24' : '#E3E0F7') + ';box-shadow:0 10px 18px -14px rgba(32,37,43,.32);transform-origin:50% 100%"><span class="sk-lbl" style="position:absolute;top:16px;right:18px">' + (d5.idx + 1) + ' / ' + d5.cards.length + '</span><span class="sk-lbl" style="position:absolute;top:16px;left:18px;color:#0B7A51">맞힘 ' + d5.results.filter(function(r){ return r.ok; }).length + '</span><span class="sk-lbl">' + E(it.prompt || '이 단어의 품사는?') + '</span><p style="font-size:' + (plh ? 24 : 46) + 'px;font-weight:900;color:#3B2DB8;text-align:center;padding:0 14px;line-height:1.3">' + (plh ? Rt(c5.ex) : E(c5.word)) + '</p>' + (plh ? '' : '<p style="font-size:18px;text-align:center;padding:0 12px">' + Rt(c5.ex || '') + '</p>') +
        (fl != null ? '<p style="font-size:14px;font-weight:900;color:' + (fl ? '#0B7A51' : '#B45309') + '">' + (fl ? '맞았어요!' : '정답은 ' + E(c5.pos)) + '</p>' : '') + '</div></div>';
      h += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:34px 18px 0">' + (it.options || []).map(function(o, i){
        var on = SK.sel === o;
        return '<button type="button" data-sk="sel" data-v="' + E(o) + '"' + (fl != null ? ' disabled' : '') + ' aria-pressed="' + on + '" style="min-height:52px;border-radius:16px;font:inherit;font-size:16px;font-weight:700;color:#1E2030;background:' + (on ? '#F4F2FF' : '#fff') + ';border:2px solid ' + (on ? '#6B5BEF' : '#E8E9F0') + ';box-shadow:0 3px 0 ' + (on ? '#6B5BEF' : '#E8E9F0') + '">' + E(o) + '</button>';
      }).join('') + '</div>';
    }
  }
  else if(tp === 'dialog'){
    /* M103: 대화형 전면 개편 — 은은한 배경의 독립 대화 박스, 한 번에 대사 1개, 항상 대화→문제, 튀어나오는 연출/강제 스크롤 제거 */
    var dk = itemKey(), lines = it.lines || [], ready = dialogReady(it), step = Math.min(dialogCursor(it), Math.max(0, lines.length - 1)), cast = it.cast || null;
    h += '<div style="display:flex;justify-content:center;padding:10px 0 0"><span class="sk-tag" style="background:#E3F4FA;color:#0E6A8C">' + IC(56) + '장면 · ' + E(it.scene || '대화') + (last || ready ? ' · 문제' : ' · 대사 ' + (step + 1) + '/' + lines.length) + '</span></div>';
    h += '<div class="sk-dlg-box" style="margin:12px 18px 0;padding:14px 12px;border-radius:20px;background:#F3F1FC;border:1px solid #E4DFF8;display:flex;flex-direction:column;gap:10px">';
    if(lines[step]){
      h += '<div class="sk-dl-one" data-k="' + step + '">' + dlgLine(lines[step], cast, '', false) + '</div>';
    }
    h += '</div>';
    if(!last && !ready) h += '<div class="sk-fxb" style="padding:14px 18px 26px;display:flex;gap:10px;background:linear-gradient(rgba(244,245,249,0),#F4F5F9 30%)"><button type="button" class="sk-btn sk-b-pri" data-sk="dnext" style="flex:1">다음</button></div>';
    if(ready){
      h += '<div class="sk-card sk-dlq" style="margin:16px 18px 0;padding:14px 16px;border-radius:20px;animation:none"><p style="font-size:16px;font-weight:700">' + Rt(it.q) + '</p></div>' + optsHTML(it, it.options.every(function(o){ return plain(o).length <= 8; })) + (last ? '' : '<div class="sk-fxb" style="padding:14px 18px 26px;display:flex;gap:10px;align-items:center;background:linear-gradient(rgba(244,245,249,0),#F4F5F9 30%)"><button class="sk-btn sk-b-gho" type="button" data-sk="hint" aria-label="개념 다시 보기" style="width:56px;padding:0;flex:none">' + IC(54) + '</button><p class="sk-lbl" style="flex:1;text-align:center">보기를 누르면 바로 채점돼요</p></div>');
    }
  }
  else if(tp === 'book'){
    var yr = (String(it.src || '').match(/(1[5-9]\d\d)/) || [])[1] || '';
    var srcShort = String(it.src || '').replace(/^.*?\(/, '').replace(/\)\s*,?\s*/, ' · ').replace(/\s*\(\d{4}-\d\d-\d\d 판\)/, '');
    h += '<div style="display:flex;justify-content:center;padding:10px 0 0"><span class="sk-tag" style="background:#FBEFE3;color:#8A4A24">' + IC(55) + E(it.genre || '글') + ' · ' + (it.storyId ? '이어 읽기 ' + (run.i + 1) + ' / ' + run.len : '명작 원문 발췌') + '</span></div>';
    h += '<div style="display:flex;align-items:center;gap:12px;padding:12px 18px 0"><span style="width:48px;height:62px;border-radius:6px 12px 12px 6px;background:#B8573D;box-shadow:inset 5px 0 0 rgba(0,0,0,.18),0 4px 10px rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;color:#FFE9C2;flex:none">' + IC(55) + '</span><div><p style="font-size:17px;font-weight:900">' + E(it.bookTitle || '') + '</p><p class="sk-sub">' + [it.author, it.genre, yr].filter(Boolean).map(E).join(' · ') + '</p></div></div>';
    h += '<div class="sk-card" style="margin:14px 18px 0;padding:20px;background:#FFFCF5">' + (it.passage || []).map(function(p, k){ return '<p style="font-size:17px;line-height:1.9;color:#2B2A33' + (k ? ';margin-top:6px' : '') + '">' + Rt(p) + '</p>'; }).join('') + (last && (it.gloss || []).some(function(g){ return g && g.w && g.m; }) ? '<dl class="sk-gloss" aria-label="어휘 풀이">' + it.gloss.filter(function(g){ return g && g.w && g.m; }).map(function(g){ return '<div><dt>' + E(g.w) + '</dt><dd>' + E(g.m) + '</dd></div>'; }).join('') + '</dl>' : '') + '<p style="font-size:11.5px;color:#6E7183;margin-top:10px">— 「' + E(it.bookTitle || '') + '」' + (it.author ? ' · ' + E(it.author) : '') + (it.storyId && it.sourceLabel ? ' · ' + E(it.sourceLabel) : srcShort ? ' · ' + E(srcShort) : '') + '</p>' + '</div>';
    h += '<p style="padding:16px 22px 0;font-size:16px;font-weight:700;line-height:1.5">' + Rt(it.q) + '</p>' + optsHTML(it, false, '12px') + answerFoot();
  }
  else if(tp === 'write'){
    var d7 = run.draft || { text: '' }, ok7 = last && last.correct, sent7 = it.mode === 'sentence';
    var label = it.vocabKind ? it.vocabKind + ' · 뜻풀이' : (it.mode === 'cloze' ? '의미 힌트' : (it.tag || '쓰기'));
    var head = it.mode === 'cloze' || it.vocabKind ? (it.hint || it.q) : it.q;
    var given7 = last ? (last.given || d7.text || '') : '';
    var box7 = last ? '<span style="display:inline-flex;vertical-align:middle;align-items:center;min-height:46px;padding:0 12px;border-radius:12px;background:' + (ok7 ? '#18B47B' : '#F08A24') + ';color:#fff;font-weight:900">' + E(given7 || '　') + '</span>'
      : sent7 ? '<textarea class="sk-win" data-write-input rows="3" aria-label="문장 쓰기" placeholder="' + E(it.placeholder || '여기에 문장을 쓰세요') + '" style="display:block;width:100%;padding:10px 12px;border-radius:14px;background:#EEF4FF;border:2px solid #6B5BEF;font:inherit;font-size:18px;font-weight:700;color:#3B2DB8;outline:none;resize:vertical">' + E(d7.text || '') + '</textarea>'
      : '<input class="sk-win" data-write-input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="빈칸에 들어갈 말" placeholder="' + E(it.mode === 'cloze' ? '' : (it.placeholder || '')) + '" value="' + E(d7.text || '') + '" style="display:inline-block;vertical-align:middle;height:46px;width:' + Math.max(120, 40 + 22 * String((it.answer || [''])[0] || '').length) + 'px;max-width:100%;padding:0 12px;border-radius:12px;background:#EEF4FF;border:2px solid #6B5BEF;font:inherit;font-size:20px;font-weight:900;color:#3B2DB8;outline:none">';
    /* 앞에서 푼 빈칸 문장은 채운 채로 위에 쌓아 보여 준다(예전 '어휘 노트'처럼) */
    var prev7 = '';
    if(it.mode === 'cloze'){
      for(var k7 = 0; k7 < run.i; k7++){
        var wi = run.items[run.ids[k7]] || ITEM_BY_ID[run.ids[k7]], wd = run.picks && run.picks[k7];
        if(!wi || wi.type !== 'write' || wi.mode !== 'cloze') continue;
        var fr = String(wi.frame || '').split('___');
        prev7 += '<p style="font-size:15px;line-height:1.7;color:#5F6375">' + E(fr[0]) + '<b style="color:' + (run.hits[k7] ? '#0B7A51' : '#B45309') + '">' + E(wd || '…') + '</b>' + E(fr.slice(1).join('___')) + '</p>';
      }
    }
    var frame7 = String(it.frame || it.example || ''), sp = frame7.split('___');
    h += '<div class="sk-card" style="margin:16px 18px 0;overflow:hidden;border-radius:26px"><div style="background:#F4F2FF;padding:18px 20px 16px;text-align:center"><span class="sk-tag" style="background:#fff;height:24px;font-size:12px">' + E(label) + '</span><p style="font-size:' + (String(head).length > 50 ? 17 : 20) + 'px;font-weight:900;line-height:1.5;margin-top:10px;color:#2A2160">' + Rt(head) + '</p>' + (it.pos && !it.vocabKind ? '<p class="sk-sub" style="margin-top:6px">품사 · ' + E(it.pos) + '</p>' : '') + '</div>' +
      '<div style="padding:18px 20px 22px">' + (prev7 ? '<div style="display:flex;flex-direction:column;gap:4px;padding-bottom:12px;margin-bottom:12px;border-bottom:2px dashed #ECEDF3"><p class="sk-lbl">' + E(stTitle(stageNow())) + ' · 앞에서 쓴 낱말</p>' + prev7 + '</div>' : '') +
      (sent7 ? (it.frame ? '<p style="font-size:16px;line-height:1.7;margin-bottom:10px">' + Rt(it.frame) + '</p>' : '') + box7 : '<p style="font-size:20px;line-height:2;font-weight:500">' + (frame7.indexOf('___') >= 0 ? Rt(sp[0]) + ' ' + box7 + ' ' + Rt(sp.slice(1).join('___')) : (frame7 ? Rt(frame7) + '<br>' : '') + box7) + '</p>') + '</div></div>';
    var cshow = (it.cond || []).map(function(c, i){ if(it.mode === 'cloze' && it.hint && (plain(c).replace(/\s/g, '') === plain(it.hint).replace(/\s/g, '') || (it.pos && plain(c).replace(/\s/g, '') === '품사:' + String(it.pos).replace(/\s/g, '')))) return -1; return i; }).filter(function(i){ return i >= 0; });
    if(cshow.length){
      var res7 = null; try{ res7 = checkWrite(it, d7.text || ''); }catch(e){}
      h += '<div class="sk-card" style="margin:12px 18px 0;padding:14px 16px" id="skConds"><p class="sk-lbl">조건</p>' + cshow.map(function(i){ var c = it.cond[i]; var okc = !!(res7 && res7.flags && res7.flags[i]); return '<p data-cond="' + i + '" style="display:flex;gap:8px;align-items:center;margin-top:6px;font-size:14.5px;font-weight:700;color:' + (okc ? '#0B7A51' : '#5F6375') + '"><span>' + (okc ? '✓' : '○') + '</span>' + E(c) + '</p>'; }).join('') + '</div>';
    }
    if(last && !ok7) h += card('<p class="sk-lbl">정답</p><p style="font-size:17px;font-weight:700;margin-top:4px">' + E((it.answer || [it.sample || '']).join(' / ')) + '</p>', 'padding:14px 18px');
    var can = false; try{ can = !!normWrite(d7.text || ''); }catch(e){ can = !!String(d7.text || '').trim(); }
    if(!last) h += '<p class="sk-sub" style="padding:14px 20px 0;line-height:1.5">' + (sent7 ? '조건을 지켜 쓰면 정답이에요.' : '뜻과 품사에 맞는 낱말이면 정답으로 쳐요. 쓰고 나서 엔터를 누르세요.') + '</p>';
    h += foot('확인', can, 'data-act="write-check"', false);
  }
  else {
    h += bubble('이 문항은 새 화면에서 아직 보여 줄 수 없어요.') + foot('다음', true, 'data-sk="skip"', false);
  }
  if(last) h += fbHTML(it);
  h += '</div>';
  if(SK.sheet === 'hint') h += hintSheet();
  return h;
}

/* ---------- 채점 판 (시안 07·08) ---------- */
function fbHTML(it){
  var ok = last.correct, wexp = !ok ? wrongExpOf(it, last) : '', exp = wexp || it.exp || it.base || '', noMore = heartsSync().hearts <= 0;
  var nextLabel = run.i + 1 >= run.len || noMore ? '결과 보기' : '계속하기';
  if(SK.fbInit !== itemKey()){ SK.fbInit = itemKey(); if(!ok && (exp || it.type === 'order') && !last.expOpened){ last.showExp = true; last.expOpened = true; } }
  if(!ok && last.fbCollapsed){
    return '<section class="sk-fbs sk-fbmini" role="status" aria-label="채점 미니 바" style="background:#FFF4E0;border-radius:20px 20px 0 0;padding:12px 18px 16px;box-shadow:0 -6px 18px rgba(217,119,6,.14);display:flex;gap:10px;align-items:center">' +
      '<button type="button" data-sk="fb-open" class="sk-btn" style="flex:1;background:#fff;color:#B45309;border:2px solid #F7D199;box-shadow:0 3px 0 #F7D199">해설 다시 보기</button>' +
      '<button type="button" data-act="continue" class="sk-btn sk-b-red" style="flex:1.2">' + nextLabel + '</button></section>';
  }
  /* Nam 12-26: 해설 접기·보기를 눌러 판을 다시 그릴 때 채점 판이 아래로 내려갔다 다시 올라오지 않게(올라오는 움직임은 문항마다 처음 한 번만) */
  /* 제미나이 30회차 [낮음]: 시간(0.45초) 대신 채점 결과 객체(last) 단위로 최초 1회만 올라오는 애니메이션 — 해설 접기 재클릭·같은 문항 재풀이 경계 해소 */
  var fbA = last.__fbShown ? ';animation:none' : ''; last.__fbShown = true;
  var hasExpBox = !!(exp || it.type === 'order');
  var expBtn = hasExpBox ? '<button type="button" data-act="' + (last.showExp ? 'hide-exp' : 'show-exp') + '" class="sk-btn" style="flex:1;background:#fff;color:' + (ok ? '#0B7A51' : '#B45309') + ';border:2px solid ' + (ok ? '#BFEBD8' : '#F7D199') + ';box-shadow:0 4px 0 ' + (ok ? '#BFEBD8' : '#F7D199') + '">' + (last.showExp ? '해설 접기' : '해설 보기') + '</button>' : '';
  if(ok){
    var line = '+' + (last.gain || 10) + ' XP' + (typeof last.sec === 'number' ? ' · ' + Math.max(1, Math.round(last.sec)) + '초' : '') + (run.streak >= 2 ? ' · ' + run.streak + '문제 연속 정답' : '') + (last.note ? ' · ' + last.note : '');
    return '<section class="sk-fbs sk-fbok" role="status" aria-label="채점 결과" style="background:#E7F8F0;border-radius:28px 28px 0 0;padding:22px 20px 26px;box-shadow:0 -8px 24px rgba(15,138,92,.12);max-height:72dvh;overflow:auto' + fbA + '"><div style="display:flex;align-items:center;gap:12px"><span class="sk-hop" style="width:48px;height:48px;border-radius:50%;background:#18B47B;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #0F8A5C;flex:none">' + IC(15) + '</span><div style="flex:1"><p style="font-size:22px;font-weight:900;color:#0B7A51">정답이에요!</p><p style="font-size:14px;color:#0B6A47;font-weight:700">' + E(line) + '</p></div><span style="animation:sk-pop .4s">' + IC(16) + '</span></div>' +
      (last.showExp && exp ? expBox(it, '#0B7A51') : '') +
      '<div style="display:flex;gap:10px;margin-top:18px">' + expBtn + '<button type="button" data-act="continue" class="sk-btn sk-b-grn" style="flex:1.4">' + nextLabel + '</button></div></section>';
  }
  var sub = '';
  if((it.type === 'mc' || it.type === 'book' || it.type === 'dialog' || it.type === 'radio') && typeof last.picked === 'number') sub = '고른 답 ' + optLabel(it, last.picked) + ' ' + plain(it.options[last.picked]) + ' · 정답 ' + optLabel(it, it.a) + ' ' + plain(it.options[it.a]);
  else if(it.type === 'ox') sub = '고른 답 ' + (last.picked ? 'O' : 'X') + ' · 정답 ' + (it.a ? 'O' : 'X');
  else if(it.type === 'order'){
    var pl = (run && run.draft && run.draft.placed) || [], ans = it.answer || [], di = -1;
    for(var oi = 0; oi < ans.length; oi++){ if(pl[oi] !== ans[oi]){ di = oi; break; } }
    sub = '순서를 다시 확인해 보세요' + (di >= 0 ? ' (' + (di + 1) + '번째 카드부터 달라졌어요)' : '');
  }
  else if(it.type === 'blank'){
    var sl = (run && run.draft && run.draft.slots) || [], badS = [];
    (it.a || []).forEach(function(av, si){ var ch = sl[si] >= 0 ? (it.chips && it.chips[sl[si]]) : ''; if(String(ch || '').trim() !== String(av).trim()) badS.push((si + 1) + '번 빈칸: ' + av); });
    sub = badS.length ? '틀린 자리 — ' + badS.join(' · ') : '빈칸의 알맞은 말을 다시 확인해 보세요';
  }
  else if(it.type === 'match'){
    var mp = (run && run.draft && run.draft.map) || {}, badM = [];
    (it.pairs || []).forEach(function(pr, mi){ if(mp[mi] !== mi) badM.push(plain(pr[0]) + '–' + plain(pr[1])); });
    sub = badM.length ? '어긋난 짝 — ' + badM.slice(0, 2).join(', ') : '틀린 짝만 다시 확인해 보세요';
  }
  else if(it.type === 'stack'){
    var wrCards = (run && run.draft && run.draft.results || []).filter(function(r){ return !r.ok; });
    sub = wrCards.length ? '틀린 카드 — ' + wrCards.slice(0, 2).map(function(r){ return (r.word || plain(r.ex || '')).slice(0, 12) + '(' + r.pos + ')'; }).join(', ') : (last.given || '틀린 카드가 있어요');
  }
  else if(it.type === 'write') sub = (last.note ? last.note + ' · ' : '') + '정답 ' + (it.answer || [it.sample || ''])[0] + (last.given ? ' · 내 답 ' + last.given : '');
  else { var at = ''; try{ at = answerText(it); }catch(e){} sub = at ? '정답 ' + at + (last.given ? ' · 내 답 ' + last.given : '') : '정답은 위에 표시했어요'; }
  return '<section class="sk-fbs sk-fbno" role="status" aria-label="채점 결과" style="background:#FFF4E0;border-radius:28px 28px 0 0;padding:20px 20px 26px;box-shadow:0 -8px 24px rgba(217,119,6,.14);max-height:72dvh;overflow:auto' + fbA + '"><div style="display:flex;align-items:flex-start;gap:12px"><span class="sk-shake" style="width:48px;height:48px;border-radius:50%;background:#F08A24;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #C96A12;flex:none">' + IC(18) + '</span><div style="flex:1;min-width:0"><p style="font-size:22px;font-weight:900;color:#B45309">아쉬워요</p><p style="font-size:14px;color:#92400E;font-weight:700;line-height:1.45">' + E(sub) + (heartsNow() !== '∞' ? ' · 하트 ' + heartsNow() + '개 남음' : '') + '</p></div><button type="button" data-sk="fb-close" aria-label="해설 닫기" style="width:34px;height:34px;border-radius:50%;border:1.5px solid #F3C88B;background:#fff;color:#B45309;font:inherit;font-size:20px;font-weight:900;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none">×</button></div>' +
    (last.showExp && hasExpBox ? expBox(it, '#4B3BC9', wexp) : '') +
    '<div style="display:flex;gap:10px;margin-top:16px">' + expBtn + '<button type="button" data-act="continue" class="sk-btn sk-b-red" style="flex:1.4">' + nextLabel + '</button></div></section>';
}
function wrongExpOf(it, ls){
  if(!it || !ls || ls.correct) return '';
  var we = it.wrongExp;
  if(!we) return '';
  if((it.type === 'mc' || it.type === 'book' || it.type === 'dialog' || it.type === 'radio') && typeof ls.picked === 'number'){
    var v = Array.isArray(we) ? we[ls.picked] : we[ls.picked];
    return v ? String(v) : '';
  }
  if(typeof we === 'string') return we;
  return '';
}
function expBox(it, col, wexp){
  var pickedLine = '';
  if(wexp && (it.type === 'mc' || it.type === 'book' || it.type === 'dialog' || it.type === 'radio') && typeof last !== 'undefined' && last && typeof last.picked === 'number' && it.options && it.options[last.picked] !== undefined){
    pickedLine = '<p class="sk-wexp" style="font-size:14px;line-height:1.55;margin-top:6px;color:#92400E;font-weight:700">선택한 답: ' + E(plain(it.options[last.picked])) + ' — ' + E(wexp) + '</p>';
  } else if(wexp){
    pickedLine = '<p class="sk-wexp" style="font-size:14px;line-height:1.55;margin-top:6px;color:#92400E;font-weight:700">' + E(wexp) + '</p>';
  }
  var ordLine = '';
  if(it.type === 'order' && it.answer && it.cards){
    ordLine = '<p class="sk-ordans" style="font-size:14.5px;line-height:1.6;margin-top:6px;font-weight:700;color:#1E2030">' + E(it.answer.map(function(i){ return plain(it.cards[i]); }).join(' ')) + '</p>';
  }
  return '<div style="margin-top:14px;background:#fff;border-radius:18px;padding:14px 16px"><p style="font-size:13px;font-weight:900;color:' + col + '">해설' + (it.base ? ' · ' + E(it.base) : '') + '</p>' + pickedLine + ordLine + (it.exp ? '<p class="sk-expb" style="font-size:14.5px;line-height:1.65;margin-top:6px">' + fmtHanjaGloss(Rt(it.exp)) + '</p>' : '') + '</div>';
}
function fmtHanjaGloss(htmlStr){
  return String(htmlStr || '').replace(/\s*\[한자 풀이:\s*([^\]]+)\]/g, function(_, inner){
    var clean = inner.replace(/\s*·\s*/g, '·').replace(/\s*\/\s*/g, ' / ');
    return '<span class="kg-hanja-gloss">' + clean + '</span>';
  });
}
function hintSheet(){
  var st = run ? (STAGE_FULL[run.stageId] || stageNow()) : null, c = conceptOf(st);
  var h = '<div class="sk-sheetbg" data-sk="close"></div><section class="sk-sheet" role="dialog" aria-modal="true" aria-label="개념 다시 보기">' + grip() + '<h1 style="font-size:20px;font-weight:900;margin-top:14px;display:flex;gap:8px;align-items:center">' + IC(54) + '개념 다시 보기</h1>';
  h += '<div style="margin-top:12px;background:#F4F2FF;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:8px"><p style="font-size:15px;font-weight:900;color:#3B2DB8">' + E(c.head || '이 단계의 개념') + '</p>' + (c.blocks || []).map(function(b){ return '<div style="background:#fff;border-radius:14px;padding:11px 13px"><p style="font-size:13px;font-weight:900;color:#4B3BC9">' + E(b.b) + '</p><p style="font-size:14px;line-height:1.55;margin-top:2px">' + E(b.p) + '</p></div>'; }).join('') + (c.foot ? '<p style="font-size:13px;color:#4B3BC9;line-height:1.5">' + E(c.foot) + '</p>' : '') + '</div>';
  h += '<button type="button" class="sk-btn sk-b-pri" data-sk="close" style="width:100%;margin-top:16px">문제로 돌아가기</button></section>';
  return h;
}

/* ---------- 결과 (시안 15·16) ---------- */
function resultView(){
  var m = STAGE_BY_ID[run.stageId], tp = stTopicOf(m);
  var stopped = run.reason === 'hearts' || run.reason === 'quit';
  var answeredN = stopped ? run.hits.filter(function(v){ return v !== undefined; }).length : run.len;
  var pct = Math.round(run.correct / Math.max(1, answeredN) * 100);
  var stars = stopped ? 0 : pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
  var wrongN = (run.hits || []).filter(function(v){ return v === false; }).length, rev = !!run.review;
  var title = rev && !stopped ? (wrongN ? '복습을 끝냈어요' : '이제 다 맞혔어요!') : run.reason === 'hearts' ? '하트를 다 썼어요' : run.reason === 'quit' ? '여기까지 기록했어요' : pct === 100 ? '모두 맞혔어요!' : pct >= 90 ? '아주 좋아요!' : pct >= 80 ? '잘했어요!' : pct >= 50 ? '조금만 더!' : '다시 해 봐요';
  var saved = false; try{ saved = window.V2Avatar && V2Avatar.hasSaved(); }catch(e){}
  var who = saved ? meWho() : run.resultActor === 'hajun' ? 'hajun' : 'seoyun';
  var avHTML = ''; try{ if(saved && !stopped) avHTML = V2Avatar.renderResult(pct); }catch(e){}
  var mood = stopped ? (run.reason === 'hearts' ? 'sad' : 'talk') : pct === 100 ? 'cheer' : pct >= 80 ? 'joy' : pct < 50 ? 'sad' : 'talk';
  var conf = [[40, 70, 10, '#FFC531'], [330, 90, 12, '#6B5BEF'], [70, 200, 8, '#F0565B'], [318, 220, 10, '#18B47B'], [190, 50, 8, '#2D9CDB'], [110, 120, 14, '#C9C1FF'], [285, 150, 7, '#FFC531']];
  var h = '<div class="sk-ph sk-scr sk-result" style="align-items:center;overflow-x:clip;overflow-y:visible;padding-bottom:calc(120px + env(safe-area-inset-bottom,0px))">' + (!stopped && pct >= 70 ? conf.map(function(q, i){ return '<i aria-hidden="true" style="position:absolute;left:' + (q[0] / 390 * 100) + '%;top:' + q[1] + 'px;width:' + q[2] + 'px;height:' + q[2] + 'px;border-radius:3px;background:' + q[3] + ';transform:rotate(25deg);animation:sk-pop .5s ' + (i * 0.06).toFixed(2) + 's both"></i>'; }).join('') : '');
  h += '<div class="sk-rhero" style="position:relative;margin-top:60px;width:170px;height:170px;border-radius:50%;background:#EEEBFF;display:flex;align-items:center;justify-content:center;animation:sk-pop .45s">' + (avHTML ? '<div class="sk-av" style="width:146px;height:146px;border-radius:50%;overflow:hidden;background:#fff;box-shadow:0 0 0 3px #fff;display:flex;align-items:flex-end;justify-content:center">' + avHTML + '</div>' : face(P(who, mood, 'full'), 146, 'object-position:50% 8%')) + '<span style="position:absolute;right:-6px;bottom:6px;background:#FFC531;color:#5A3A00;font-weight:900;border-radius:14px;padding:6px 10px;font-size:15px;box-shadow:0 3px 0 #E0A100">' + pct + '점</span></div>';
  h += '<div' + (!stopped && pct === 100 ? ' class="sk-stars3"' : '') + ' role="img" style="display:flex;gap:6px;margin-top:20px" aria-label="별 ' + stars + '개">' + [0, 1, 2].map(function(i){ var s = IC(i === 1 ? 73 : 72); if(i >= stars) s = IC(74).replace(i === 1 ? 'width="40" height="40"' : 'x', i === 1 ? 'width="46" height="46"' : 'x'); return '<span style="animation:sk-pop .4s ' + (0.3 + i * 0.15) + 's both">' + s + '</span>'; }).join('') + '</div>';
  h += '<h1 style="font-size:28px;font-weight:900;margin-top:10px">' + E(title) + '</h1><p class="sk-sub" style="margin-top:4px;font-size:14px;text-align:center;padding:0 20px">' + E(cName(tp)) + ' · ' + E(stLabel(m)) + ' · ' + run.round + '회차 · 정답 ' + run.correct + '/' + answeredN + '</p>';
  var secs = Math.max(0, Math.floor(((run.endedAt || Date.now()) - (run.startedAt || Date.now())) / 1000));
  var earned = (run.gain || 0) + (run.bonus || 0) + (run.questExtra || 0);
  h += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:100%;padding:22px 18px 0">' + [[75, '#FFF4D6', '#9D6700', '얻은 XP', earned], [76, '#E4F1FB', '#1E6FA8', '정답률', pct + '%'], [69, '#E7F8F0', '#0B7A51', '걸린 시간', Math.floor(secs / 60) + ':' + pad2(secs % 60)]].map(function(x){
    return '<div class="sk-rt" style="background:#fff;border-radius:18px;padding:12px 6px;text-align:center;box-shadow:0 1px 2px rgba(30,32,48,.05),0 6px 16px rgba(30,32,48,.05)"><span style="width:34px;height:34px;border-radius:11px;background:' + x[1] + ';color:' + x[2] + ';display:inline-flex;align-items:center;justify-content:center">' + IC(x[0]) + '</span><p style="font-size:12px;color:#5F6375;margin-top:6px">' + x[3] + '</p><p class="sk-cu" style="font-size:22px;font-weight:900;color:' + x[2] + '">' + x[4] + '</p></div>';
  }).join('') + '</div>';
  if(run.bonus || run.questExtra) h += '<p class="sk-sub" style="margin-top:10px;font-size:13px">' + [(run.gain ? '문항 +' + run.gain : ''), (run.bonus ? '완료 +' + run.bonus : ''), (run.questExtra ? '퀘스트 보너스 +' + run.questExtra : '')].filter(Boolean).join(' · ') + ' XP</p>';
  var spent = Math.max(0, ((run.endedAt || Date.now()) - (run.startedAt || Date.now())) / 1000);
  /* M103: 속도 배지 제거 */
  if(run.dia) h += '<div class="sk-dia-row"><span class="sk-dia-box" aria-label="다이아 ' + run.dia + '개 획득">💎 다이아 +' + run.dia + '</span><button type="button" class="sk-gotdia sk-gotdia-btn" data-sk="shop-char" aria-label="상점 열기">상점 가기 ›</button></div>';
  if(!stopped) h += '<p class="sk-sub" style="margin-top:12px">' + (rev ? (function(){ var rb = run.revBase || { correct: 0, len: run.len }; var origLen = Math.max(1, rb.len); var combined = typeof run.revCombined === 'number' ? run.revCombined : Math.min(origLen, rb.correct + run.correct); var combinedPct = typeof run.revPct === 'number' ? run.revPct : Math.round(combined / origLen * 100); return '기존 ' + rb.correct + ' + 복습 ' + run.correct + ' = ' + combined + '/' + origLen + ' (' + combinedPct + '%) · ' + (run.passed ? '90% 이상이라 통과했어요!' : '90% 이상이면 통과해요.'); })() : run.redo ? '통과한 회차를 다시 풀어 XP는 20%만 받았어요.' : run.passed ? '80점을 넘어서 통과했어요.' : '80점 이상이면 통과해서 다음 칸이 열려요.') + '</p>';
  var nx = null; try{ nx = nextInCourse(run.stageId); }catch(e){}
  var nxOpen = nx && isStageOpen(STAGE_BY_ID[nx.id] || nx);
  h += '<div style="display:flex;flex-direction:column;gap:12px;width:100%;padding:22px 18px 0">';
  if(wrongN) h += '<button type="button" data-sk="review-wrong" class="sk-btn sk-b-grn">틀린 ' + wrongN + '문항 바로 복습</button>';
  if(run.reason === 'done' && run.passed && nxOpen) h += '<button type="button" data-act="next-stage" data-id="' + nx.id + '" class="sk-btn sk-b-pri">다음 단계로 · ' + E(String(nx.title).length > 14 ? String(nx.title).slice(0, 13) + '…' : nx.title) + '</button>';
  else if(run.reason === 'done' && run.passed) h += '<button type="button" data-act="go-map-keep" class="sk-btn sk-b-pri">지도로 돌아가기</button>';
  else h += '<button type="button" data-act="retry-round" class="sk-btn ' + (wrongN ? 'sk-b-gho' : 'sk-b-pri') + '">' + (rev ? '회차 전체 다시 풀기' : run.redo ? '다시 풀기' : '다시 풀기 · 80점이면 통과') + '</button>';
  var others = [1, 2, 3].filter(function(r){ return r !== run.round && roundCount(m, r) > 0 && isRoundOpen(m, r); }), canNext = others.length > 0;
  h += '<div style="display:flex;gap:10px">' + (run.reason === 'done' && run.passed ? '<button type="button" data-act="retry-round" class="sk-btn sk-b-gho" style="flex:1;font-size:15px">' + IC(19) + '다시 풀기</button>' : '<button type="button" data-act="go-map-keep" class="sk-btn sk-b-gho" style="flex:1;font-size:15px">지도로</button>') +
    (canNext ? others.map(function(nr){ return '<button type="button" data-act="start-round" data-id="' + m.id + '" data-round="' + nr + '" class="sk-btn sk-b-gho" style="flex:1;font-size:15px">' + nr + '회차' + (others.length > 1 ? '' : ' 풀기') + '</button>'; }).join('') : (run.reason === 'done' && run.passed ? '<button type="button" data-act="go-map-keep" class="sk-btn sk-b-gho" style="flex:1;font-size:15px">지도로</button>' : '')) + '</div>';
  if(h.indexOf('data-act="go-map-keep"') < 0) h += '<button type="button" data-act="go-map-keep" class="sk-btn sk-b-gho" style="font-size:15px">지도로 돌아가기</button>'; /* 14회차 [1]: 버튼 줄 안이 아닌 바깥 세로 묶음 안에 */ /* Nam 12-25: 결과에서 늘 지도로 갈 수 있게 */
  h += '</div></div>';
  return h;
}

/* ---------- 미니게임 고르기 (시안 17) — 게임은 앱의 예전 미니게임(mg2.js)을 그대로 연다 ---------- */
var GT = { pos: '품사', morph: '형태소', syn: '문장 성분', phon: '음운', word: '단어', sent: '문장 구조', expr: '문장 표현', mk: '중세 국어', norm: '맞춤법' };
function gctx(){
  if(!SK.gctx){ var tp = state.topic; SK.gctx = { level: state.level || 1, topic: GT[tp] ? tp : 'pos' }; }
  return SK.gctx;
}
function gUsed(k){ try{ return mgDailyUsed(k); }catch(e){ return 0; } }
var MGT = [['mole', '#FFE9E3', 35, '두더지 잡기', '#B33B2E', '미션 카드만 콩!'], ['mem', '#FFF1DB', 36, '짝 맞추기', '#9A5A00', '낱말과 답 짝 찾기'], ['relay', '#E2F6EA', 37, '숲속 달리기', '#17784A', '먼저 결승선에 가면 승리'], ['pet', '#E6F0FF', 38, '행운 쿠키', '#1F5FAF', '쓰다듬고 행운 뽑기'], ['claw', '#F1E9FF', 39, '인형 뽑기', '#6236B8', '미션 인형을 집어라']];
function mgIc(g, px, ic){ try{ if(window.MG2 && MG2.icon) return MG2.icon(g, px); }catch(e){} return IC(ic); }
function mgTier(g, lv, tp){ if(window.MG2 && MG2.tier){ try{ return MG2.tier(g, lv, tp); }catch(e){} } var v = 0; try{ v = parseInt(localStorage.getItem('kgrel_v1.v1.mg2.tier.' + g + '.' + lv + '.' + (tp === 'special' || !tp ? 'pos' : tp)) || '0', 10); }catch(e){ return 0; } return isNaN(v) ? 0 : Math.max(0, Math.min(5, v)); }
function mgStars(n, size){ var h = ''; for(var i = 0; i < 5; i++) h += '<svg width="' + (size || 12) + '" height="' + (size || 12) + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="' + (i < n ? '#FFC531' : '#DCDDE6') + '"/></svg>'; return '<span style="display:inline-flex;gap:1px;vertical-align:middle">' + h + '</span>'; }
/* 게임 고르기(시안 17) — 게임은 앱의 미니게임(난이도 1~5 클리어, 해설, 하루 XP 3번)을 그대로 연다 */
function gamesView(){
  var c = gctx(), L = levelInfo(c.level);
  var used = MGT.reduce(function(a, x){ return a + gUsed(x[0]); }, 0);
  var h = '<div class="sk-ph sk-scr"><div style="padding:18px 20px 0;display:flex;align-items:center;justify-content:space-between"><h1 style="font-size:24px;font-weight:900">미니게임</h1><span class="sk-card" style="display:flex;align-items:center;gap:6px;height:38px;padding:0 12px;border-radius:12px;font-weight:900;font-size:14px;color:#1E2030">' + IC(33) + '오늘 XP ' + used + '/15번</span></div>';
  h += '<div role="group" aria-label="게임 수준" style="display:flex;gap:6px;padding:12px 18px 0">' + MF.levels.map(function(Lx){ var on = Lx.id === c.level; return '<button type="button" data-sk="g-lv" data-v="' + Lx.id + '" aria-pressed="' + on + '" style="flex:1;height:38px;border-radius:12px;border:2px solid ' + (on ? '#6B5BEF' : '#E8E9F0') + ';background:' + (on ? '#F4F2FF' : '#fff') + ';color:' + (on ? '#3B2DB8' : '#5F6375') + ';font:inherit;font-size:13.5px;font-weight:700">' + E(Lx.name) + '</button>'; }).join('') + '</div>';
  h += '<div role="group" aria-label="게임 주제" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px 18px 0">' + Object.keys(GT).map(function(k){ var on = k === c.topic; return '<button type="button" data-sk="g-tp" data-v="' + k + '" aria-pressed="' + on + '" style="flex:1;height:38px;border-radius:12px;border:2px solid ' + (on ? '#6B5BEF' : '#E8E9F0') + ';background:' + (on ? '#F4F2FF' : '#fff') + ';color:' + (on ? '#3B2DB8' : '#5F6375') + ';font:inherit;font-size:13.5px;font-weight:700">' + GT[k] + '</button>'; }).join('') + '</div>';
  h += '<p class="sk-sub" style="padding:10px 20px 0;line-height:1.5">길에서 미니게임 앞의 버튼 3개를 깨면 그 게임이 열려요. 난이도 1을 깨면 다음 난이도가 열려요(별 5개까지). 게임마다 하루 3번까지 XP를 받아요.</p>';
  h += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:14px 18px 0">' + MGT.map(function(x, i){
    var t = mgTier(x[0], c.level, c.topic), wide = i === 4;
    if(!mgSpotOpen(x[0], c.level, c.topic)) return '<a data-sk="mg-lock" role="button" tabindex="0" aria-label="' + x[3] + ' 잠김 · 길에서 앞의 버튼 3개를 깨면 열려요" style="' + (wide ? 'grid-column:1 / -1;flex-direction:row;align-items:center;min-height:104px;' : 'flex-direction:column;justify-content:space-between;min-height:168px;') + 'border-radius:24px;background:#EEEFF4;border:2px dashed #C9CCD8;padding:14px;text-decoration:none;color:#5B5F73;display:flex;gap:8px;cursor:pointer"><span style="display:flex;filter:grayscale(1);opacity:.62">' + mgIc(x[0], wide ? 72 : 64, x[2]) + '</span><span><b style="font-size:16px;display:block;color:#5F6375">' + x[3] + '</b><span style="font-size:12.5px;font-weight:700">' + IC(52).replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"') + ' 길에서 버튼 3개를 깨면 열려요</span></span></a>';
    return '<a data-sk="mg" data-g="' + x[0] + '" role="button" tabindex="0" aria-label="' + x[3] + ' · 난이도 ' + t + '/5 클리어" style="' + (wide ? 'grid-column:1 / -1;flex-direction:row;align-items:center;min-height:104px;' : 'flex-direction:column;justify-content:space-between;min-height:168px;') + 'border-radius:24px;background:' + x[1] + ';padding:16px;text-decoration:none;color:#1E2030;display:flex;gap:8px;cursor:pointer"><span style="display:flex">' + mgIc(x[0], wide ? 72 : 64, x[2]) + '</span><span><b style="font-size:16px;display:block">' + x[3] + '</b><span style="font-size:12.5px;color:' + x[4] + ';font-weight:700">' + x[5] + '</span><span style="display:flex;align-items:center;gap:6px;margin-top:4px">' + mgStars(t) + '<span style="font-size:11.5px;color:#686C7E">XP ' + gUsed(x[0]) + '/3</span></span></span></a>';
  }).join('') + '</div>';
  h += tabs(2) + '</div>';
  return h;
}
function openMG(g, ctx){
  if(!window.MG2){ sktoast('미니게임을 불러오지 못했어요'); return; }
  try{ MG2.open(g || '', ctx || gctx(), false); }catch(e){ sktoast('미니게임을 열지 못했어요'); }
}

/* ---------- 학습 기록 (시안 23) — 실제 기록 ---------- */
function pageHead(title, extra){ return '<div style="display:flex;align-items:center;gap:6px;padding:14px 12px 0"><a data-sk="page-close" role="button" tabindex="0" class="sk-ib" aria-label="닫기" style="cursor:pointer">' + IC(63) + '</a><h1 style="flex:1;font-size:20px;font-weight:900">' + title + '</h1>' + (extra || '') + '</div>'; }
function recordView(){
  var Lg = null; try{ Lg = window.KGLook ? KGLook.log() : null; }catch(e){}
  var stages = (window.MF && MF.stages) || [], doneN = 0;
  stages.forEach(function(s){ try{ if(tierOf(s.id) >= 1) doneN++; }catch(e){} });
  var days = 0; try{ days = streakDays(); }catch(e){}
  var bestS = 0; try{ bestS = num(K.bestStreak); }catch(e){}
  var h = '<div class="sk-ph sk-scr"><div style="padding:18px 20px 0;display:flex;align-items:center;justify-content:space-between"><span style="display:flex;align-items:center;gap:10px">' + (window.V2Avatar && V2Avatar.hasSaved() ? '<span class="sk-recme">' + V2Avatar.thumbHTML(42, 'joy') + '</span>' : '') + '<h1 style="font-size:24px;font-weight:900">학습 기록</h1></span><a data-x="rank" role="button" tabindex="0" class="sk-tag" style="text-decoration:none;cursor:pointer">' + IC(9) + '순위표</a></div>';
  if(window.KGLeague && KGLeague.segBarHTML) h += KGLeague.segBarHTML();
  if(window.KGLeague && KGLeague.isOpen && KGLeague.isOpen()){ h += KGLeague.renderHTML() + tabs(3) + '</div>'; return h; }
  var tsec = 0, tq = 0, wk = [], mx = 1;
  if(Lg){
    var DAYN = ['일', '월', '화', '수', '목', '금', '토'], now = Date.now();
    for(var i = 6; i >= 0; i--){ var dt = new Date(now); var cd = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - i); var d = Lg.days[KGLook.dkey(cd.getTime())] || { g: 0, s: 0, t: 0 }; var dc = (KGLook.dayCount ? KGLook.dayCount(d) : ((d.g || 0) + (d.s || 0))); var dg = (d && typeof d === 'object' ? (d.g || 0) : dc), ds = (d && typeof d === 'object' ? (d.s || 0) : 0); if(dg === 0 && ds === 0 && dc > 0) dg = dc; wk.push({ n: i === 0 ? '오늘' : DAYN[cd.getDay()], g: dg, s: ds }); tsec += (d && d.t) || 0; tq += dc; mx = Math.max(mx, dc); }
  }
  var hh = Math.floor(tsec / 3600), mm = Math.round((tsec % 3600) / 60);
  if(Lg) h += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:14px 18px 0">' +
    '<div class="sk-card" style="padding:14px;display:flex;align-items:center;gap:10px"><span style="width:38px;height:38px;border-radius:12px;background:#E4F1FB;color:#1E6FA8;display:flex;align-items:center;justify-content:center;flex:none">' + IC(69) + '</span><span><span class="sk-sub" style="font-size:12px">이번 주 학습</span><b style="display:block;font-size:18px">' + (hh ? hh + '시간 ' : '') + mm + '분</b></span></div>' +
    '<div class="sk-card" style="padding:14px;display:flex;align-items:center;gap:10px"><span style="width:38px;height:38px;border-radius:12px;background:#EEEBFF;color:#4B3BC9;display:flex;align-items:center;justify-content:center;flex:none">' + IC(70) + '</span><span><span class="sk-sub" style="font-size:12px">이번 주 푼 문제</span><b style="display:block;font-size:18px">' + tq + '개</b></span></div></div>';
  if(Lg){
    h += '<div class="sk-card" style="margin:12px 18px 0;padding:16px 16px 12px"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:15px">요일별 푼 문제</b><span style="display:flex;gap:10px;font-size:12px;color:#5F6375"><span style="display:flex;align-items:center;gap:4px"><i style="width:8px;height:8px;border-radius:50%;background:#6B5BEF;display:block"></i>일반형</span><span style="display:flex;align-items:center;gap:4px"><i style="width:8px;height:8px;border-radius:50%;background:#FFC531;display:block"></i>스페셜</span></span></div><div style="display:flex;margin-top:12px">' + wk.map(function(d){
      return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px"><div style="height:110px;display:flex;flex-direction:column;justify-content:flex-end;width:16px;gap:3px">' + (d.s ? '<i style="display:block;height:' + Math.max(6, Math.round(d.s * 104 / mx)) + 'px;border-radius:99px;background:#FFC531"></i>' : '') + (d.g ? '<i style="display:block;height:' + Math.max(6, Math.round(d.g * 104 / mx)) + 'px;border-radius:99px;background:#6B5BEF"></i>' : '') + (!d.g && !d.s ? '<i style="display:block;height:4px;border-radius:99px;background:#ECEDF3"></i>' : '') + '</div><span style="font-size:12px;' + (d.n === '오늘' ? 'font-weight:900;color:#1E2030' : 'color:#686C7E') + '">' + d.n + '</span></div>';
    }).join('') + '</div></div>';
    var rows = '';
    COURSES.forEach(function(c){ var a = Lg.topics[c.id]; if(!a || !a[1]) return; var pc = Math.round(a[0] * 100 / a[1]); rows += '<div style="display:flex;align-items:center;gap:10px"><span style="width:70px;font-size:13.5px;font-weight:700">' + E(cName(c.id)) + '</span><span style="flex:1;height:10px;border-radius:99px;background:#ECEDF3;overflow:hidden"><i style="display:block;height:100%;width:' + pc + '%;border-radius:99px;background:' + c.c + '"></i></span><span style="width:38px;text-align:right;font-size:13.5px;font-weight:900">' + pc + '%</span></div>'; });
    h += '<div class="sk-card" style="margin:12px 18px 0;padding:16px"><b style="font-size:15px">과목별 정답률</b>' + (rows ? '<div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">' + rows + '</div>' : '<p class="sk-sub" style="margin-top:8px">문제를 풀면 과목마다 정답률이 쌓여요.</p>') + '</div>';
    var heatBody = (KGLook.heatHTML ? KGLook.heatHTML(Lg, days) : '');
    h += '<div class="sk-card" style="margin:12px 18px 0;padding:16px"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:15px">공부한 날</b><span class="sk-sub" style="font-size:12px">최근 18주 · ' + days + '일 연속</span></div>' + heatBody + '<p class="sk-sub" style="font-size:12px;margin-top:8px">날짜별 기록은 ' + E(String(Lg.since).replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$2월 $3일')) + '부터 모으고 있어요.</p></div>';
  }
  h += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:12px 18px 0">' + [['모은 XP', totalXP().toLocaleString('ko-KR'), '#9D6700'], ['끝낸 단계', doneN, '#4B3BC9'], ['최고 연속 정답', bestS + '문제', '#C9661A']].map(function(x){
    return '<div class="sk-card" style="padding:12px 8px;text-align:center"><p class="sk-sub" style="font-size:12px">' + x[0] + '</p><p style="font-size:20px;font-weight:900;color:' + x[2] + ';margin-top:2px">' + x[1] + '</p></div>';
  }).join('') + '</div>';
  var crow = '';
  COURSES.forEach(function(c){
    var list = []; MF.levels.forEach(function(L){ stagesOf(L.id, c.id).forEach(function(s){ if(s.status === 'ready') list.push(s); }); });
    if(!list.length) return;
    var dn = list.filter(function(s){ return isDone(s.id); }).length;
    crow += '<div style="display:flex;align-items:center;gap:10px"><span style="width:70px;font-size:13.5px;font-weight:700">' + E(cName(c.id)) + '</span><span style="flex:1;height:10px;border-radius:99px;background:#ECEDF3;overflow:hidden"><i style="display:block;height:100%;width:' + Math.round(dn * 100 / list.length) + '%;border-radius:99px;background:' + c.c + '"></i></span><span style="width:52px;text-align:right;font-size:13px;font-weight:700">' + dn + '/' + list.length + '</span></div>';
  });
  h += '<div class="sk-card" style="margin:12px 18px 0;padding:16px"><b style="font-size:15px">과목별로 끝낸 단계</b><div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">' + crow + '</div></div>';
  h += tabs(3) + '</div>';
  return h;
}

/* ---------- 설정 (시안 26) — 실제 설정 ---------- */
function tog(key, on, label, attr){ return '<button type="button" class="sk-tog" role="switch" aria-label="' + label + '" aria-checked="' + (on ? 'true' : 'false') + '" ' + (attr || 'data-rdset="' + key + '"') + '><i></i></button>'; }
function srow(t, sub, right){ return '<div style="display:flex;align-items:center;gap:12px;min-height:50px;padding:4px 16px"><span style="flex:1;min-width:0"><span style="font-size:15px;font-weight:500;display:block">' + t + '</span>' + (sub ? '<span class="sk-sub" style="font-size:12px">' + sub + '</span>' : '') + '</span>' + right + '</div>'; }
function sgroup(title, rows){ return '<p class="sk-lbl" style="padding:14px 22px 5px">' + title + '</p><div class="sk-card" style="margin:0 18px;border-radius:20px;padding:4px 0">' + rows.filter(function(r){ return !!r; }).join('<div style="height:1px;background:#F0F1F5;margin:0 16px"></div>') + '</div>'; }
function settingsView(){
  var fs = rdGet('fs', 'm'), sound = true; try{ sound = soundOn(); }catch(e){}
  var seg = '<div role="group" aria-label="글자 크기" style="display:flex;gap:2px;padding:3px;border-radius:12px;background:#ECEDF3">' + [['s', '작게', 13], ['m', '보통', 15], ['l', '크게', 17]].map(function(o){
    var on = fs === o[0];
    return '<button type="button" data-sk="fs" data-v="' + o[0] + '" aria-pressed="' + on + '" style="height:34px;padding:0 10px;border:0;border-radius:10px;font:inherit;font-weight:700;font-size:' + o[2] + 'px;background:' + (on ? '#fff' : 'transparent') + ';color:' + (on ? '#4B3BC9' : '#686C7E') + '">' + o[1] + '</button>';
  }).join('') + '</div>';
  /* Nam 12-25 12:08: 진동 길이 0.01~1초 10단계 (rd.vibMs, 기본 300ms) */
  var vms = (window.KGVib && KGVib.ms) ? String(KGVib.ms()) : rdGet('vibMs', '300');
  /* Nam 12-25 12:56: 숫자 없이 한 줄 막대(음량 막대처럼 왼쪽부터 차오름) */
  var VS = [10, 20, 50, 100, 200, 300, 400, 600, 800, 1000], vsel = Math.max(0, VS.indexOf(+vms));
  var vseg = '<div role="group" aria-label="진동 길이" style="display:flex;align-items:flex-end;gap:0;height:40px;padding:0">' + VS.map(function(v, i){
    var on = i === vsel, fill = i <= vsel;
    return '<button type="button" data-skvib="' + v + '" data-vi="' + i + '" aria-pressed="' + on + '" aria-label="진동 길이 ' + (v / 1000) + '초" style="width:22px;height:40px;padding:0 3px;border:0;background:transparent;display:flex;align-items:flex-end;justify-content:center"><i style="display:block;width:16px;height:' + (12 + i * 2.4).toFixed(1) + 'px;border-radius:4px;background:' + (fill ? '#6B5BEF' : '#D9DBE6') + '"></i></button>';
  }).join('') + '</div>';
  /* Nam 12-25: 휴대폰 소리 조절처럼 — 5→4→3→2→1→진동만→무음. 효과음·진동 스위치와 같은 값을 씀 */
  var slv = rdGet('sfxLv', '3'), vibOnNow = rdGet('vib', '1') === '1';
  var sstep = sound ? (+slv + 1) : (vibOnNow ? 1 : 0);
  var slab = sstep >= 2 ? (sstep - 1) + '단계' : sstep === 1 ? '진동만' : '무음';
  var sbtn = function(dir, lab, dis){ return '<button type="button" data-sksfx="' + dir + '" aria-label="' + lab + '"' + (dis ? ' disabled aria-disabled="true"' : '') + ' style="width:38px;height:34px;border:0;border-radius:10px;font:inherit;font-weight:900;font-size:20px;line-height:1;background:' + (dis ? 'transparent' : '#fff') + ';color:' + (dis ? '#B8BACB' : '#4B3BC9') + '">' + (dir === 'down' ? '−' : '+') + '</button>'; };
  var sseg = '<div role="group" aria-label="효과음 크기" style="display:flex;align-items:center;gap:2px;padding:3px;border-radius:12px;background:#ECEDF3">' + sbtn('down', '소리 줄이기', sstep === 0) + '<span aria-live="polite" style="min-width:62px;text-align:center;font-weight:800;font-size:14px;color:' + (sstep >= 2 ? '#1E2030' : '#686C7E') + '">' + slab + '</span>' + sbtn('up', '소리 키우기', sstep === 6) + '</div>';
  var link = function(label, attr, color){ return '<button type="button" ' + attr + ' style="border:0;background:none;font:inherit;font-size:14px;font-weight:700;color:' + (color || '#4B3BC9') + ';display:flex;align-items:center;gap:2px;padding:6px 0">' + label + IC(45) + '</button>'; };
  /* 설정 탭에서 열면 뒤로 단추 없이 제목만. 문제 풀다가 톱니바퀴로 열면 닫기 단추로 문제로 돌아감 */
  var h = '<div class="sk-ph sk-scr">' + (SK.fromTab && SK.back !== 'quiz' ? '<div style="padding:18px 20px 0"><h1 style="font-size:24px;font-weight:900">설정</h1></div>' : pageHead('설정'));
  /* 다른 작업(계정·순위표·게시판 등)이 칸을 끼워 넣는 자리: window.KGSettingsSections = [{ id, title, order, html: function(){ return '...'; } }] — order가 작을수록 위. 0보다 작으면 '소리와 진동' 위, 크면 '기타' 위에 들어감 */
  var xs = []; try{ xs = (window.KGSettingsSections || []).slice().sort(function(a, b){ return (a.order || 0) - (b.order || 0); }); }catch(e){}
  var xsec = function(pre){ return xs.filter(function(x){ return pre ? (x.order || 0) < 0 : (x.order || 0) >= 0; }).map(function(x){ var body = ''; try{ body = x.html ? x.html() : ''; }catch(e){} return body ? '<p class="sk-lbl" style="padding:14px 22px 5px">' + E(x.title || '') + '</p><div class="sk-card" data-sksec="' + E(x.id || '') + '" style="margin:0 18px;border-radius:20px;padding:4px 0">' + body + '</div>' : ''; }).join(''); };
  h += xsec(true);
  h += sgroup('소리와 진동', [srow('효과음', '정답·오답, 연속 정답, 판 끝, 새 단계가 열릴 때 소리가 나요', tog('sound', sound, '효과음')), srow('소리 크기', '1단계 아래로 줄이면 진동만, 한 번 더 줄이면 소리와 진동이 모두 꺼져요', sseg), srow('진동', '맞히거나 틀릴 때, 카드를 놓거나 버튼을 누를 때 짧게 울려요 (안드로이드)', tog('vib', rdGet('vib', '1') === '1', '진동')), srow('진동 길이', '짧게↔길게, 고르면 한 번 울려요', vseg)]);
  h += sgroup('화면', [srow('글자 크기', '', seg), srow('움직임 줄이기', '날아가기·튀어 오르기 효과를 꺼요', tog('calm', rdGet('calm', '0') === '1', '움직임 줄이기')), (window.KGShop ? srow('테마', '상점에서 고르고 살 수 있어요', link('열기', 'data-sk="shop-theme"')) : '')]);
  h += xsec(false);
    var _lvResetBtns = [1, 2, 3, 4].map(function(lv){
    var nm = ''; try{ nm = levelInfo(lv).name; }catch(e){ nm = lv + '급'; }
    return '<button type="button" data-sk="reset-lv" data-lv="' + lv + '" style="flex:1 1 auto;min-width:64px;height:36px;padding:0 10px;border:1.5px solid #E5E7F0;border-radius:10px;background:#fff;color:#4B3BC9;font:inherit;font-size:13px;font-weight:700;cursor:pointer">' + E(nm) + '</button>';
  }).join('');
  var _rstAllBtn = '<button type="button" data-sk="reset-all" style="height:34px;padding:0 12px;border:0;border-radius:10px;background:#FEE2E2;color:#B91C1C;font:inherit;font-size:13px;font-weight:800;cursor:pointer">전체 초기화</button>';
  h += sgroup('학습 기록 초기화', [
    srow('급수별 개별 초기화', '원하는 급수의 완료·최고 점수만 지워요', '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;max-width:190px">' + _lvResetBtns + '</div>'),
    srow('전체 기록 초기화', '이 앱의 모든 학습 기록·XP·다이아·꾸미기·설정을 지워요', _rstAllBtn)
  ]);
  h += sgroup('기타', [(window.KGOnline ? '' : srow('순위표', '', link('열기', 'data-x="rank"'))), srow('의견 보내기', '', link('열기', 'data-x="fb"'))]);
  h += '<p class="sk-sub" style="text-align:center;padding:18px 20px 0;font-size:12px">로그인하면 기록이 계정에도 저장돼요</p>';
  h += (SK.back === 'quiz' ? '' : tabs(5)) + '</div>';
  return h;
}

/* ---------- 화면 고르기 ---------- */
function view(){
  if(SK.page === 'games') return gamesView();
  if(SK.page === 'record') return recordView();
  if(SK.page === 'settings') return settingsView();
  var v = state.view, h;
  if(v === 'quest') h = questView();
  else if(v === 'map') h = mapView();
  else if(v === 'quiz' && run) h = quizView();
  else if(v === 'result' && run) h = resultView();
  else if(v === 'quiz' || v === 'result'){ state.view = 'map'; h = mapView(); }
  else h = homeView();
  if(v !== 'quiz'){
    if(state.sheet && state.sheet.type === 'stage') h += stageSheet(state.sheet.stage);
    else if(SK.sheet === 'topic') h += topicSheet();
  }
  return h;
}
function pageKey(){ return SK.page ? 'p:' + SK.page : state.view === 'quiz' ? 'q:' + itemKey() : 'v:' + state.view + (state.view === 'map' ? ':' + state.level + ':' + course() : ''); }
function useSkin(){
  if(!ON()) return false;
  if(SK.page) return true;
  try{ if(state.view === 'quiz' && run){ var m = STAGE_BY_ID[run.stageId]; if(m && m.sp === 'radio') return false; if(typeof isVocabPilot === 'function' && isVocabPilot()) return false; } }catch(e){}
  return true;
}
function clearDlg(){ if(SK.timer){ clearTimeout(SK.timer); SK.timer = null; } if(SK.dqT){ clearTimeout(SK.dqT); SK.dqT = null; } /* 제미나이 31회차 [중간]: 대화형 1.1초 타이머 정리 */ }
function skOff(){
  clearDlg();
  if(root.hasAttribute('data-sk')){ root.removeAttribute('data-sk'); box.innerHTML = ''; SK.last = ''; }
}
function skDraw(){ if(useSkin()) realDraw(); else { try{ window.render(); }catch(e){} } }
/* Nam 12-27: 홈 과목 카드 → 학습 길 전환 — 누른 카드의 좌표(getBoundingClientRect)에서 새 화면이 펼쳐져 나오게 clip-path로 키운다.
   transform/clip-path만 0.32초 동안 움직여 60fps에 가볍고, 움직임 줄이기(data-calm·prefers-reduced-motion)면 그냥 화면을 보여 준다. 뒤로 가기·다른 화면 전환 때는 realDraw가 타이머를 정리하고 새 DOM으로 바뀐다. */
var xT = null;
function xExpand(r){
  if(!r || calm()) return;
  try{ if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
  var ph = box.querySelector('.sk-ph'); if(!ph || !ph.style || !ph.getBoundingClientRect) return;
  var b = ph.getBoundingClientRect(); if(b.width <= 0 || b.height <= 0) return;
  var top = Math.max(0, Math.round(r.t - b.top)), left = Math.max(0, Math.round(r.l - b.left));
  var right = Math.max(0, Math.round(b.right - r.r)), bottom = Math.max(0, Math.round(b.bottom - r.b));
  if(top + bottom >= b.height - 8 || left + right >= b.width - 8) return;
  try{
    box.setAttribute('data-noanim', '');
    ph.style.transition = 'none';
    ph.style.clipPath = 'inset(' + top + 'px ' + right + 'px ' + bottom + 'px ' + left + 'px round 22px)';
    ph.style.webkitClipPath = ph.style.clipPath;
    void ph.offsetWidth;
    ph.style.transition = 'clip-path .32s cubic-bezier(.2,.8,.2,1), -webkit-clip-path .32s cubic-bezier(.2,.8,.2,1)';
    ph.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
    ph.style.webkitClipPath = ph.style.clipPath;
    if(xT) clearTimeout(xT);
    xT = setTimeout(function(){ xT = null; try{ ph.style.clipPath = ''; ph.style.webkitClipPath = ''; ph.style.transition = ''; }catch(e){} }, 360);
  }catch(e){}
}
function realDraw(){
  if(xT){ clearTimeout(xT); xT = null; }
  mount();
  if(!SK._lvApplied){
    SK._lvApplied = true;
    try{
      if(typeof window.__applyLastViewOnce === 'function') window.__applyLastViewOnce();
      if(window.__kgRestoreSkPage && !SK.page){
        SK.page = window.__kgRestoreSkPage;
        window.__kgRestoreSkPage = null;
      }
    }catch(e){}
  }
  var prev = SK.last, k = pageKey(), y = window.scrollY || 0;
  try{ if(lastView === 'map' && state.view !== 'map') mapScrollY = y; lastView = state.view; }catch(e){}
  if(!root.hasAttribute('data-sk')){
    root.setAttribute('data-sk', '');
    var sc = document.getElementById('screen'); if(sc) sc.innerHTML = '';
    var sr = document.getElementById('sheetroot'); if(sr) sr.innerHTML = '';
  }
  var ik = itemKey();
  if((state.view !== 'quiz' || SK.page) && SK.dqT){ clearTimeout(SK.dqT); SK.dqT = null; } /* 제미나이 31회차 [중간]: 퀴즈 종료·화면 이탈 시 대화형 타이머 정리 */
  if(ik !== SK.key){ SK.key = ik; SK.sel = null; SK.flash = null; SK.dqGone = ''; clearDlg(); if(SK.stkT){ clearTimeout(SK.stkT); SK.stkT = null; } if(SK.sheet === 'hint') SK.sheet = null; }
  var ae = document.activeElement, had = !!box.querySelector('.sk-sheet');
  if(!had && ae && box.contains(ae)) SK.opener = focusSel(ae);
  var foc = ae && ae.hasAttribute && ae.hasAttribute('data-write-input');
  var caret = foc ? document.activeElement.selectionStart : null;
  /* Nam 12-27: 같은 화면을 다시 그릴 때는 등장 애니메이션(v4screen·v4rise)을 다시 틀지 않는다 — 부팅 중 여러 번 다시 그려도 깜빡이지 않게 */
  try{ if(k === prev) box.setAttribute('data-noanim', ''); else box.removeAttribute('data-noanim'); }catch(e){}
  box.innerHTML = view();
  SK.last = k;
  try{ if(typeof window.__saveLastView === 'function') window.__saveLastView(SK.page); }catch(e){}
  if(SK.xrect){ var xr0 = SK.xrect; SK.xrect = null; try{ xExpand(xr0); }catch(e){} }
  if(k !== prev){
    if(state.view === 'map' && !SK.page) scrollToNow(prev);
    else {
      var _resetTop = function(){
        try{ window.scrollTo(0, 0); }catch(e){}
        try{ document.documentElement.scrollTop = 0; document.body.scrollTop = 0; }catch(e){}
        try{
          var _qs = document.getElementById('quizScreen'); if(_qs) _qs.scrollTop = 0;
          var _sc = box && box.querySelector ? box.querySelector('.sk-scr') : null; if(_sc) _sc.scrollTop = 0;
        }catch(e){}
      };
      _resetTop();
      try{ requestAnimationFrame(_resetTop); }catch(e){}
      setTimeout(_resetTop, 0);
    }
  } else { try{ window.scrollTo(0, y); }catch(e){} }
  try{ keepScroll = false; }catch(e){}
  afterDraw(foc, caret);
  var sh = box.querySelector('.sk-sheet');
  if(sh){
    try{
      var _mps = box.querySelectorAll('.sk-map-pop');
      for(var _mi = 0; _mi < _mps.length; _mi++){
        _mps[_mi].classList.remove('is-closing');
        _mps[_mi].classList.add('is-closed');
        var _mpid = _mps[_mi].getAttribute('data-pop-id');
        if(_mpid) SK.popClosedId = +_mpid;
      }
    }catch(e){}
  }
  if(sh && !had){ try{ (sh.querySelector('button:not([disabled]),[role=button],a[tabindex="0"],[tabindex="0"]') || sh).focus({ preventScroll: true }); }catch(e){} }
  else if(!sh && had && SK.opener){ try{ var o = box.querySelector(SK.opener); if(o) o.focus({ preventScroll: true }); }catch(e){} SK.opener = null; }
  else if(!sh && k !== prev && state.view === 'quiz' && !SK.page){ var dn = box.querySelector('[data-sk="dnext"]'); if(dn && !box.querySelector('[data-write-input]')){ try{ dn.focus({ preventScroll: true }); }catch(e){} } }
}
function focusSel(el){
  var a = ['data-sk', 'data-act', 'data-id', 'data-p', 'data-v', 'data-lv'], s = '';
  a.forEach(function(n){ if(el.hasAttribute(n)) s += '[' + n + '="' + String(el.getAttribute(n)).replace(/["\\]/g, '') + '"]'; });
  return s || null;
}
function scrollToNow(prev){
  try{
    if(/^v:(quiz|result)/.test(prev || '') || /^q:/.test(prev || '')){ if(mapScrollY !== null){ window.scrollTo(0, mapScrollY); return; } }
    var mw = document.getElementById('skMap'), now = mw && mw.querySelector('.sk-card');
    if(now){ var r = now.getBoundingClientRect(); window.scrollTo(0, Math.max(0, r.top + (window.scrollY || 0) - window.innerHeight * 0.42)); }
    else window.scrollTo(0, 0);
  }catch(e){}
}
function afterDraw(foc, caret){
  var it = state.view === 'quiz' && !SK.page ? curIt() : null;
  if(it && it.type === 'write' && !last){
    var w = box.querySelector('[data-write-input]');
    if(w && !SK.sheet && !state.sheet && !box.querySelector('.sk-sheet')){ try{ w.focus({ preventScroll: true }); var p = caret === null ? w.value.length : caret; w.setSelectionRange(p, p); }catch(e){} }
  }

}

/* ---------- 누르기 ---------- */
function topicGo(c){
  try{ store.set('kgrel_v1.v1.course', c); }catch(e){}
  state.topic = c; state.view = 'map'; state.sheet = null; state.coursePanel = false; SK.sheet = null; SK.page = null;
  skDraw();
}
function skAct(a, el){
  var it = curIt();
  switch(a){
    case 'prev-q':
      if(run && run.i > 0 && !last && run.hits[run.i] === undefined){
        var _pi = run.i - 1;
        var _pit = run.items[run.ids[_pi]] || (window.ITEM_BY_ID && ITEM_BY_ID[run.ids[_pi]]);
        if(_pit && run.hits[_pi] !== undefined){
          var _wasOk = !!run.hits[_pi];
          var _pickTxt = run.picks && run.picks[_pi] !== undefined ? String(run.picks[_pi]) : '';
          var _oldOv = document.getElementById('skPrevQOv'); if(_oldOv) _oldOv.remove();
          var _ov = document.createElement('div'); _ov.id = 'skPrevQOv'; _ov.className = 'sk-sheetbg';
          _ov.innerHTML = '<section class="sk-sheet" role="dialog" aria-modal="true" aria-label="이전 문제 확인"><h2 style="font-size:18px;font-weight:900;margin-bottom:8px">이전 문제 (' + (_pi + 1) + ' / ' + run.len + ') · ' + (_wasOk ? '정답' : '오답') + '</h2><p style="font-size:15px;font-weight:700;line-height:1.5;margin-bottom:8px">' + E(plain(_pit.q || '')) + '</p>' + (_pickTxt ? '<p class="sk-sub" style="margin-bottom:6px">내 답: ' + E(_pickTxt) + '</p>' : '') + (_pit.exp ? '<div style="background:#F4F2FF;border-radius:14px;padding:12px;font-size:14px;line-height:1.6;margin-bottom:12px">' + Rt(_pit.exp) + '</div>' : '') + '<p class="sk-sub" style="font-size:12px;margin-bottom:12px">이미 푼 문제는 읽기 전용으로만 확인할 수 있어요.</p><button type="button" class="sk-btn sk-b-pri" id="skPrevQClose" style="width:100%">현재 문제로 돌아가기</button></section>';
          (document.getElementById('sk') || document.body).appendChild(_ov);
          _ov.addEventListener('click', function(ev){ if(ev.target === _ov || ev.target.id === 'skPrevQClose') _ov.remove(); });
        }
      }
      return;
    case 'chest-lock':
      if(typeof toast === 'function') toast('먼저 위 보물상자를 열어주세요');
      return;
    case 'claim-chest':
      try{
        var _ck = el.getAttribute('data-chest');
        var _sid = el.getAttribute('data-stage-id') || '';
        if(el.getAttribute('data-locked') === '1' || (_sid && typeof isDone === 'function' && !isDone(_sid))){
          if(typeof toast === 'function') toast('앞 단계를 완료하면 열려요!');
          return;
        }
        var _cl = {}; try{ _cl = JSON.parse(localStorage.getItem('kgrel_v1.claimedChests') || '{}') || {}; }catch(e){}
        if(_ck && !_cl[_ck]){
          _cl[_ck] = Date.now();
          localStorage.setItem('kgrel_v1.claimedChests', JSON.stringify(_cl));
          if(typeof addXP === 'function') addXP(15);
          if(window.KGShop && typeof KGShop.grant === 'function') KGShop.grant(5);
          if(typeof toast === 'function') toast('보물 상자! +15 XP · +5 다이아');
          skDraw();
        }
      }catch(e){}
      return;
    case 'tab':
      var to = el.getAttribute('data-to');
      SK.sheet = null; SK.backPage = null; SK.back = null;
      SK.fromTab = false;
      if(to === 'me'){ SK.page = null; act('avatar-open'); return; }
      if(to === 'settings'){ SK.page = 'settings'; SK.fromTab = true; skDraw(); return; }
      if(to === 'games'){ SK.page = 'games'; SK.gctx = null; skDraw(); return; }
      if(to === 'league'){ SK.page = 'record'; try{ if(window.KGLeague && KGLeague.setOpen) KGLeague.setOpen(true); }catch(e){} skDraw(); return; }
      if(to === 'record'){ SK.page = 'record'; try{ if(window.KGLeague && KGLeague.setOpen) KGLeague.setOpen(false); }catch(e){} skDraw(); return; }
      SK.page = null; state.sheet = null;
      if(to === 'map'){ state.view = 'map'; state.resultCtx = null; }
      else state.view = 'home';
      window.render(); return;
    case 'page': SK.fromTab = false; var np = el.getAttribute('data-p'); if(SK.page && SK.page !== np) SK.backPage = SK.page; else if(!SK.page){ SK.back = state.view; SK.backPage = null; } SK.page = np; SK.sheet = null; skDraw(); return;
    case 'page-close': SK.page = SK.backPage || null; SK.backPage = null; if(!SK.page) SK.back = null; skDraw(); return;
    case 'lv':
      var lv = +el.getAttribute('data-lv');
      if(!levelUnlocked(lv)){ sktoast(levelInfo(lv - 1).name + ' 핵심 단계를 80% 이상 끝내면 열려요'); return; }
      state.level = lv; try{ soundTick(); }catch(e){} skDraw(); return;
    case 'topic':
      var c = el.getAttribute('data-c');
      if(!stagesOf(state.level, c).length && !courseSeq(c).length){ sktoast('이 과목은 아직 준비 중이에요'); return; }
      /* Nam 12-27: 홈 과목 카드에서 들어가면 그 카드 자리에서 학습 길이 펼쳐지게 카드 좌표를 기억해 둔다 */
      try{ if(SK.last === 'v:home' && !SK.page && state.view === 'home' && el.getBoundingClientRect){ var txr = el.getBoundingClientRect(); SK.xrect = { l: txr.left, t: txr.top, r: txr.right, b: txr.bottom }; } }catch(e){}
      topicGo(c); return;
    case 'lvjump':
      var jl = +el.getAttribute('data-lv'), jt = document.getElementById('skLv' + jl);
      if(jt){ var jy = Math.max(0, jt.getBoundingClientRect().top + (window.pageYOffset || 0) - 84); try{ window.scrollTo({ top: jy, behavior: (calm() || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) ? 'auto' : 'smooth' }); }catch(e2){ try{ window.scrollTo(0, jy); }catch(e3){} } }
      return;
    case 'mypos':
      var mid0 = el.getAttribute('data-id'), nd0 = document.querySelector('#sk .sk-mapwrap [data-id="' + mid0 + '"][data-sk="pop-toggle"], #sk .sk-mapwrap [data-act="open-stage"][data-id="' + mid0 + '"]');
      if(nd0){ var my0 = Math.max(0, nd0.getBoundingClientRect().top + (window.pageYOffset || 0) - (window.innerHeight || 800) * 0.42); try{ window.scrollTo({ top: my0, behavior: (calm() || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) ? 'auto' : 'smooth' }); }catch(e4){ try{ window.scrollTo(0, my0); }catch(e5){} } }
      return;
    case 'pop-toggle':
      var _pid = +el.getAttribute('data-id');
      var _pop = document.querySelector('#sk .sk-map-pop[data-pop-id="' + _pid + '"]');
      if(!_pop){ return; }
      SK._popTimers = SK._popTimers || {};
      if(SK._popTimers[_pid]){ clearTimeout(SK._popTimers[_pid]); delete SK._popTimers[_pid]; }
      try{
        if(el.offsetParent && el.offsetParent === _pop.offsetParent){
          var _ox = (el.offsetLeft + el.offsetWidth / 2) - _pop.offsetLeft;
          var _oy = (el.offsetTop + el.offsetHeight / 2) - _pop.offsetTop;
          _pop.style.transformOrigin = Math.round(_ox) + 'px ' + Math.round(_oy) + 'px';
        } else {
          var _br = el.getBoundingClientRect(), _pr = _pop.getBoundingClientRect();
          if(_br.width && _pr.width){
            _pop.style.transformOrigin = Math.round((_br.left + _br.width / 2) - _pr.left) + 'px ' + Math.round((_br.top + _br.height / 2) - _pr.top) + 'px';
          }
        }
      }catch(e){}
      var _rm = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || (typeof calm === 'function' && calm());
      var _isOpen = !_pop.classList.contains('is-closed') && !_pop.classList.contains('is-closing');
      if(_isOpen){
        el.setAttribute('aria-expanded', 'false');
        if(_rm){
          _pop.classList.add('is-closed');
          SK.popClosedId = _pid;
        } else {
          _pop.classList.add('is-closing');
          SK._popTimers[_pid] = setTimeout(function(){
            _pop.classList.remove('is-closing');
            _pop.classList.add('is-closed');
            SK.popClosedId = _pid;
            delete SK._popTimers[_pid];
          }, 260);
        }
      } else {
        SK.popClosedId = null;
        el.setAttribute('aria-expanded', 'true');
        if(_rm){
          _pop.classList.remove('is-closing', 'is-closed');
        } else {
          _pop.classList.remove('is-closed');
          _pop.classList.add('is-closing');
          void _pop.offsetWidth;
          requestAnimationFrame(function(){
            _pop.classList.remove('is-closing');
          });
        }
      }
      return;
    case 'lvl-lock':
      var lv0 = +el.getAttribute('data-lv'); sktoast(levelInfo(Math.max(1, lv0 - 1)).name + ' 핵심 단계를 80% 이상 끝내면 열려요'); return;
    case 'topic-sheet': SK.sheet = 'topic'; skDraw(); return;
    case 'shop-char': try{ KGShop.open('char'); }catch(e){} return;
    case 'shop-theme': try{ KGShop.open('theme'); }catch(e){} return;
    case 'close':
      if(state.sheet){ SK.sheet = null; closeSheet(); return; }
      SK.sheet = null; skDraw(); return;
    case 'stage':
      var id = +el.getAttribute('data-id'), m = STAGE_BY_ID[id];
      if(m){ state.view = 'map'; state.level = m.level; }
      act('open-stage', { 'data-id': id }); return;
    case 'hint': clearDlg(); SK.sheet = 'hint'; skDraw(); return;
    case 'fb-close':
      if(last && !last.correct){ last.fbCollapsed = true; skDraw(); } return;
    case 'fb-open':
      if(last && !last.correct){ last.fbCollapsed = false; skDraw(); } return;
    case 'sel':
      if(last || !it) return;
      if(it.type === 'stack'){ SK.sel = el.getAttribute('data-v'); try{ soundTick(); }catch(e){} skAct('scheck', el); return; }
      else if(it.type === 'ox') SK.sel = el.getAttribute('data-i');
      else SK.sel = +el.getAttribute('data-i');
      if(it.type === 'dialog'){ try{ soundTick(); }catch(e){} act('answer', { 'data-v': SK.sel }); return; } /* Nam 12-26 2차: 대화형은 고르면 바로 채점 */
      try{ soundTick(); }catch(e){}
      skDraw(); return;
    case 'scheck':
      if(last || !it || it.type !== 'stack' || SK.sel === null || SK.flash !== null) return;
      var d = run.draft, c5 = d.cards[d.idx], v = SK.sel, ok = c5 && c5.pos === v, at = itemKey(), idx = d.idx;
      /* Nam 12-26: 맞으면 카드를 다시 그리지 않고 곧바로 날려 보냄(다시 그리면 카드가 한 번 움찔함). 틀리면 정답을 잠깐 보여 줌 */
      if(ok && !calm()){ var cdl = document.querySelector('#sk .sk-stkcard'); if(cdl){ cdl.style.borderColor = '#18B47B'; cdl.classList.remove('sk-shake'); } if(SK.stkT){ clearTimeout(SK.stkT); SK.stkT = null; } SK.flash = null; SK.sel = null; try{ if(window.KGSkinFx) KGSkinFx.stackLeave(true); }catch(e){} act('stack-pick', { 'data-v': v }); return; }
      SK.flash = !!ok; skDraw();
      if(SK.stkT) clearTimeout(SK.stkT);
      SK.stkT = setTimeout(function(){ SK.stkT = null; if(!run || !run.draft || state.view !== 'quiz' || itemKey() !== at || last || run.draft.idx !== idx){ SK.flash = null; return; } if(SK.page || SK.sheet){ SK.flash = null; SK.sel = v; return; } SK.flash = null; SK.sel = null; try{ if(window.KGSkinFx) KGSkinFx.stackLeave(ok); }catch(e){} act('stack-pick', { 'data-v': v }); }, calm() ? 300 : (ok ? 220 : 700)); /* 2차 베타처럼 고르면 곧바로 날아가게 (틀리면 정답을 잠깐 보여 줌) */
      return;
    case 'dnext': clearDlg(); act('dialog-next'); return;
    case 'skip': if(!last && it){ try{ gradeItem(it, false, null, ''); }catch(e){} } return;
    case 'fs':
      var f = el.getAttribute('data-v'); try{ localStorage.setItem(RDK + 'fs', f); }catch(e){}
      if(f === 'm') root.removeAttribute('data-fs'); else root.setAttribute('data-fs', f);
      skDraw(); return;
    case 'g-lv': var g1 = gctx(), v1 = +el.getAttribute('data-v'); g1.level = v1 || (g1.level % 4 + 1); skDraw(); return;
    case 'g-tp': var g2 = gctx(), ks = Object.keys(GT), v2 = el.getAttribute('data-v'); g2.topic = ks.indexOf(v2) >= 0 ? v2 : ks[(ks.indexOf(g2.topic) + 1) % ks.length]; skDraw(); return;
    case 'review-wrong': try{ if(typeof startReview === 'function') startReview(); }catch(e){} return;
    case 'reset-lv':
      var _rlv = +el.getAttribute('data-lv');
      var _rnm = ''; try{ _rnm = levelInfo(_rlv).name; }catch(e){ _rnm = _rlv + '급'; }
      if(!window.confirm(_rnm + ' 학습 기록(단계 완료·최고 점수)을 모두 초기화할까요?\n다른 급수 기록과 설정은 그대로 유지돼요.')) return;
      try{
        var _cnt = 0;
        (levelStages(_rlv) || []).forEach(function(st){
          if(st){
            store.del(K.tier(st.id));
            [1,2,3].forEach(function(rr){ store.del(K.best(st.id, rr)); });
            _cnt++;
          }
        });
        SK.popClosedId = null;
        sktoast(_rnm + ' 기록(' + _cnt + '단계)을 초기화했어요');
        skDraw();
      }catch(e){ sktoast('초기화 중 오류가 발생했어요'); }
      return;
    case 'reset-all':
      if(!window.confirm('정말 이 앱의 모든 학습 기록, XP, 다이아, 꾸미기, 설정을 초기화할까요?\n이 작업은 되돌릴 수 없어요.')) return;
      try{
        var _pfx = 'kgrel_v1.';
        var _rmKeys = [];
        for(var _ki = 0; _ki < localStorage.length; _ki++){
          var _k = localStorage.key(_ki);
          if(_k && _k.indexOf(_pfx) === 0) _rmKeys.push(_k);
        }
        _rmKeys.forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} });
        SK.popClosedId = null;
        sktoast('전체 기록을 초기화했어요. 새로고침합니다');
        setTimeout(function(){ location.reload(); }, 350);
      }catch(e){ sktoast('초기화 중 오류가 발생했어요'); }
      return;
    case 'mg-lock': try{ window.KGSfx && KGSfx.play && KGSfx.play('wrong'); }catch(e){} sktoast('길에서 이 게임 앞의 버튼 3개를 깨면 열려요'); return;
    case 'mg': openMG(el.getAttribute('data-g')); return;
  }
}
/* 앞 단계(캡처)에서 시안 동작과 미니게임 열기를 먼저 받는다 */
document.addEventListener('click', function(e){
  if(!root.hasAttribute('data-sk')) return;
  var el = e.target && e.target.closest ? e.target.closest('[data-sk],[data-act="open-mg"]') : null;
  if(!el || el === root || !box.contains(el)) return;
  if(el.disabled) return;
  if(el.tagName === 'A') e.preventDefault();
  if(el.hasAttribute('data-sk')){
    e.stopPropagation();
    try{ unlockAudio(); }catch(err){}
    try{ skAct(el.getAttribute('data-sk'), el); }catch(err){ try{ console.error(err); }catch(e2){} sktoast('잠시 문제가 생겼어요: ' + err.message); }
    return;
  }
  e.stopPropagation();
  SK.sheet = null; state.sheet = null; SK.page = 'games'; SK.gctx = null; skDraw();
}, true);
/* 설정 스위치는 redesign.js가 값을 바꾸고, 여기서 화면을 다시 그린다 */
document.addEventListener('click', function(e){
  var el = e.target && e.target.closest ? e.target.closest('[data-rdset]') : null;
  if(!el || !box.contains(el)) return;
  setTimeout(function(){ try{ window.render(); }catch(err){} }, 0);
});
/* 키보드: Esc로 오답 해설 시트 접기 */
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape' && root.hasAttribute('data-sk') && state.view === 'quiz' && last && !last.correct && !last.fbCollapsed && !SK.sheet){
    last.fbCollapsed = true; skDraw();
  }
});
/* 키보드: 숫자로 보기 고르기, 엔터로 확인·다음 */
document.addEventListener('keydown', function(e){
  if(!root.hasAttribute('data-sk') || e.defaultPrevented || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
  if(e.key === 'Escape' && (SK.sheet || state.sheet)){ skAct('close', box); return; }
  if(e.key === 'Tab'){ /* 열린 시트 안에서만 Tab이 돌게 */
    var sh = box.querySelector('.sk-sheet');
    if(sh){
      var f = Array.prototype.filter.call(sh.querySelectorAll('button:not([disabled]),[role=button],a[tabindex="0"],input:not([disabled]),textarea:not([disabled]),[tabindex="0"]'), function(x){ return x.offsetParent !== null || x === document.activeElement; });
      if(!f.length){ e.preventDefault(); return; }
      {
        var i = f.indexOf(document.activeElement);
        if(e.shiftKey && (i <= 0)){ e.preventDefault(); f[f.length - 1].focus({preventScroll:true}); }
        else if(!e.shiftKey && (i === -1 || i === f.length - 1)){ e.preventDefault(); f[0].focus({preventScroll:true}); }
      }
      return;
    }
  }
  if(SK.page || state.view !== 'quiz') return;
  var tag = e.target && e.target.tagName;
  if(tag === 'INPUT' || tag === 'TEXTAREA') return;
  if(e.key === 'Enter'){
    /* 포커스가 다른 단추에 있으면 그 단추가 눌리게 둔다(고른 보기에서 엔터는 확인) */
    var ft = e.target;
    if(ft && ft !== document.body && box.contains(ft) && (ft.tagName === 'BUTTON' || ft.tagName === 'A' || ft.getAttribute('role') === 'button') && !(ft.getAttribute('data-sk') === 'sel' && ft.getAttribute('aria-pressed') === 'true') && !ft.matches('.sk-fxb *, .sk-fbs *')) return;
    var b = box.querySelector('.sk-fbs [data-act="continue"]') || box.querySelector('.sk-fxb button:not([disabled])[data-act],.sk-fxb button:not([disabled])[data-sk="scheck"]');
    if(b && !e.repeat){ e.preventDefault(); b.click(); }
    return;
  }
  if(/^[1-6]$/.test(e.key) && !last){
    var it = curIt(); if(!it) return;
    var list = box.querySelectorAll('[data-sk="sel"]'), o = list[+e.key - 1];
    if(o){ e.preventDefault(); o.click(); }
  }
  if(!last && (e.key === 'o' || e.key === 'O' || e.key === 'x' || e.key === 'X')){
    var it2 = curIt(); if(it2 && it2.type === 'ox'){ var ob = box.querySelector('[data-sk="sel"][data-i="' + e.key.toLowerCase() + '"]'); if(ob){ e.preventDefault(); ob.click(); } }
  }
});
/* 문장 쓰기: 조건을 지키면 바로 초록색으로 */
document.addEventListener('input', function(e){
  var t = e.target; if(!t || !box.contains(t) || !t.hasAttribute('data-write-input')) return;
  var it = curIt(), wrap = document.getElementById('skConds'); if(!it || !wrap) return;
  var res = null; try{ res = checkWrite(it, t.value); }catch(err){ return; }
  Array.prototype.forEach.call(wrap.querySelectorAll('[data-cond]'), function(p){ var ok = !!(res && res.flags && res.flags[+p.getAttribute('data-cond')]); p.style.color = ok ? '#0B7A51' : '#5F6375'; p.firstChild.textContent = ok ? '✓' : '○'; });
});
/* 탭 막대 등 a[role=button]을 엔터·스페이스로 누르기 */
document.addEventListener('keydown', function(e){
  if(!root.hasAttribute('data-sk') || (e.key !== 'Enter' && e.key !== ' ')) return;
  var t = e.target; if(!t || !box.contains(t) || t.tagName === 'BUTTON' || t.getAttribute('role') !== 'button') return;
  e.preventDefault(); t.click();
});

/* ---------- 앱에 끼우기 ---------- */
function wrap(orig, flags){
  var w = function(){
    if(!useSkin()){ skOff(); return orig.apply(this, arguments); }
    return realDraw();
  };
  w.__sk = true;
  if(flags){ w.__rd = true; w.__rdMotion = true; w.__lkAfter = true; }
  return w;
}
function install(flags){
  if(typeof window.render !== 'function') return;
  if(window.render.__sk && window.render.__rd) return;
  window.render = wrap(window.render, flags);
}
install(false);
if(ON()) root.setAttribute('data-sk', '');
function late(){ if(!window.render.__sk || !window.render.__rd) install(true); try{ window.render(); }catch(e){} }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', late); else setTimeout(late, 0);
window.addEventListener('load', function(){ if(!window.render.__sk || !window.render.__rd){ install(true); try{ window.render(); }catch(e){} } });
/* 오늘의 퀘스트 남은 시간·하트 표시를 1분마다 새로 그림(퀘스트 화면) */
SK.questTimer = setInterval(function(){ if(!document.hidden && root.hasAttribute('data-sk') && !SK.page && state.view === 'quest'){ try{ realDraw(); }catch(e){} } }, 60000);
window.KGSkin = { SK: SK, draw: skDraw, on: ON, pathOf: pathOf, mgSpotOpen: mgSpotOpen };
})();

/* ---------- 새 화면 움직임 (12-25): 2차 베타의 fx.js·motion.js 움직임을 새 화면(#sk)에 다시 붙인다 ---------- */
(function(){
  var root = document.documentElement;
  function on(){ return root.hasAttribute('data-sk'); }
  function calm(){ return root.hasAttribute('data-calm') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function bx(){ return document.getElementById('sk'); }
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function anim(el, frames, opt){ if(el && el.animate) try{ return el.animate(frames, opt); }catch(e){} return null; }

  /* 꽃가루 */
  function burst(host, n){
    if(!host || !document.body) return;
    var cols = ['#E5484D', '#F08A24', '#F5C518', '#58C322', '#1CA7EC', '#6B5BEF', '#9B5DE5'];
    var r = host.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'fx-burst'; d.setAttribute('aria-hidden', 'true');
    d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height * 0.4) + 'px';
    for(var k = 0; k < (n || 22); k++){
      var p = document.createElement('i'), ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 90;
      p.style.background = cols[k % 7]; if(k % 3 === 0) p.style.borderRadius = '50%';
      p.style.setProperty('--dx', Math.cos(ang) * dist + 'px'); p.style.setProperty('--dy', Math.sin(ang) * dist - 40 + 'px'); p.style.setProperty('--r', (Math.random() * 540 - 270) + 'deg');
      d.appendChild(p);
    }
    document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 1100);
  }

  /* 1. 카드 배열·빈칸: 누른 카드가 날아가서 놓이기 */
  var pf = null;
  document.addEventListener('click', function(e){
    if(!on() || calm()) return;
    var b = e.target.closest && e.target.closest('#sk [data-act="ocard"],#sk [data-act="oplace"],#sk [data-act="chip"],#sk [data-act="slot"]');
    if(!b) return;
    var act = b.getAttribute('data-act'), d = window.run && run.draft, ci = null;
    try{
      if(act === 'ocard' || act === 'chip') ci = +b.getAttribute('data-i');
      else if(act === 'oplace') ci = d.placed[+b.getAttribute('data-p')];
      else if(act === 'slot') ci = d.slots[+b.getAttribute('data-i')];
    }catch(x){}
    pf = { text: b.textContent.trim(), rect: b.getBoundingClientRect(), act: act, ci: ci, at: Date.now() };
  }, true);
  function doFly(){
    if(!pf || Date.now() - pf.at > 800) return;
    var f = pf; pf = null;
    var sel = f.act === 'ocard' ? '#sk .sk-tray [data-act="oplace"]' : f.act === 'chip' ? '#sk [data-act="slot"]' : f.act === 'oplace' ? '#sk [data-act="ocard"]' : '#sk [data-act="chip"]';
    /* 7회차 [3]: 글자가 같은 카드가 여럿이어도 엉뚱한 칸으로 날지 않게, 카드 번호로 찾기 */
    var target = null, d = window.run && run.draft;
    try{
      if(f.ci !== null && f.ci !== undefined && d){
        if(f.act === 'ocard'){ var p = d.placed.indexOf(f.ci); if(p >= 0) target = $('#sk [data-tp="' + p + '"]'); }
        else if(f.act === 'chip'){ var si = d.slots.indexOf(f.ci); if(si >= 0) target = $('#sk [data-si="' + si + '"]'); }
        else if(f.act === 'oplace') target = $('#sk [data-act="ocard"][data-i="' + f.ci + '"]');
        else if(f.act === 'slot') target = $('#sk [data-act="chip"][data-i="' + f.ci + '"]');
      }
    }catch(x){}
    if(!target) $$(sel).forEach(function(el){ if(!target && el.textContent.trim() === f.text) target = el; });
    if(!target) return;
    var tr = target.getBoundingClientRect();
    if(f.act === 'chip'){
      /* 빈칸은 움직이지 않고, 보기 카드 모양 그림자를 날려 빈칸 한가운데에 내려놓기 */
      var g = document.createElement('span');
      g.className = 'fx-fly-ghost'; g.textContent = f.text; g.setAttribute('aria-hidden', 'true');
      g.style.left = f.rect.left + 'px'; g.style.top = f.rect.top + 'px'; g.style.width = f.rect.width + 'px'; g.style.height = f.rect.height + 'px';
      document.body.appendChild(g);
      var gx = (tr.left + tr.width / 2) - (f.rect.left + f.rect.width / 2), gy = (tr.top + tr.height / 2) - (f.rect.top + f.rect.height / 2);
      target.style.visibility = 'hidden';
      var an = anim(g, [
        { transform: 'translate3d(0,0,0)', opacity: 1 },
        { transform: 'translate3d(' + (gx * .55).toFixed(1) + 'px,' + (gy * .55 - 16).toFixed(1) + 'px,0)', opacity: 1, offset: .55 },
        { transform: 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0)', opacity: .95 }
      ], { duration: 380, easing: 'cubic-bezier(.3,.9,.4,1)' });
      var done = function(){ if(g.parentNode) g.remove(); target.style.visibility = ''; }; /* M103: 착지 움찔(scale 리바운드) 제거 */
      if(an) an.onfinish = done; setTimeout(function(){ if(g.parentNode || target.style.visibility === 'hidden') done(); }, 700);
      return;
    }
    var dx = f.rect.left - tr.left, dy = f.rect.top - tr.top;
    anim(target, [
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.05)', boxShadow: '0 8px 18px rgba(0,0,0,.18)' },
      { transform: 'translate(' + (dx * .35) + 'px,' + (dy * .35 - 18) + 'px) scale(1.08)', offset: .55 },
      { transform: 'none' }
    ], { duration: 420, easing: 'cubic-bezier(.3,.9,.4,1.05)' });
  }

  /* 2. 카드 더미: 확인하면 맨 위 카드가 날아가고 다음 카드가 올라오기 */
  var stk = null;
  function stackLeave(ok){
    if(calm()) return;
    var card = $('#sk .sk-stkcard'); if(!card || !document.body) return;
    var r = card.getBoundingClientRect(), c = card.cloneNode(true);
    c.setAttribute('aria-hidden', 'true'); c.classList.remove('sk-stkcard', 'sk-shake');
    c.style.cssText += ';position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;margin:0;z-index:60;pointer-events:none;animation:none;transform-origin:50% 100%';
    document.body.appendChild(c);
    /* 2차 베타 fx-stk-ghost: 0.5초, 옆으로 118% 날아가며 기울고 흐려짐 */
    anim(c, [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(' + (ok ? 118 : -118) + '%,' + (ok ? -20 : -16) + 'px,0) rotate(' + (ok ? 15 : -15) + 'deg) scale(1.03)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.3,.62,.35,1)', fill: 'forwards' });
    setTimeout(function(){ if(c.parentNode) c.parentNode.removeChild(c); }, 460);
    stk = Date.now();
  }
  function doStackRise(){
    if(!stk || Date.now() - stk > 900) return; stk = null;
    var n = $('#sk .sk-stkcard'); anim(n, [{ transform: 'translateY(7px) rotate(-1.2deg) scale(.966)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' });
    /* 2차 베타 fxshift: 아래 종이도 한 칸씩 올라옴 */
    $$('#sk .sk-under').forEach(function(u){ var q = +u.getAttribute('data-p') || 1, to = u.style.transform; anim(u, [{ transform: 'translateY(' + ((q + 1) * 7) + 'px) rotate(' + (q % 2 ? 1.4 : -1.2) + 'deg) scale(' + (1 - (q + 1) * .034) + ')' }, { transform: to }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' }); });
  }

  /* 3. 채점 뒤 반응: 맞으면 폴짝 + 꽃가루, 틀리면 흔들기, 연속 정답 */
  var graded = '';
  function key(){ var r = window.run; return r ? r.stageId + '.' + r.round + '.' + r.startedAt + '.' + r.i : ''; }
  function combo(n){
    var host = $('#sk .sk-qtop'); if(!host || !document.body) return;
    var c = document.createElement('div'), r = host.getBoundingClientRect();
    /* 4차 베타 2차: 3·5·10연속은 크게 — 꽃가루·진동. 5·10의 소리는 도장(doGradeFx)이 내므로 여기서는 3연속만 */
    var big = n === 3 || n === 5 || n === 10;
    if(big){ setTimeout(function(){ if(c.isConnected) burst(c); }, 160); if(n === 3) sfxP('streak'); buzz('card'); }
    anim($('#sk .sk-stk'), [{ transform: 'scale(1)' }, { transform: big ? 'scale(1.35)' : 'scale(1.15)', offset: .4 }, { transform: 'none' }], { duration: big ? 520 : 320 });
    c.className = 'sk-combo' + (big ? ' big' : ''); c.setAttribute('aria-hidden', 'true'); c.textContent = n + '번 연속 정답!';
    c.style.left = (r.left + r.width / 2) + 'px'; c.style.top = (r.bottom + 6) + 'px';
    document.body.appendChild(c); setTimeout(function(){ c.remove(); }, 1300);
  }
  function doReact(){
    var L = window.last, k = key();
    if(!L || !k){ graded = ''; return; }
    if(graded === k) return; graded = k;
    if(calm()) return;
    var ok = !!L.correct, it = null; try{ it = currentItem(); }catch(e){}
    var ab = askBub(), face = (ab && ab.previousElementSibling) || $('#sk .sk-hop, #sk .sk-shake'); /* 2차 베타처럼 문제를 낸 캐릭터에서 꽃가루 */
    if(ok){
      setTimeout(function(){ burst(face || $('#sk .sk-fbs')); }, 120);
      $$('#sk .sk-ok').forEach(function(b){ anim(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: .45 }, { transform: 'none' }], { duration: 380 }); });
      $$('#sk .sk-slot').forEach(function(b, i){ anim(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .45 }, { transform: 'none' }], { duration: 380, delay: i * 80 }); });
      if(it && it.type === 'order'){
        var cards = $$('#sk .sk-tray button');
        /* Nam 12-25: 덜 촐싹대게 — 한 장은 조금 천천히(0.72초) 낮게 튀고, 앞 카드가 내려오기 전에 다음 카드가 0.06초 간격으로 이어서 튀어 전체 시간은 줄임 */
        cards.forEach(function(cd, i){ anim(cd, [{ transform: 'none' }, { transform: 'translateY(-10px) scale(1.04)', offset: .4 }, { transform: 'translateY(0)', offset: .75 }, { transform: 'translateY(-2px)', offset: .88 }, { transform: 'none' }], { duration: 720, delay: 100 + i * 60, easing: 'ease-in-out' }); });
        if(cards.length) setTimeout(function(){ if(key() === k && window.last) burst($('#sk .sk-tray')); }, 100 + cards.length * 60);
      }
      $$('#sk .sk-mok').forEach(function(b, i){ anim(b, [{ boxShadow: '0 0 0 0 rgba(24,180,123,.55)' }, { transform: 'scale(1.05)', offset: .4 }, { boxShadow: '0 0 0 14px rgba(24,180,123,0)' }], { duration: 600, delay: i * 60, easing: 'ease-out' }); });
      if(window.run && run.streak >= 2) combo(run.streak);
    } else {
      $$('#sk .sk-no').forEach(function(b){ anim(b, [{ transform: 'none' }, { transform: 'translateX(-6px)', offset: .2 }, { transform: 'translateX(6px)', offset: .4 }, { transform: 'translateX(-3px)', offset: .6 }, { transform: 'none' }], { duration: 420 }); });
    }
    /* 문항 점 하나가 톡 */
    var dots = $$('#sk .sk-dots i'), dt = window.run ? dots[run.i] : null;
    anim(dt, [{ transform: 'scale(1)' }, { transform: 'scale(1.6)', offset: .4 }, { transform: 'none' }], { duration: 420 });
  }

  /* 4. 다음 문제가 밀려 들어오기 */
  var shown = '';
  function doSlide(){
    var k = key(); if(!k || window.last){ return; }
    if(shown === k) return; shown = k;
    if(calm()) return;
    try{ var itS = currentItem(); if(itS && (itS.type === 'dialog' || itS.type === 'write')) return; }catch(x){} /* 대화형(Nam 요청)·쓰기형(9회차 [12], 입력창 포커스와 겹침)은 밀려 들어오지 않음 */ /* Nam 09:14: 대화형은 옆에서 날아오지 않게 */
    /* 4차 베타 v4.1: 옆에서 밀려오지 않고 부드럽게 나타난다. Nam 12-27: 다음 문제로 넘어갈 때 '계속하기' 진동과 함께 문제 본문이 아래 10px에서 떠오르던 translateY를 빼고 opacity 페이드만(200ms) — 움찔 내려가는 느낌 제거 */
    qbody().forEach(function(c, i){
      anim(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: Math.min(i, 3) * 28, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  }


  /* 5. 해설 첫 문장에 형광펜 */
  function doMark(){
    var p = $('#sk .sk-expb:not([data-mk])'); if(!p) return;
    p.setAttribute('data-mk', '1');
    var tn = null, w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null);
    while(w.nextNode()){ if(w.currentNode.nodeValue.trim().length > 6){ tn = w.currentNode; break; } }
    if(tn){
      var t = tn.nodeValue, m = /^(\s*)([\s\S]*?(?:다|요)\.)(?=\s|$)/.exec(t) || /^(\s*)([\s\S]*?\.)(?=\s|$)/.exec(t);
      var lead = m ? m[1] : '', first = m ? m[2] : t;
      if(first.length <= 160){
        var sp = document.createElement('span'); sp.className = 'sk-hl'; sp.textContent = first;
        var par = tn.parentNode; if(lead) par.insertBefore(document.createTextNode(lead), tn);
        par.insertBefore(sp, tn); tn.nodeValue = t.slice(lead.length + first.length);
      }
    }
    /* 7회차 [5]: 2차 베타 markExp처럼 굵은 글씨·밑줄 등 강조한 말에도 차례로 형광펜 */
    var marks = $$('.sk-hl, b, strong, mark, u', p).filter(function(x){ return !(x.parentElement && x.parentElement.closest('.sk-hl, b, strong, mark, u')); });
    marks.forEach(function(x){ x.classList.add('sk-hl'); });
    /* Nam 12-25 12:07: 움직임 시범의 '해설 밑줄'처럼 — 줄마다 점선 화살표가 지나간 뒤 노란 손그림 밑줄이 그어짐 */
    ulDraw(p, marks, true);
  }
  var NS = 'http://www.w3.org/2000/svg', ulTs = [];
  function ulClear(){ ulTs.forEach(clearTimeout); ulTs = []; }
  function ulDraw(p, marks, anim){
    if(!p || !p.isConnected) return;
    ulClear();
    $$('.sk-ulw', p).forEach(drop);
    var w = document.createElement('div'); w.className = 'sk-ulw'; w.setAttribute('aria-hidden', 'true');
    p.style.position = 'relative'; p.appendChild(w);
    if(ulObs) try{ ulObs.observe(p); }catch(e){}
    var base = p.getBoundingClientRect(), k = 0, still = !anim || calm();
    marks.forEach(function(x){
      Array.prototype.forEach.call(x.getClientRects(), function(r){
        if(r.width < 6) return;
        var sv = document.createElementNS(NS, 'svg');
        sv.setAttribute('viewBox', '0 0 100 14'); sv.setAttribute('preserveAspectRatio', 'none'); sv.setAttribute('class', 'sk-ul');
        sv.style.left = (r.left - base.left) + 'px'; sv.style.top = (r.bottom - base.top - 7) + 'px'; sv.style.width = r.width + 'px';
        var g = document.createElementNS(NS, 'path'), ink = document.createElementNS(NS, 'path'), d = k % 2 ? 'M2 8 Q50 3 98 8' : 'M2 7 Q50 13 98 7';
        g.setAttribute('d', d); g.setAttribute('class', 'g'); ink.setAttribute('d', d); ink.setAttribute('class', 'i'); ink.setAttribute('pathLength', '100');
        sv.appendChild(g); sv.appendChild(ink); w.appendChild(sv);
        if(still){ g.style.opacity = 0; return; }
        var ar = document.createElement('span'); ar.className = 'sk-ula';
        ar.style.left = (r.left - base.left) + 'px'; ar.style.top = (r.bottom - base.top - 9) + 'px'; w.appendChild(ar);
        ink.style.strokeDashoffset = '100';
        var delay = 400 + k * 520, wd = r.width;
        ulTs.push(setTimeout(function(){
          if(!sv.isConnected) return;
          if(ar.animate) ar.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(' + wd + 'px)', opacity: 1, offset: .85 }, { transform: 'translateX(' + wd + 'px)', opacity: 0 }], { duration: 640, easing: 'ease-in-out', fill: 'forwards' });
          var an = ink.animate ? ink.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' }) : null;
          var fin = function(){ ink.style.strokeDashoffset = '0'; g.style.opacity = 0; };
          if(an) an.onfinish = fin; else fin();
        }, delay));
        k++;
      });
    });
    p.__skUl = marks;
  }
  /* 글자 크기·화면 폭이 바뀌면 밑줄 자리를 다시 잡음 (움직임 없이) */
  var ulT = 0, ulObs = null;
  function ulRedraw(){ $$('#sk .sk-expb').forEach(function(p){ if(p.__skUl && p.isConnected) ulDraw(p, p.__skUl, false); }); }
  window.addEventListener('resize', function(){ clearTimeout(ulT); ulT = setTimeout(ulRedraw, 150); });
  if(window.ResizeObserver){ ulObs = new ResizeObserver(function(){ clearTimeout(ulT); ulT = setTimeout(ulRedraw, 120); }); }
  try{ if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ setTimeout(ulRedraw, 60); }); }catch(e){}

  /* 6. 결과: 숫자 올라가기, 만점 축하 */
  var resKey = '';
  /* 2차 베타 fx.js countUp·doStats, motion.js perfect와 같게: 칸이 차례로 올라오고 숫자가 1.3초 동안 오르고 끝나면 통, 캐릭터 폴짝, 80점 이상 꽃가루, 100점은 크게 터지며 "정답이에요!" */
  function countUp(el, delay, done){
    var raw = el.textContent.trim(), m, fmt, to;
    if((m = /^(\d+):(\d{2})$/.exec(raw))){ to = (+m[1]) * 60 + (+m[2]); fmt = function(v){ return Math.floor(v / 60) + ':' + ('0' + (v % 60)).slice(-2); }; }
    else if((m = /^([\d,]+)(%?)$/.exec(raw))){ to = parseInt(m[1].replace(/,/g, ''), 10); var suf = m[2]; fmt = function(v){ return v.toLocaleString('ko-KR') + suf; }; }
    else return;
    if(!(to > 0)) return;
    el.textContent = fmt(0);
    setTimeout(function(){ var t0 = null; function step(ts){ if(!el.isConnected) return; if(t0 === null) t0 = ts; var p = Math.min(1, (ts - t0) / 1300); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3)))); if(p < 1) requestAnimationFrame(step); else { el.textContent = raw; if(done) done(); } } requestAnimationFrame(step); }, delay);
  }
  function party(){
    var box = document.createElement('div'); box.className = 'rd-party'; box.setAttribute('aria-hidden', 'true');
    var cols = ['#6B5BEF', '#FFC531', '#18B47B', '#FF8FB1', '#4FC3F7'];
    for(var k = 0; k < 48; k++){
      var i = document.createElement('i'), ang = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 200;
      i.style.background = cols[k % 5]; if(k % 3 === 0) i.style.borderRadius = '50%';
      i.style.setProperty('--dx', Math.cos(ang) * dist + 'px'); i.style.setProperty('--dy', Math.sin(ang) * dist + 'px'); i.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
      i.style.animationDelay = (Math.random() * .15) + 's'; box.appendChild(i);
    }
    /* Nam 12-25: 결과 화면에서는 큰 '정답이에요!' 글자 움직임 없음 (꽃가루만) */
    document.body.appendChild(box);
    setTimeout(function(){ if(box.parentNode) box.parentNode.removeChild(box); }, 2200);
  }
  function doResult(){
    if(resWait && oneOv()) return; /* 12-25: 완료 화면이 닫힌 뒤에 점수 움직임 */
    var cu = $$('#sk .sk-cu'); if(!cu.length) return; /* 9회차 [8]: 같은 회차 결과로 돌아와도 축하는 한 번만 */
    var k = window.run ? run.startedAt + '.' + run.round : 'x'; if(resKey === k) return; resKey = k;
    if(calm()) return;
    /* 점수 칸이 하나씩 튀어 오름 (Nam 09:15: 더 또렷하게) */
    $$('#sk .sk-rt').forEach(function(t, i){
      anim(t, [{ opacity: 0, transform: 'translateY(26px) scale(.82)' }, { opacity: 1, transform: 'translateY(-6px) scale(1.06)', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 300 + i * 220, easing: 'ease-out', fill: 'backwards' });
    });
    cu.forEach(function(el, i){ countUp(el, 300 + i * 200, function(){ anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .5 }, { transform: 'scale(1)' }], { duration: 350, easing: 'ease-out' }); }); });
    var pct = 0; try{ var ans = run.hits.filter(function(v){ return v !== undefined; }).length || run.len; pct = Math.round(run.correct / Math.max(1, ans) * 100); }catch(e){}
    var hero = $('#sk .sk-rhero');
    if(hero){
      if(pct >= 80) setTimeout(function(){ if(hero.isConnected && window.state && state.view === 'result') burst(hero); }, 1300);
    }
    if(pct >= 100 && run.reason === 'done') setTimeout(function(){ if(window.state && state.view === 'result' && $('#sk .sk-rt')) party(); }, 350);
  }


  /* 7. 대화형: 새로 나온 대사를 하나씩(0.75초 간격) 보여 주기 — 2차 베타 fx.js doDialog와 같게 */
  var dlgKey = '', dlgSeen = -1, dlgTimers = [], dlgRun = '', dlgDone = {};
  function runKey(){ var r = window.run; return r ? r.stageId + '.' + r.round + '.' + r.startedAt : ''; }
  function dimOld(){ var vis = $$('#sk .sk-dl').filter(function(r){ return r.style.opacity !== '0'; }); vis.forEach(function(r, i){ r.classList.toggle('sk-dl-old', i < vis.length - 1); }); }
  function doDialog(){ doDialog0(); try{ dimOld(); }catch(e){} } /* 13회차 [6]: 새 줄을 숨긴 다음에 흐리게 */
  function doDialog0(){
    var rows = $$('#sk .sk-dl'); var k = key();
    if(!rows.length){ if(dlgTimers.length){ dlgTimers.forEach(clearTimeout); dlgTimers = []; } dlgKey = ''; dlgSeen = -1; return; }
    if(k !== dlgKey){
      dlgKey = k; dlgSeen = -1; dlgTimers.forEach(clearTimeout); dlgTimers = [];
      /* 새 문항: 맨 위(지난 대화)로 가지 않고 이번 문항 대사가 보이게 (2차 베타는 대화창이 끝까지 내려가 있었음) */
      var r0 = rows[0], hasHist = !!$('#sk .sk-ph [data-hist], #sk .sk-ph .sk-hist') || r0.getBoundingClientRect().top > window.innerHeight * .45;
      if(hasHist){ var y0 = r0.getBoundingClientRect().top + (window.scrollY || 0) - 130; try{ window.scrollTo(0, Math.max(0, y0)); }catch(e){} }
    }
    var maxK = -1; rows.forEach(function(r){ maxK = Math.max(maxK, +r.getAttribute('data-k')); });
    var fresh = rows.filter(function(r){ return +r.getAttribute('data-k') > dlgSeen; });
    var firstTime = dlgSeen < 0;
    dlgSeen = maxK;
    if(calm() || !fresh.length) return;
    if(firstTime && (window.last || dlgDone[k])) return; /* 7회차 [4]: 이미 본 대화에 다시 들어오면 그대로 */
    /* 2차 베타 fx.js doDialog와 같게: 회차 첫 문항은 마지막 줄만, 그 뒤로는 새로 나온 줄을 0.25초 뒤부터 0.75초 간격으로 하나씩 */
    if(firstTime && dlgRun !== runKey()){ fresh = fresh.slice(-1); }
    dlgRun = runKey();
    fresh.forEach(function(r){ r.style.opacity = '0'; r.style.transform = 'translateY(10px)'; });
    try{ dimOld(); }catch(e){}
    fresh.forEach(function(r, i){
      dlgTimers.push(setTimeout(function(){
        if(!r.isConnected) return;
        r.style.transition = 'opacity .3s ease, transform .3s ease'; r.style.opacity = ''; r.style.transform = ''; try{ dimOld(); }catch(e){}
        var rb = r.getBoundingClientRect(); if(rb.bottom > window.innerHeight - 120) try{ window.scrollBy({ top: rb.bottom - window.innerHeight + 140, behavior: 'smooth' }); }catch(e){}
      }, 250 + i * 750));
    });
    dlgTimers.push(setTimeout(function(){ dlgDone[k] = 1; }, 250 + fresh.length * 750)); /* 8회차 [5]: 다 보여 준 뒤에만 '본 대화'로 */
  }


  /* 8. 채점 움직임을 2차 베타와 같게 (fx.js react·doSheet, motion.js afterGrade·slideIn·slideOutBeforeAdvance)
     - 질문하는 캐릭터 말풍선: 새 문제마다 글자가 하나씩 써지고(2초 안), 채점 뒤 한마디가 붙음
     - 채점 판: 아래에서 살짝 튀어 오르며 올라옴
     - 계속하기: 지금 문제 카드가 왼쪽으로 빠지고 채점 판이 내려간 뒤 다음 문제 */
  var typedKey = '', typer = null;
  function askBub(){ return $('#sk [data-sk-ask] .sk-bub'); }
  function doType(){
    var k = key();
    if(window.last && typer){ clearInterval(typer); typer = null; }
    if(!k || window.last) return;
    if(typedKey === k) return; typedKey = k;
    var q = askBub(); if(!q || calm()) return;
    clearInterval(typer);
    var html = q.innerHTML, text = q.textContent, i = 0, step = Math.max(1, Math.ceil(text.length / 40));
    q.setAttribute('aria-label', text);
    q.innerHTML = '<span class="sk-tt" aria-hidden="true"></span><span class="sk-caret" aria-hidden="true"></span>';
    var tt = q.querySelector('.sk-tt');
    typer = setInterval(function(){
      if(!q.isConnected){ clearInterval(typer); return; }
      i += step; tt.textContent = text.slice(0, i);
      if(i >= text.length){ clearInterval(typer); q.innerHTML = html; q.removeAttribute('aria-label'); }
    }, 55);
  }
  /* 8회차 [4]: 위 고정 줄(.sk-qtop·.sk-qmeta·.sk-dots)과 아래 판을 뺀 문제 본문 */
  function qbody(){ return $$('#sk .sk-ph > *').filter(function(x){ return !x.matches('.sk-qhd, .sk-qtop, .sk-qmeta, .sk-revnote, .sk-dots, .sk-fbs, .sk-fxb'); }); }
  var leaving = false, leaveKey = '', leaveAn = [];
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('#sk [data-act="continue"]') : null;
    if(!b || calm() || b.__skGo) return;
    /* Nam 12-26: 대화형이 다음 대화형으로 이어질 때는 화면이 옆으로 빠졌다 다시 열리지 않게 그냥 넘김 */
    try{ var rr = window.run, cI = currentItem(), nI = rr && (rr.items[rr.ids[rr.i + 1]] || (window.ITEM_BY_ID && ITEM_BY_ID[rr.ids[rr.i + 1]])); if(cI && cI.type === 'dialog' && nI && nI.type === 'dialog') return; }catch(x){}
    if(leaving && leaveKey === key()){ e.preventDefault(); e.stopImmediatePropagation(); return; }
    var cards = qbody();
    var fb = $('#sk .sk-fbs');
    if(!cards.length) return;
    e.preventDefault(); e.stopImmediatePropagation();
    leaving = true; leaveKey = key(); leaveAn = [];
    cards.forEach(function(c){ leaveAn.push(anim(c, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-40%)', opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' })); });
    if(fb) leaveAn.push(anim(fb, [{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,110%)' }], { duration: 250, easing: 'ease-in', fill: 'forwards' }));
    var lk = leaveKey;
    setTimeout(function(){
      leaving = false;
      /* 8회차 [1]: 그새 화면이 바뀌었으면(엔터로 이미 넘어감·탭 이동) 누르지 않고, 움직임만 되돌림 */
      if(!b.isConnected || key() !== lk || state.view !== 'quiz'){ leaveAn.forEach(function(a){ try{ a && a.cancel(); }catch(x){} }); return; }
      b.__skGo = true; try{ b.click(); }catch(x){} b.__skGo = false;
      if(b.isConnected && key() === lk) leaveAn.forEach(function(a){ try{ a && a.cancel(); }catch(x){} });
    }, 270);
  }, true);


  /* 9. 12-25 Nam 영상 반영: 연속 정답 표시, 정답 카드 빛, 완벽 도장, 끝난 뒤 화면 (12-27: 5문항마다 중간 정리 → 회차를 다 푼 뒤 전체 정리로 이동) */
  function oneOv(){ return document.querySelector('.skx-ov'); }
  function drop(el){ if(el && el.parentNode) el.parentNode.removeChild(el); }
  /* 11회차 [1]: 덮개가 열려 있으면 키 입력이 뒤 화면(보기 고르기·엔터 넘기기)에 가지 않게, 창 맨 앞(캡처)에서 막음 */
  window.addEventListener('keydown', function(e){
    var o = oneOv(); if(!o) return;
    if(e.ctrlKey || e.metaKey || e.altKey) return; /* 12회차 [1]: 새로고침 같은 단축키는 그대로 */
    var b = o.querySelector('[data-skx="go"]');
    e.stopImmediatePropagation();
    if(e.key === 'Escape'){ e.preventDefault(); if(o.__skxClose) o.__skxClose(); return; }
    if(e.key === 'Tab'){ e.preventDefault(); try{ b && b.focus({ preventScroll: true }); }catch(x){} return; }
    if(!o.contains(e.target)){ e.preventDefault(); if((e.key === 'Enter' || e.key === ' ') && o.__skxClose) o.__skxClose(); }
  }, true);
  function ovCancel(o){ if(o && o.__skxCancel) o.__skxCancel(); else drop(o); }
  function ovOpen(inner, onClose, label){
    if(!document.body) return null;
    ovCancel(oneOv()); /* 11회차 [2]: 앞 덮개를 바꿀 때도 정리 훅을 부름 */
    var o = document.createElement('div');
    o.className = 'skx-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', label || '');
    o.innerHTML = '<div class="skx-pan">' + inner + '<button type="button" class="sk-btn sk-b-pri skx-go" data-skx="go">계속하기</button></div>';
    document.body.appendChild(o);
    var b = o.querySelector('[data-skx="go"]'), closed = false, prev = document.activeElement, sk = bx();
    o.__view = window.state ? state.view : '';
    /* 11회차 [5]: 열려 있는 동안 뒤 화면은 화면 읽기 프로그램과 탭 이동에서 빠짐 */
    if(sk){ sk.setAttribute('aria-hidden', 'true'); try{ sk.inert = true; }catch(e){} }
    function finish(){
      if(closed) return false; closed = true; drop(o); resWait = false;
      if(sk && !oneOv()){ sk.removeAttribute('aria-hidden'); try{ sk.inert = false; }catch(e){} }
      return true;
    }
    function close(){
      if(!finish()) return;
      try{ if(prev && prev.isConnected && prev.focus) prev.focus({ preventScroll: true }); }catch(e){}
      try{ if(onClose) onClose(); }catch(e){}
    }
    o.__skxClose = close; o.__skxCancel = finish;
    b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); close(); });
    setTimeout(function(){ try{ if(b.isConnected) b.focus({ preventScroll: true }); }catch(e){} }, 60);
    return o;
  }
  function esc2(t){ return String(t).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function itemAt(i){ var r = window.run; if(!r) return null; return r.items[r.ids[i]] || (window.ITEM_BY_ID && ITEM_BY_ID[r.ids[i]]) || null; }
  function shortAns(it){
    var t = '';
    try{ t = (it.type === 'stack' || it.type === 'match' || it.type === 'ox') ? plain(it.q) : answerText(it); }catch(e){}
    if(!t) try{ t = plain(it.q); }catch(e){}
    t = String(t).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    return t;
  }
  /* Nam 12-26: 5문항 정리에는 문제 글 대신 그 문항에서 알아야 할 것 한 줄 — 핵심 문장(base)이 문장꼴이면 그것, 아니면 해설 첫 문장 */
  /* Nam 12-26 2차: 정리 한 줄은 주어가 있는 온전한 문장으로, 어절·단어·형태소 문항은 나눈 모습(꽃/이/피/었/다)이 보이게 */
  function keyLine(it){
    var cl = function(s){ return String(s || '').replace(/<[^>]*>/g, '').replace(/\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim(); };
    if(it && (it.vocabKind || (it.type === 'write' && it.q && it.answer))){
      var _ans = Array.isArray(it.answer) ? it.answer[0] : (it.answer || '');
      var _q = cl(it.q);
      if(_ans && _q) return _ans + ' — ' + _q;
      if(_ans || _q) return String(_ans || _q);
    }
    var b = cl(it.base), x = cl(it.exp);
    var sents = x.match(/[^.?!]*?(?:다|요)\.(?=\s|$)|[^.?!]+[.?!]?$/g) || []; sents = sents.map(function(s){ return s.trim(); }).filter(Boolean);
    var SUBJ = /[가-힣A-Za-z0-9’”)\]]+(?:은|는|이|가|만|도|께서)\s/, SEG = /[가-힣]+-?\s?[\/+]\s?-?[가-힣]+/g;
    var nseg = function(s){ return (s.match(/[가-힣]-?\s?[\/+]\s?-?[가-힣]/g) || []).length; };
    var cut = function(s, n){ return String(s || ''); }; /* M103: 말줄임(…) 제거 — 전문 표시 */
    var qq = ''; try{ var qm = /‘([^’]{2,40})’/.exec(cl(it.q) + ' ' + cl((it.sent || []).join(' '))); if(qm) qq = qm[1]; }catch(e){}
    var pp = function(w){ var c = w.replace(/[^가-힣]+$/, ''); c = c.charCodeAt(c.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0 ? '은' : '는'; };
    var withQ = function(s, seg){ return qq && s.indexOf(qq) < 0 && (seg ? (s.charAt(0) !== '‘' || !SUBJ.test(s + ' ')) : !SUBJ.test(s + ' ')) ? '‘' + qq + '’' + (/\s/.test(qq) ? '에서 ' : pp(qq) + ' ') + s : s; };
    /* 1. 나눈 모습이 있는 문장 */
    var best = null, bn = 0;
    sents.forEach(function(s){ var k = nseg(s); if(k > bn){ bn = k; best = s; } });
    if(best && bn >= 1){
      best = best.replace(/\s+\/\s+/g, '/');
      if(best.length <= 96) return withQ(best, 1);
      var lead = /^(‘[^’]+’(?:은|는|이|가))\s/.exec(best), parts = best.split(/,\s/), pb = null, pk = 0;
      parts.forEach(function(p){ var k = nseg(p); if(k > pk){ pk = k; pb = p; } });
      if(pb){ pb = pb.trim(); if(!/\.$/.test(pb)) pb += '.'; if(lead && pb.indexOf(lead[1]) !== 0) pb = lead[1] + ' ' + pb; if(pb.length <= 110) return pb; }
      return cut(best, 110);
    }
    /* 2. 주어가 있는 문장 */
    for(var i = 0; i < Math.min(3, sents.length); i++) if(SUBJ.test(sents[i] + ' ') && sents[i].length >= 10) return cut(sents[i], 90);
    /* 3. 맞는 O/X 문장은 그 자체가 알아야 할 것 */
    try{ if(it.type === 'ox' && it.a){ var oq = cl(plain(it.q)); if(oq) return cut(oq, 90); } }catch(e){}
    /* 4. 'A=B' 꼴 핵심은 'A는 B이다.'로 */
    var eq = /^([^=]{1,20})=([^=]{1,30})$/.exec(b);
    if(eq){ var A = eq[1].trim(), B = eq[2].trim(), lc = A.charCodeAt(A.length - 1), bat = lc >= 0xAC00 && lc <= 0xD7A3 && (lc - 0xAC00) % 28 !== 0; return A + (bat ? '은 ' : '는 ') + B + '이다.'; }
    if(sents[0]){ var _r0 = String(cut(withQ(sents[0]), 90) || '').trim(); if(_r0 && !/^[),.;:\]]+$/.test(_r0)) return _r0; }
    var _fb = String(b || shortAns(it) || cl(it.q) || '').trim();
    return (_fb && !/^[),.;:\]]+$/.test(_fb)) ? _fb : '핵심 개념 확인';
  }
  /* 9-1. 회차 전체 정리 — Nam 12-27: 5문항마다(5 / 6 문항) 중간에 끼어들던 정리를 없애고, 회차의 모든 문항을 끝까지 푼 뒤(한 판 끝 화면)에
     0번~마지막 문항까지 한꺼번에 보여 준다. 6문항·10문항 회차 모두 r.len 개 행을 빠짐없이 만들고, 내용이 길면 .skx-ov 안에서 위아래로 스크롤해 본다. */
  function recapList(r){
    var rows = [], ok = 0, n = r ? (r.len || 0) : 0;
    for(var j = 0; j < n; j++){
      var it = itemAt(j), hit = !!r.hits[j]; if(hit) ok++;
      var _kt = esc2(it ? keyLine(it) : '').replace(/맞아요/g, '<span class="skx-ox-o" aria-label="맞아요">O</span>').replace(/틀려요/g, '<span class="skx-ox-x" aria-label="틀려요">X</span>');
      rows.push('<li class="skx-row ' + (hit ? 'ok' : 'no') + '" style="animation-delay:' + (0.1 + j * 0.07).toFixed(2) + 's"><span class="skx-mk" aria-hidden="true">' + (hit ? '✓' : '✕') + '</span><span class="skx-tx">' + _kt + '</span><span class="skx-sr">' + (hit ? ' 맞힘' : ' 틀림') + '</span></li>');
    }
    return { n: n, ok: ok, html: '<ul class="skx-list" aria-label="회차 전체 핵심 정리">' + rows.join('') + '</ul>' };
  }

  /* 9-2. 연속 정답에 따라 진행 막대 색 바꾸기 */
  function doStreakBar(){
    var b = bx(); if(!b) return;
    var s = (window.run && window.state && state.view === 'quiz') ? (run.streak || 0) : 0;
    var lv = s >= 8 ? '2' : s >= 4 ? '1' : '0';
    if(b.getAttribute('data-st') !== lv) b.setAttribute('data-st', lv);
  }
  function stamp(text, cls){
    var host = $('#sk .sk-stkcard') || qbody()[0]; if(!host || !document.body) return;
    var r = host.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'skx-stamp ' + (cls || ''); d.setAttribute('aria-hidden', 'true'); d.textContent = text;
    d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = Math.max(90, Math.min(window.innerHeight * .45, r.top + Math.min(r.height, 260) / 2)) + 'px';
    document.body.appendChild(d); setTimeout(function(){ drop(d); }, 1500);
  }
  /* 9-3. 맞힌 카드에 빛줄기 */
  function shine(el){
    if(!el || !document.body) return;
    var r = el.getBoundingClientRect(); if(r.width < 10 || r.height < 10) return;
    var w = document.createElement('div'), cs = getComputedStyle(el);
    w.className = 'skx-shine'; w.setAttribute('aria-hidden', 'true');
    w.style.left = r.left + 'px'; w.style.top = r.top + 'px'; w.style.width = r.width + 'px'; w.style.height = r.height + 'px'; w.style.borderRadius = cs.borderRadius;
    w.innerHTML = '<i></i>'; document.body.appendChild(w);
    setTimeout(function(){ drop(w); }, 900);
  }
  var fxKey = '';
  function doGradeFx(){
    var L = window.last, k = key();
    if(!L || !k || fxKey === k) return; fxKey = k;
    if(calm() || !L.correct) return;
    var r = window.run;
    var tg = $$('#sk .sk-ok').concat($$('#sk .sk-mok')); if(!tg.length) tg = [$('#sk .sk-stkcard') || $('#sk .sk-tray') || $('#sk .sk-slots')].filter(Boolean);
    var ok4 = function(){ return key() === k && !!window.last; };
    setTimeout(function(){ if(ok4()) tg.slice(0, 4).filter(function(x){ return x.isConnected; }).forEach(shine); }, 140);
    /* 9-4. 한 판을 다 맞히면 마지막 문항에 '정답이에요' 도장, 5개 연속마다 큰 표시 */
    if(r && r.i === r.len - 1 && r.correct === r.len) setTimeout(function(){ if(ok4()) stamp('정답이에요!', 'pf'); }, 250);
    else if(r && r.streak >= 5 && r.streak % 5 === 0) setTimeout(function(){ if(ok4()){ stamp(r.streak + '개 연속 정답!', 'cb'); sfxP('streak'); } }, 250);
    else { var itm = null; try{ itm = currentItem(); }catch(e){} if(itm && itm.type === 'match') setTimeout(function(){ if(ok4()){ stamp('정답이에요!', 'pf'); sfxP('streak'); } }, 250); }
  }

  /* 9-5. 끝난 뒤 화면: 완료 화면 → 점수 → 진도·기록 화면 → 다음 */
  /* 지금 푸는 과목·수준의 진도 (지도 위 'n단계 중 m단계 완료'와 같은 셈) */
  function clearedCount(){
    var all = 0, done = 0, name = '';
    try{
      if(typeof stagesOf !== 'function' || typeof tierOf !== 'function') return { all: 0, done: 0, name: '' };
      var m = STAGE_BY_ID[run.stageId], tp = (typeof stTopicOf === 'function') ? stTopicOf(m) : m.topic;
      var list = stagesOf(m.level, tp).filter(function(x){ return x && x.status === 'ready'; });
      all = list.length; done = list.filter(function(x){ return tierOf(x.id) >= 1; }).length;
      name = (typeof topicInfo === 'function' && typeof levelInfo === 'function') ? String((topicInfo(tp) || topicInfo(m.topic) || {}).name || '').replace('·바른 문장', '').replace('스페셜', '통합') + ' · ' + ((levelInfo(m.level) || {}).name || '') : '';
    }catch(e){}
    return { all: all, done: done, name: name };
  }
  function rightCount(){
    var n = 0;
    try{ for(var i = 0; i < localStorage.length; i++){ var kk = localStorage.key(i); if(kk && kk.indexOf('kgrel_v1.v1.item.') === 0 && /\.seen$/.test(kk) && localStorage.getItem(kk) === '1') n++; } }catch(e){}
    return n;
  }
  var snap = {}, doneKey = '', progKey = '', resWait = false;
  function openIds(){
    var ids = [];
    try{ var m = STAGE_BY_ID[run.stageId], tp = (typeof stTopicOf === 'function') ? stTopicOf(m) : m.topic; stagesOf(m.level, tp).forEach(function(x){ if(x && x.status === 'ready' && isStageOpen(x)) ids.push(String(x.id)); }); }catch(e){}
    return ids;
  }
  var ringIds = [];
  function doSnap(){
    if(!window.run || !window.state || state.view !== 'quiz') return;
    var rk = runKey(); if(snap.k === rk) return;
    ringIds = [];
    var c = clearedCount(); snap = { k: rk, done: c.done, all: c.all, right: rightCount(), open: openIds() };
  }
  function doRing(){
    if(!ringIds.length || !window.state || state.view !== 'map') return;
    var ids = ringIds; ringIds = [];
    if(calm()) return;
    setTimeout(function(){
      if(!window.state || state.view !== 'map') return;
      var rung = 0;
      ids.forEach(function(id){
        var n = $('#sk [data-act="open-stage"][data-id="' + id + '"]'); if(!n || !document.body) return;
        var r = n.getBoundingClientRect(); if(r.width < 10 || r.bottom < 0 || r.top > window.innerHeight) return;
        var g = document.createElement('div'); g.className = 'skx-ring'; g.setAttribute('aria-hidden', 'true');
        var sz = Math.max(r.width, r.height) + 16;
        g.style.left = (r.left + r.width / 2 - sz / 2) + 'px'; g.style.top = (r.top + r.height / 2 - sz / 2) + 'px'; g.style.width = sz + 'px'; g.style.height = sz + 'px';
        document.body.appendChild(g); setTimeout(function(){ drop(g); }, 2000); rung++;
      });
      if(rung) sfxP('unlock');
    }, 450);
  }
  function doDone(){
    var r = window.run; if(!r || !window.state || state.view !== 'result' || r.reason !== 'done') return;
    var rk = runKey(); if(doneKey === rk) return; doneKey = rk;
    try{ if(snap.k === rk && snap.open){ var was = snap.open; ringIds = openIds().filter(function(id){ return was.indexOf(id) < 0; }); } }catch(e){}
    var hero = $('#sk .sk-rhero'), art = hero ? hero.cloneNode(true) : null;
    var secs = Math.max(0, Math.floor(((r.endedAt || Date.now()) - (r.startedAt || Date.now())) / 1000));
    var pct = Math.round(r.correct / Math.max(1, r.len) * 100);
    var line = r.review ? (r.passed ? '복습 합산 ' + r.revPct + '%로 통과했어요!' : '복습 합산 ' + r.revPct + '% · 90% 이상이면 통과예요.') : pct < 80 ? r.len + '문항을 끝까지 풀었어요. 80점이 넘으면 통과예요.' : r.len + '문항을 끝까지 풀었어요.';
    var rc = recapList(r); /* Nam 12-27: 회차 전체(6·10문항) 핵심 정리 — 중간에 끼어들지 않고 마지막 문제 뒤에 한 번에 */
    var o = ovOpen('<div class="skx-hero sm"></div><p class="skx-kick">' + rc.n + '문항 핵심 정리</p><h2 class="skx-h big">' + (r.review ? '복습 끝!' : pct === 100 ? '완벽해요!' : '한 판 끝!') + '</h2><p class="skx-sub">' + line + ' · ' + rc.ok + '개 맞힘</p>' + rc.html, function(){ resWait = false; try{ doResult(); }catch(e){} }, rc.n + '문항 핵심 정리');
    if(o){ resWait = true; var gb = o.querySelector('.skx-go'); if(gb) gb.textContent = '결과 보기'; } /* 11회차 [2]: 덮개를 연 뒤에 기다림 표시 */
    if(o && art){ art.removeAttribute('style'); art.className = 'skx-art'; Array.prototype.slice.call(art.children).forEach(function(ch){ if(ch.tagName === 'SPAN') drop(ch); }); o.querySelector('.skx-hero').appendChild(art); }
  }
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('#sk [data-act="next-stage"],#sk [data-act="go-map-keep"],#sk [data-act="retry-round"],#sk [data-act="start-round"]') : null;
    if(!b || b.__skxGo) return;
    var r = window.run; if(!r || !window.state || state.view !== 'result' || r.reason !== 'done') return;
    var rk = runKey(); if(progKey === rk) return;
    e.preventDefault(); e.stopImmediatePropagation();
    progKey = rk;
    var c = clearedCount(), now = rightCount();
    var b0 = snap.k === rk ? snap.done : c.done, r0 = snap.k === rk ? snap.right : now;
    var p0 = c.all ? Math.round(b0 / c.all * 100) : 0, p1 = c.all ? Math.round(c.done / c.all * 100) : 0;
    var up = c.done - b0, plus = now - r0;
    var o = ovOpen('<p class="skx-kick">내 기록</p><h2 class="skx-h">' + (up > 0 ? '새 단계를 통과했어요!' : '오늘도 한 걸음 나아갔어요') + '</h2>' +
      '<div class="skx-pg"><div class="skx-pgh"><span>' + esc2(c.name || '진도') + '</span><b>' + c.all + '단계 중 ' + c.done + '단계</b></div><div class="skx-bar" role="progressbar" aria-label="진도" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p1 + '"><i style="width:' + (calm() ? p1 : p0) + '%"></i></div>' + (up > 0 ? '<p class="skx-up">+' + up + '단계</p>' : '') + '</div>' +
      '<div class="skx-rec"><p class="skx-big">' + now.toLocaleString('ko-KR') + '</p><p class="skx-sub">지금까지 맞힌 문항' + (plus > 0 ? ' · 이번에 +' + plus : '') + '</p></div>',
      function(){ b.__skxGo = true; try{ if(b.isConnected && !b.disabled) b.click(); }catch(x){} finally{ b.__skxGo = false; } }, '내 기록');
    if(!o || calm()) return;
    var bar = o.querySelector('.skx-bar i'); setTimeout(function(){ if(bar) bar.style.width = p1 + '%'; }, 350);
    var big = o.querySelector('.skx-big');
    if(big && now > r0){
      var t0 = null; big.textContent = r0.toLocaleString('ko-KR');
      var st = function(ts){ if(!big.isConnected) return; if(t0 === null) t0 = ts; var p = Math.min(1, (ts - t0) / 1100); big.textContent = Math.round(r0 + (now - r0) * (1 - Math.pow(1 - p, 3))).toLocaleString('ko-KR'); if(p < 1) requestAnimationFrame(st); };
      setTimeout(function(){ requestAnimationFrame(st); }, 500);
    }
  }, true);

  /* Nam 12-25: 터치 진동 — 카드 놓기·버튼 누르기에 아주 짧게 (채점 진동은 redesign.js가 따로 함). 설정의 '진동'을 끄면 안 울림. 아이폰 브라우저는 navigator.vibrate가 없어 조용히 넘어감 */
  function vibOn(){ try{ return localStorage.getItem('kgrel_v1.v1.rd.vib') !== '0'; }catch(e){ return true; } }
  /* Nam 12-25: 진동 길이 5단계 (기본 3단계 = 0.3초) */
  /* Nam 12-25 12:08: 진동 길이 0.01~1초 10단계 (rd.vibMs). 예전 5단계 값(rd.vibLv 1~5 = 0.1~0.5초)이 있으면 그 길이로 이어 씀 */
  var VIBS = [10, 20, 50, 100, 200, 300, 400, 600, 800, 1000];
  function vibMs(){
    var v = NaN; try{ v = parseInt(localStorage.getItem('kgrel_v1.v1.rd.vibMs'), 10); }catch(e){}
    if(VIBS.indexOf(v) >= 0) return v;
    var o = 3; try{ o = parseInt(localStorage.getItem('kgrel_v1.v1.rd.vibLv') || '3', 10); }catch(e){}
    return o >= 1 && o <= 5 ? o * 100 : 300;
  }
  function vibLv(){ return VIBS.indexOf(vibMs()) + 1; }
  function buzz(kind){ try{ if(vibOn() && navigator.vibrate){ var ms = vibMs(); navigator.vibrate(kind === 'tap' ? Math.min(20, ms) : kind === 'card' ? Math.min(40, ms) : ms); } }catch(e){} }
  /* Nam 12-25: 화려한 효과음 — 소리는 index.html의 KGSfx가 만들고, 여기서는 때만 알려 줌 (카드 놓기, 연속 정답, 5문항 정리, 새 단계 열림) */
  function sfxP(n){ try{ if(window.KGSfx) window.KGSfx.play(n); }catch(e){} }
  document.addEventListener('click', function(e){
    var v = e.target && e.target.closest ? e.target.closest('#sk [data-sksfx]') : null; if(!v) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if(v.disabled) return;
    var ls = function(k, val){ try{ localStorage.setItem(k, val); }catch(x){} };
    var snd = true; try{ snd = localStorage.getItem('kgrel_v1.v1.sound') !== '0'; }catch(x){}
    var lv = 3; try{ lv = parseInt(localStorage.getItem('kgrel_v1.v1.rd.sfxLv') || '3', 10) || 3; }catch(x){}
    var vibWas = vibOn();
    var step = snd ? Math.max(1, Math.min(5, lv)) + 1 : (vibWas ? 1 : 0), dir = v.getAttribute('data-sksfx');
    step = Math.max(0, Math.min(6, step + (dir === 'up' ? 1 : -1)));
    /* 진동을 꺼 둔 사람은 '진동만' 단계를 건너뛴다 (꺼 둔 진동을 강제로 켜지 않음) */
    if(step === 1 && !vibWas) step = dir === 'up' ? 2 : 0;
    if(step >= 2){ ls('kgrel_v1.v1.sound', '1'); ls('kgrel_v1.v1.rd.sfxLv', String(step - 1)); }
    else if(step === 1){ ls('kgrel_v1.v1.sound', '0'); if(vibWas) ls('kgrel_v1.v1.rd.vib', '1'); }
    else { ls('kgrel_v1.v1.sound', '0'); ls('kgrel_v1.v1.rd.vib', '0'); }
    if(step >= 2) sfxP('right'); else if(step === 1) buzz();
    try{ window.render(); }catch(x){}
    setTimeout(function(){ var nb = document.querySelector('#sk [data-sksfx="' + dir + '"]:not([disabled])') || document.querySelector('#sk [data-sksfx]:not([disabled])'); try{ if(nb) nb.focus({ preventScroll: true }); }catch(x){} }, 30);
  }, true);
  window.KGVib = { lv: vibLv, on: vibOn, ms: vibMs }; /* redesign.js 채점 진동도 같은 길이를 씀 */
  document.addEventListener('click', function(e){
    var v = e.target && e.target.closest ? e.target.closest('#sk [data-skvib]') : null; if(!v) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var lv = v.getAttribute('data-skvib');
    try{ localStorage.setItem('kgrel_v1.v1.rd.vibMs', lv); }catch(x){}
    var vi = +v.getAttribute('data-vi');
    $$('#sk [data-skvib]').forEach(function(b){ var on = b === v, i = +b.getAttribute('data-vi'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); var bi = b.querySelector('i'); if(bi) bi.style.background = i <= vi ? '#6B5BEF' : '#D9DBE6'; });
    try{ if(vibOn() && navigator.vibrate) navigator.vibrate(+lv); }catch(x){} /* 고른 길이로 한 번 */
  }, true);
  /* Nam 12-26: 진동이 빠지던 곳(홈·대화형 다음 대사·O/X 고르기·계속하기·결과 화면) — 다른 처리기가 화면을 먼저 다시 그리거나 전파를 막아서 놓쳤음. 창(window) 맨 앞 단계에서 받음
     Nam 12-27: 홈 화면 모든 버튼(히어로·수준·과목 카드·다이아·퀘스트) + 학습 길 모든 버튼(과목 고르기·단계 노드·미니게임 자리·퀘스트·탭) + 하단 6개 탭(홈·학습·게임·기록·나·설정)을 셀렉터로 명시해 누락 없이 받는다.
     처리기는 이 하나뿐이라 겹쳐 눌려도 한 번만 울리고, 진동 설정(vib)을 끄면 buzz가 아무것도 하지 않으며, navigator.vibrate가 없는 기기(iOS Safari·데스크톱)에서는 조용히 넘어간다. */
  var TAPSEL = '#sk button,#sk [role="button"],#sk .sk-tabs a,#sk [data-sk="tab"],' +
    '#sk [data-sk="stage"],#sk [data-sk="lv"],#sk [data-sk="topic"],#sk [data-sk="shop-char"],#sk [data-act="winter-quest-open"],' +
    '#sk [data-sk="topic-sheet"],#sk [data-sk="page"],#sk [data-sk="page-close"],#sk [data-act="open-stage"],#sk [data-act="mg2-open"],#sk [data-sk="mg-lock"],#sk [data-sk="mg"],#sk [data-sk="g-lv"],#sk [data-sk="g-tp"],' +
    '.skx-go,.skx-ov button';
  window.addEventListener('click', function(e){
    if(!on() || !e.target || !e.target.closest) return;
    var c = e.target.closest('#sk [data-act="ocard"],#sk [data-act="oplace"],#sk [data-act="chip"],#sk [data-act="slot"],#sk [data-act="mleft"],#sk [data-act="mright"]');
    if(c){ if(!c.disabled && c.getAttribute('aria-disabled') !== 'true'){ buzz('card'); sfxP('place'); } return; }
    var b = e.target.closest(TAPSEL);
    if(b && b.__skGo) return; /* 계속하기는 움직임 뒤에 한 번 더 눌러지므로 두 번 울리지 않게 */
    if(b && b.matches('[data-sk="sel"]')){ try{ var ci = currentItem(); if(ci && ci.type === 'dialog') return; }catch(x){} } /* 대화형 보기는 바로 채점되므로 채점 진동만 */
    if(b && b.matches('[data-act="answer"],[data-act="ox"],[data-act="blank-check"],[data-act="order-check"],[data-act="match-check"],[data-act="write-check"],[data-sk="scheck"]')) return; /* 15회차 [3]: 채점 버튼은 채점 진동만 */
    if(b && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !b.hasAttribute('data-skvib')) buzz('tap');
  }, true);
  /* Nam 12-25 12:17: 문제 아래 20초 타이머 (책 읽기형 40초). 대화형은 대사가 다 나온 뒤, 정리 덮개가 닫힌 뒤에 시작.
     정답을 확인하면 멈추고, 그 시간으로 index.html kgTimeGain()이 XP를 정함 */
  var TM = { k: '', t0: null, sec: null }, tmI = null, tmLbl = '';
  function tmLim(){ var it = null; try{ it = currentItem(); }catch(e){} return typeof window.kgTimeLimit === 'function' ? kgTimeLimit(it) : 20; }
  function tmReady(){
    if(document.querySelector('.skx-ov')) return false;
    var it = null; try{ it = currentItem(); }catch(e){}
    if(it && it.type === 'dialog' && typeof window.dialogReady === 'function' && !dialogReady(it)) return false;
    if(it && it.type === 'radio') return false;
    return true;
  }
  function tmXp(sec, lim){
    var T = window.KG_TIME_XP || [[0.25, 15], [0.5, 13], [0.75, 11], [1, 10]], b = window.KG_TIME_LATE || 5;
    for(var i = 0; i < T.length; i++){ if(sec <= lim * T[i][0]){ b = T[i][1]; break; } }
    var r = 1; try{ if(typeof window.kgTimeRate === 'function') r = kgTimeRate(); }catch(e){}
    b = Math.round(b * r); return typeof window.kgReviewXp === 'function' ? kgReviewXp(b) : b;
  }
  window.KGTimer = {
    sec: function(){ if(TM.k !== key()) return null; if(TM.sec !== null) return TM.sec; return TM.t0 === null ? null : (Date.now() - TM.t0) / 1000; },
    lim: tmLim
  };
  function tmBar(){ var b = document.querySelector('.skx-tmr'); if(!b && document.body){ b = document.createElement('div'); b.className = 'skx-tmr'; b.setAttribute('role', 'timer'); b.innerHTML = '<div class="skx-tmr-t"><span class="a"></span><span class="b"></span></div><div class="skx-tmr-bar"><i></i></div>'; document.body.appendChild(b); } return b; }
  /* 제미나이 29회차 [중간]: 테마가 바뀌어 바탕색이 달라지면 막대 배경을 다시 계산하고, rgba(...)도 안전하게 물들인다 */
  function tmFade(c){ var m = /^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)(?:[,/]\s*[0-9.]+)?\s*\)$/.exec(c || ''); return m ? 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ',0)' : 'rgba(0,0,0,0)'; }
  function tmTick(){
    var bar = document.querySelector('.skx-tmr');
    var r = window.run;
    if(!on() || !r || !window.state || state.view !== 'quiz'){ if(bar) drop(bar); TM.k = ''; if(tmI){ clearInterval(tmI); tmI = null; } return; }
    var k = key(), lim = tmLim();
    if(k !== TM.k){ TM = { k: k, t0: null, sec: null }; }
    if(window.last){ if(TM.sec === null && TM.t0 !== null) TM.sec = (Date.now() - TM.t0) / 1000; if(bar) drop(bar); return; }
    var it = null; try{ it = currentItem(); }catch(e){}
    if(it && it.type === 'radio'){ if(bar) drop(bar); return; }
    if(TM.t0 === null && tmReady()) TM.t0 = Date.now();
    var fx = document.querySelector('#sk .sk-fxb');
    if(!fx){ if(bar) drop(bar); return; }
    bar = tmBar(); if(!bar) return;
    var el = TM.t0 === null ? 0 : (Date.now() - TM.t0) / 1000, left = Math.max(0, lim - el), late = el > lim;
    var fr = fx.getBoundingClientRect();
    bar.style.left = fr.left + 'px'; bar.style.width = fr.width + 'px'; bar.style.top = 'auto'; bar.style.bottom = Math.max(0, Math.round(window.innerHeight - fr.top + 4)) + 'px'; bar.style.transform = 'none';
    /* Nam 12-26: 시간 막대가 보기 카드 위에 겹치지 않게 — 막대 뒤를 바탕색으로 덮고, 문제 화면 아래 여백을 막대만큼 늘려 끝까지 올려 볼 수 있게 */
    try{ var ph = fx.closest('.sk-ph') || document.querySelector('#sk .sk-ph'), need = Math.ceil(fr.height + bar.offsetHeight + 48); if(ph && ph.__tmPad !== need){ ph.__tmPad = need; ph.style.paddingBottom = 'calc(' + need + 'px + env(safe-area-inset-bottom))'; } var bgc = getComputedStyle(ph || document.body).backgroundColor; if(/^rgba\(.*,\s*0(\.0+)?\)$/.test(bgc) || bgc === 'transparent') bgc = getComputedStyle(document.body).backgroundColor; var bgk = (root.getAttribute('data-theme') || '') + '|' + bgc; if(bar.__bg !== bgk){ bar.style.background = 'linear-gradient(' + tmFade(bgc) + ',' + bgc + ' 40%)'; bar.style.paddingTop = '10px'; bar.__bg = bgk; } }catch(x){}
    bar.classList.toggle('late', late); bar.classList.toggle('low', !late && left <= 5); bar.classList.toggle('wait', TM.t0 === null);
    bar.querySelector('.skx-tmr-bar i').style.width = (late ? 0 : left / lim * 100) + '%';
    bar.querySelector('.a').textContent = TM.t0 === null ? (it && it.type === 'dialog' ? '대사를 다 보면 시작해요' : '곧 시작해요') : late ? '시간이 지났어요 · 계속 풀어도 돼요' : Math.ceil(left) + '초 남음';
    bar.querySelector('.b').textContent = '맞히면 +' + tmXp(el, lim) + ' XP';
    var lbl = bar.querySelector('.a').textContent + ', ' + bar.querySelector('.b').textContent;
    if(lbl !== tmLbl){ bar.setAttribute('aria-label', lbl); tmLbl = lbl; }
  }
  function tmStart(){ if(!tmI) tmI = setInterval(tmTick, 200); }
  tmStart();
  if(window.visualViewport && window.visualViewport.addEventListener) window.visualViewport.addEventListener('resize', function(){ try{ tmTick(); }catch(e){} });
  /* Nam 12-25: 중세 국어처럼 옛한글이 든 칸은 붓글씨 느낌의 바탕 글꼴(KG Old Serif = Noto Serif KR 600 일부, OFL) */
  var OHG = /[\u1100-\u11FF\uA960-\uA97F\uD7B0-\uD7FF\u302E\u302F\u3165-\u318E]/;
  function doOld(){
    var b = bx(); if(!b || !document.createTreeWalker) return;
    var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, null), list = [];
    while(w.nextNode()){
      var n = w.currentNode; if(!OHG.test(n.nodeValue)) continue;
      if(n.nodeValue.normalize && n.nodeValue.normalize('NFC') !== n.nodeValue) continue; /* 자소가 분리된 현대 한글은 건너뜀 */
      var par = n.parentNode; if(!par || (par.nodeType === 1 && par.classList && par.classList.contains('sk-ohg'))) continue;
      list.push(n);
    }
    list.forEach(function(n){
      var sp = document.createElement('span'); sp.className = 'sk-ohg';
      n.parentNode.insertBefore(sp, n); sp.appendChild(n);
    });
  }
  function dropRings(){ $$('.skx-ring').forEach(drop); }
  window.addEventListener('scroll', function(){ if(document.querySelector('.skx-ring')) dropRings(); }, { passive: true, capture: true });
  function after(){
    if(!on()){ try{ ovCancel(oneOv()); }catch(e){} return; } /* 12회차 [2] */
    try{ var ov0 = oneOv(); if(ov0 && ov0.__view && window.state && state.view !== ov0.__view) ovCancel(ov0); }catch(e){} /* 11회차 [2] */
    try{ doFly(); }catch(e){}
    try{ doStackRise(); }catch(e){}
    try{ doReact(); }catch(e){}
    try{ doSlide(); }catch(e){}
    try{ doMark(); }catch(e){}
    try{ doSnap(); }catch(e){}
    try{ doDone(); }catch(e){}
    try{ doResult(); }catch(e){}
    try{ doStreakBar(); }catch(e){}
    try{ doGradeFx(); }catch(e){}
    try{ if(window.state && state.view !== 'map') dropRings(); doRing(); }catch(e){}
    try{ doDialog(); }catch(e){}
    try{ doType(); }catch(e){}
    try{ doOld(); }catch(e){}
    try{ if(window.state && state.view === 'quiz') tmStart(); }catch(e){}
    try{ myposSoon(); }catch(e){}
    /* Nam 12-25 09:11: 캐릭터 한마디 없음 */
  }
  var mo = null;
  function watch(){
    var b = bx(); if(!b){ setTimeout(watch, 300); return; }
    if(mo) return;
    mo = new MutationObserver(function(){ after(); });
    mo.observe(b, { childList: true });
  }
  watch();
  /* Nam 12-27: 통합 길 — 지금 풀 단계(내 위치) 노드가 화면 밖(위/아래)이면 방향 화살표 버튼을 띄운다. 누르기는 skAct 'mypos'가 맡고 진동은 공용 탭 처리기가 한 번 울린다 */
  var myposRaf = 0;
  function myposUpdate(){
    myposRaf = 0;
    var btn = document.querySelector('#sk .sk-mypos'); if(!btn) return;
    if(!window.state || state.view !== 'map' || !document.getElementById('skMap')){ btn.hidden = true; return; }
    var id = btn.getAttribute('data-id');
    var nd = document.querySelector('#sk .sk-mapwrap [data-act="open-stage"][data-id="' + id + '"]');
    if(!nd){ btn.hidden = true; return; }
    var r = nd.getBoundingClientRect(), vh = window.innerHeight || 844;
    var above = r.bottom < 58, below = r.top > vh - 110;
    if(!above && !below){ btn.hidden = true; return; }
    var ar = btn.querySelector('.sk-mypos-a'), want = above ? '↑' : '↓';
    if(ar && ar.textContent !== want) ar.textContent = want;
    btn.classList.toggle('up', above); btn.classList.toggle('down', below);
    btn.hidden = false;
  }
  function myposSoon(){ if(myposRaf) return; myposRaf = (window.requestAnimationFrame || function(f){ return setTimeout(f, 80); })(myposUpdate); }
  window.addEventListener('scroll', myposSoon, { passive: true });
  window.addEventListener('resize', myposSoon);
  window.KGSkinFx = { stackLeave: stackLeave, burst: burst, mypos: myposUpdate };
})();
