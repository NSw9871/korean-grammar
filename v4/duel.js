/* 친구와 대결 (online.js 위에서 동작)
   - 가입·로그인한 사람끼리만. 닉네임 말고는 주고받지 않고, 대화 칸은 없다.
   - 실시간 대결: 친구 닉네임으로 신청 → 친구가 2분 안에 받으면 같은 10문제를 동시에 풀고 상대 진행이 바로 보인다.
   - 도전장 대결: 내가 먼저 10문제를 풀고 보내면, 친구가 7일 안에 같은 문제를 풀어 점수를 겨룬다.
   - 종류: 어휘(뜻 보고 낱말 고르기), 맞춤법(바르게 적은 것 고르기·OX).
   - 받은 신청은 거절하거나 그 친구를 차단할 수 있다. 신청은 20초에 한 번만 보낼 수 있다(규칙으로 막음). */
(function(){
'use strict';
var O = window.KGOnline; if(!O || !O.ctx) return;
var LIVE_MS = 2 * 60 * 1000, CHAL_MS = 7 * 864e5, Q_SEC = 12;
/* 선생님 12-25: 실시간 대결 10문제, 도전장 대결 20문제. 빨리 맞힐수록 점수가 높다(한 문제 100~200점). 뒤로 갈수록 어려워진다. */
var N_LIVE = 10, N_CHAL = 20, PT_BASE = 100, PT_SPEED = 100;
function nOf(mode){ return mode === 'chal' ? N_CHAL : N_LIVE; }
function gN(){ return D.G ? D.G.qs.length : N_LIVE; }
/* 맞춤법 대결: 어문 규범 단계의 객관식·OX 가운데 짧은 것(12초 안에 읽을 수 있는 것)을 모두 쓴다. 문장 호응·중의성처럼 맞춤법이 아닌 단계는 뺀다. */
var SPELL_TIER = { '맞춤법': 2, '띄어쓰기': 2, '표준어': 3, '외래어': 2 };
var D = { kind: 'vocab', mode: 'live', inbox: [], mine: [], blocks: [], unsub: null, watch: null, wait: null, G: null, seen: {}, loaded: false };
function C(){ return O.ctx(); }
function col(){ return 'duels' + C().NS; }
function esc(s){ return C().esc(s); }
function me(){ var c = C(); return c.S.member ? { uid: c.S.uid, nick: c.S.nick } : null; }
function toast2(m){ try{ toast(m); }catch(e){} }
function ms(ts){ return ts && ts.toMillis ? ts.toMillis() : 0; }
function shuffle(a){ for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function kindName(k){ return k === 'spell' ? '맞춤법' : '어휘'; }
function modeName(m){ return m === 'live' ? '실시간' : '도전장'; }

/* ---------- 문제 만들기 ---------- */
function js(src){ return new Promise(function(res, rej){ var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
function vocabPool(){
  var out = [];
  (function walk(x){ if(Array.isArray(x)) x.forEach(walk); else if(x && x.id && x.answer && x.q) out.push(x); else if(x && typeof x === 'object') Object.keys(x).forEach(function(k){ walk(x[k]); }); })([window.KGV2_VOCAB_BANK || {}, window.KGV2_VOCAB_PILOT || []]);
  var seen = {}; return out.filter(function(x){ var a = x.answer[0]; if(seen[a]) return false; seen[a] = 1; return true; });
}
function needVocab(){
  var jobs = [];
  if(!window.KGV2_VOCAB_BANK) jobs.push(js('data/vocab-bank.js?v=duel1'));
  if(!window.KGV2_VOCAB_PILOT) jobs.push(js('data/vocab-pilot.js?v=duel1').catch(function(){}));
  if(!window.KGD_ORIGIN) jobs.push(js('duel-origin.js?v=1225a').catch(function(){}));
  if(!window.KGD_NEAR) jobs.push(js('duel-near.js?v=1226v4a').catch(function(){}));
  return Promise.all(jobs);
}
/* 단계별로 고르고(낮은 단계부터) 쉬운 것에서 어려운 것 순서로 늘어놓는다 */
function tierPick(pool, n){
  var by = {}; pool.forEach(function(x){ var t = x.tier || 2; (by[t] = by[t] || []).push(x); });
  var ts = Object.keys(by).map(Number).sort(function(a, b){ return a - b; }), out = [];
  if(!ts.length || n <= 0) return out;
  var base = Math.floor(n / ts.length), extra = n % ts.length, left = 0;
  ts.forEach(function(t, i){ var want = base + (i >= ts.length - extra ? 1 : 0) + left; var got = shuffle(by[t].slice()).slice(0, want); left = want - got.length; out = out.concat(got); });
  if(out.length < n){ var rest = shuffle(pool.filter(function(x){ return out.indexOf(x) < 0; })); out = out.concat(rest.slice(0, n - out.length)); }
  return out;
}
function byTier(a){ return a.map(function(x, i){ return [x, i]; }).sort(function(p, q){ return ((p[0].tier || 2) - (q[0].tier || 2)) || (p[1] - q[1]); }).map(function(p){ return p[0]; }); }
function needSpell(){
  var jobs = [];
  if(!window.KGD_SPELL) jobs.push(js('duel-spell.js?v=1225a').catch(function(){}));
  if(!window.KGD_SPELL2) jobs.push(js('duel-spell2.js?v=1226v4a').catch(function(){}));
  return Promise.all(jobs);
}
var IDIOM = /성어|속담|관용/;
/* 낱말의 갈래: 성(성어·속담·관용), 한(한자어), 고(고유어), 혼(혼종어). 표는 duel-origin.js */
function originOf(x){
  if(IDIOM.test(x.vocabKind || '')) return '성';
  var O = window.KGD_ORIGIN || {}, w = x.answer[0];
  if((O.g || []).indexOf(w) >= 0) return '고';
  if((O.x || []).indexOf(w) >= 0) return '혼';
  return '한';
}
function makeVocab(n){
  var pool = vocabPool(); if(pool.length < 20) throw new Error('어휘 문제를 불러오지 못했어요.');
  /* 한자어·고유어·성어(고사성어·사자성어·속담·관용 표현)를 한 판에 고루 섞는다(선생님 12-25). 갈래 표가 없으면 낱말과 성어만 나눈다. */
  pool.forEach(function(x){ x._o = originOf(x); });
  var by = { '성': [], '한': [], '고': [], '혼': [] }; pool.forEach(function(x){ by[x._o].push(x); });
  var pick;
  if(window.KGD_ORIGIN){
    var k3 = Math.round(n / 3), kg = Math.min(by['고'].length, k3), ks = Math.min(by['성'].length, k3);
    pick = tierPick(by['성'], ks).concat(tierPick(by['고'], kg));
    pick = pick.concat(tierPick(by['한'], n - pick.length));
    if(pick.length < n) pick = pick.concat(tierPick(pool.filter(function(x){ return pick.indexOf(x) < 0; }), n - pick.length));
  } else {
    var words = pool.filter(function(x){ return x._o !== '성'; }), k = Math.min(by['성'].length, Math.round(n * 0.3));
    pick = tierPick(words, n - k).concat(tierPick(by['성'], k));
  }
  /* 뜻풀이가 같은 문항이 한 판에 두 번 나오지 않게 한다 */
  var qSeen = {}; pick = pick.filter(function(x){ var q = String(x.q); if(qSeen[q]) return false; qSeen[q] = 1; return true; });
  if(pick.length < n) shuffle(pool.slice()).forEach(function(x){ if(pick.length < n && !qSeen[String(x.q)]){ qSeen[String(x.q)] = 1; pick.push(x); } });
  pick = byTier(shuffle(pick));
  /* 보기: 단계가 오를수록 헷갈리는 오답을 1·2·3·3개 넣는다(선생님 12-25). 헷갈리는 오답은 duel-near.js 표에서, 나머지는 품사·갈래가 같은 낱말에서 고른다.
     표의 x(뜻이 같거나 보기 문장에 들어맞아 답이 될 수도 있는 말)와, 거꾸로 그 낱말의 x에 정답이 든 낱말은 보기에 넣지 않는다. */
  var NEAR = window.KGD_NEAR || {}, NATT = [0, 1, 2, 3, 3];
  return pick.map(function(it){
    var ans = it.answer[0], nr = NEAR[ans] || { n: [], x: [] }, bad = {};
    it.answer.forEach(function(a){ bad[a] = 1; }); (nr.x || []).forEach(function(w){ bad[w] = 1; });
    /* 뜻풀이가 같은 낱말(능력·역량 등)도 뺀다 */
    var other = function(o){ var w = o.answer[0]; if(bad[w] || String(o.q) === String(it.q)) return false; var on = NEAR[w]; return !(on && on.x && on.x.indexOf(ans) >= 0); };
    var wrong = [], used = {}; used[ans] = 1;
    var m = NATT[Math.max(1, Math.min(4, it.tier || 2))];
    (nr.n || []).forEach(function(w){ if(wrong.length < m && !used[w] && !bad[w]){ used[w] = 1; wrong.push(w); } });
    /* 나머지 보기는 품사와 갈래가 같은 낱말에서 고른다(한자어 문제에 고유어 보기만 섞여 답이 드러나지 않게). 쓰지 않은 헷갈리는 오답 후보는 남은 칸에 넣지 않는다. */
    (nr.n || []).forEach(function(w){ used[w] = 1; });
    var same = pool.filter(function(o){ return o.vocabKind === it.vocabKind && o._o === it._o && other(o); });
    if(same.length < 3) same = pool.filter(function(o){ return o.vocabKind === it.vocabKind && other(o); });
    if(same.length < 3) same = pool.filter(other);
    shuffle(same.slice()).forEach(function(o){ if(wrong.length < 3 && !used[o.answer[0]]){ used[o.answer[0]] = 1; wrong.push(o.answer[0]); } });
    var opts = shuffle([ans].concat(wrong));
    return { t: 'mc', q: String(it.q), ex: String(it.example || ''), o: opts, a: opts.indexOf(ans) };
  });
}
function shortOk(q, o){ q = String(q); return q.length + o.join('').length <= 110 && !/윗글|위 글|다음 글|<보기>|〈보기〉|\[자료\]|\[보기\]|ㄱ~|ㄱ～|[㉠-㉭]|호응|의미 중복|번역 투|우리말답게|중의/.test(q); }
function makeSpell(n){
  /* 새로 만든 150문항(duel-spell.js)과 앱 맞춤법 과목에서 옮긴 문항(duel-spell2.js: 정규 단계 OX·객관식, 대화형 스페셜, 빈칸 문항을 고친 것) */
  var pool = [];
  (window.KGD_SPELL2 || []).forEach(function(it){
    if(it.t === 'mc' && it.o && it.o.length >= 2 && typeof it.a === 'number') pool.push({ t: 'mc', q: String(it.q), o: it.o.map(String), a: it.a, exp: String(it.exp || ''), tier: it.tier || 2 });
    else if(it.t === 'ox' && typeof it.a === 'boolean') pool.push({ t: 'ox', q: String(it.q), o: ['O', 'X'], a: it.a ? 0 : 1, exp: String(it.exp || ''), tier: it.tier || 2 });
  });
  (window.KGD_SPELL || []).forEach(function(it){
    var tier = it.tier || SPELL_TIER[it.c] || 2;
    if(it.t === 'mc' && it.o && it.o.length >= 2 && typeof it.a === 'number') pool.push({ t: 'mc', q: String(it.q), o: it.o.map(String), a: it.a, exp: String(it.exp || ''), tier: tier });
    else if(it.t === 'ox' && typeof it.a === 'boolean') pool.push({ t: 'ox', q: String(it.q), o: ['O', 'X'], a: it.a ? 0 : 1, exp: String(it.exp || ''), tier: tier });
  });
  /* 같은 문항(지문 기준)이 한 판에 두 번 나오지 않게 한다 */
  var seenQ = {}; pool = pool.filter(function(x){ var k = String(x.q).replace(/\s+/g, ''); if(seenQ[k]) return false; seenQ[k] = 1; return true; });
  if(pool.length < n) throw new Error('맞춤법 문제를 불러오지 못했어요.');
  return byTier(tierPick(pool, n)).map(function(q){
    if(q.t !== 'mc') return { t: 'ox', q: q.q, o: q.o, a: q.a, exp: q.exp };
    var idx = q.o.map(function(_, i){ return i; }); shuffle(idx);
    return { t: 'mc', q: q.q, o: idx.map(function(i){ return q.o[i]; }), a: idx.indexOf(q.a), exp: q.exp };
  });
}
function makeQs(kind, n){ return kind === 'spell' ? needSpell().then(function(){ return makeSpell(n); }) : needVocab().then(function(){ return makeVocab(n); }); }

/* ---------- 받은 신청 지켜보기 ---------- */
function stopWatch(){ watchTok++; if(D.unsub){ try{ D.unsub(); }catch(e){} D.unsub = null; } }
var watchTok = 0;
function startWatch(){
  stopWatch(); var m = me(), tok = ++watchTok; if(!m) return;
  C().ready.then(function(){
    if(tok !== watchTok || !me() || me().uid !== m.uid) return; /* 그새 로그아웃했거나 다시 부른 경우 */
    stopWatch(); D.unsub = C().db.collection(col()).where('guest', '==', m.uid).where('status', '==', 'invited').onSnapshot(function(q){
      D.inbox = q.docs.map(function(d){ var x = d.data(); x.id = d.id; return x; }).filter(alive);
      D.inbox.forEach(function(x){ if(!D.seen[x.id]){ D.seen[x.id] = 1; banner(x); } });
      fill(); try{ gamesInject(); }catch(e){}
    }, function(){});
  });
}
function alive(x){ var t = ms(x.createdAt) || Date.now(); return Date.now() - t < (x.mode === 'live' ? LIVE_MS : CHAL_MS); }
function banner(x){
  if(C().page() === 'duel-play') return;
  var el = document.getElementById('kgd-ban'); if(el) el.remove();
  el = document.createElement('div'); el.id = 'kgd-ban'; el.className = 'kgd-ban'; el.setAttribute('role', 'status');
  el.innerHTML = '<span><b>' + esc(x.hostNick) + '</b> 님이 ' + modeName(x.mode) + ' ' + kindName(x.kind) + ' 대결을 신청했어요</span><button type="button" data-kgd="ban-open">보기</button><button type="button" data-kgd="ban-x" aria-label="닫기">✕</button>';
  document.body.appendChild(el);
  setTimeout(function(){ if(el.parentNode) el.remove(); }, x.mode === 'live' ? 60000 : 15000);
}
document.addEventListener('kgo-auth', function(){ if(me()) startWatch(); else { stopWatch(); D.inbox = []; } });

/* ---------- 목록 불러오기 ---------- */
function loadLists(){
  var m = me(); if(!m) return;
  var db = C().db, c = col();
  Promise.all([
    db.collection(c).where('host', '==', m.uid).limit(30).get(),
    db.collection(c).where('guest', '==', m.uid).limit(30).get(),
    db.collection('blocks').doc(m.uid).collection('u').get()
  ]).then(function(r){
    var all = r[0].docs.concat(r[1].docs).map(function(d){ var x = d.data(); x.id = d.id; return x; });
    all.sort(function(a, b){ return ms(b.createdAt) - ms(a.createdAt); });
    D.mine = all.filter(function(x){ return x.status === 'done' || x.status === 'playing' || (x.host === m.uid && x.status === 'invited'); }).slice(0, 15);
    D.blocks = r[2].docs.map(function(d){ return { uid: d.id, nick: d.data().nick || '' }; });
    D.loaded = true; fill();
  }).catch(function(){ D.loaded = true; fill(); });
}
function fill(){ if(C().page() === 'duel'){ var b = document.getElementById('kgd-lists'); if(b) b.innerHTML = listsHTML(); } }

/* ---------- 대결 화면 ---------- */
function seg(name, cur, items){ return '<div class="kgo-seg" role="radiogroup">' + items.map(function(x){ return '<button type="button" role="radio" aria-selected="' + (cur === x[0]) + '" data-kgd="' + name + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
function duelBody(){
  var c = C(); if(c.S.failed) return c.offline();
  if(!c.S.member) return '<div class="kgo-card"><p class="kgo-sub">대결은 가입하고 로그인한 사람끼리 할 수 있어요.</p><a data-kgo="open" data-v="account" role="button" tabindex="0" class="kgo-btn pri" style="margin-top:10px">가입·로그인</a></div>';
  if(c.S.banned) return '<p class="kgo-warn kgo-pad">선생님이 대결 신청을 막아 두었어요.</p>';
  if(D.wait) return waitHTML();
  var h = '<p class="kgo-lbl">' + face(34) + ' 대결 신청하기</p>' + seg('kind', D.kind, [['vocab', '어휘 퀴즈'], ['spell', '맞춤법 퀴즈']]) + seg('mode', D.mode, [['live', '실시간 대결'], ['chal', '도전장 대결']]);
  h += '<div class="kgo-card"><p class="kgo-sub">' + (D.mode === 'live' ? '친구가 지금 앱을 켜 두었을 때 함께 풀어요. 친구가 2분 안에 받으면 같은 ' + N_LIVE + '문제를 동시에 풀고, 서로의 진행이 바로 보여요.' : '내가 먼저 ' + N_CHAL + '문제를 풀고 도전장을 보내요. 친구는 7일 안에 같은 문제를 풀어 점수를 겨뤄요.') + '</p>' +
    '<div class="kgo-row" style="margin-top:10px"><input id="kgd-nick" type="text" maxlength="10" placeholder="친구 닉네임" class="kgo-in" aria-label="친구 닉네임">' + c.btn(D.mode === 'live' ? '신청하기' : '먼저 풀기', 'data-kgd="send"', 'kgo-btn pri') + '</div>' +
    '<p class="kgo-sub kgo-small">한 문제에 ' + Q_SEC + '초예요. 맞히면 100점이고, 빨리 맞힐수록 최대 100점을 더 받아요. 뒤로 갈수록 어려운 문제가 나와요. 점수가 같으면 더 빨리 푼 사람이 이겨요. 대결은 하트를 쓰지 않아요.</p></div>';
  h += c.msgBox();
  h += '<div id="kgd-lists">' + listsHTML() + '</div>';
  return h;
}
function listsHTML(){
  var m = me(); if(!m) return '';
  var h = '<p class="kgo-lbl">받은 신청</p>';
  if(!D.inbox.length) h += '<p class="kgo-sub kgo-pad">지금 받은 신청이 없어요.</p>';
  D.inbox.forEach(function(x){
    h += '<div class="kgo-card kgd-inv"><div class="kgo-row kgo-between"><b>' + esc(x.hostNick) + '</b><span class="kgo-tag">' + modeName(x.mode) + ' · ' + kindName(x.kind) + '</span></div>' +
      (x.mode === 'chal' ? '<p class="kgo-sub" style="margin-top:6px">' + esc(x.hostNick) + ' 님이 ' + ((x.qs && x.qs.length) || N_CHAL) + '문제에서 ' + x.hostScore + '점을 얻었어요. 이길 수 있을까요?</p>' : '<p class="kgo-sub" style="margin-top:6px">지금 같이 풀자고 해요.</p>') +
      '<div class="kgo-row kgo-end"><button type="button" class="kgo-mini" data-kgd="block" data-id="' + esc(x.id) + '">차단</button><button type="button" class="kgo-mini" data-kgd="decline" data-id="' + esc(x.id) + '">거절</button><button type="button" class="kgo-btn pri kgd-acc" data-kgd="accept" data-id="' + esc(x.id) + '">' + (x.mode === 'live' ? '받기' : '도전하기') + '</button></div></div>';
  });
  h += '<p class="kgo-lbl">내 대결 기록</p>';
  if(!D.loaded) h += '<p class="kgo-sub kgo-pad">불러오는 중…</p>';
  else if(!D.mine.length) h += '<p class="kgo-sub kgo-pad">아직 대결 기록이 없어요.</p>';
  else h += '<div class="kgo-card kgo-tbl">' + D.mine.map(function(x){
    var host = x.host === m.uid, op = host ? x.guestNick : x.hostNick, a = host ? x.hostScore : x.guestScore, b = host ? x.guestScore : x.hostScore;
    var res = x.status === 'invited' ? '기다리는 중' : (a < 0 || b < 0 || x.status === 'playing') ? '진행 중' : resultWord(x, host);
    return '<div class="kgd-rec"><span class="kgd-op">' + esc(op) + ' <i class="kgo-tag">' + modeName(x.mode) + ' · ' + kindName(x.kind) + '</i></span><span class="kgd-sc">' + (a < 0 ? '-' : a) + ' : ' + (b < 0 ? '-' : b) + '</span><span class="kgd-res">' + res + '</span></div>';
  }).join('') + '</div>';
  if(D.blocks.length) h += '<p class="kgo-lbl">차단한 친구</p><div class="kgo-card">' + D.blocks.map(function(b){ return '<div class="kgo-row kgo-between" style="min-height:40px"><span>' + esc(b.nick || '이름 없음') + '</span><button type="button" class="kgo-mini" data-kgd="unblock" data-uid="' + esc(b.uid) + '">차단 풀기</button></div>'; }).join('') + '</div>';
  return h;
}
function resultWord(x, host){
  var a = host ? x.hostScore : x.guestScore, b = host ? x.guestScore : x.hostScore, am = host ? x.hostMs : x.guestMs, bm = host ? x.guestMs : x.hostMs;
  if(a > b || (a === b && am < bm)) return '이김'; if(a < b || (a === b && am > bm)) return '짐'; return '비김';
}
function waitHTML(){
  var w = D.wait, left = Math.max(0, Math.ceil((w.until - Date.now()) / 1000));
  return '<div class="kgo-card" style="text-align:center">' + face(72) + '<p class="kgo-big" style="margin-top:6px">' + esc(w.nick) + ' 님을 기다리는 중</p><p class="kgo-sub">친구가 앱에서 신청을 받으면 바로 시작해요.</p><p class="kgd-count" id="kgd-left">' + left + '초</p>' + C().btn('신청 취소', 'data-kgd="cancel"', 'kgo-btn ghost') + '</div>';
}
O.addPage('duel', '친구와 대결', duelBody);
O.addRow({ title: '친구와 대결', sub: '어휘·맞춤법 퀴즈로 실시간 대결이나 도전장 대결을 해요', page: 'duel' });

/* ---------- 신청 보내기 ---------- */
function findNick(nick){
  nick = String(nick || '').trim(); var m = me();
  if(!nick) return Promise.reject(new Error('친구 닉네임을 적어 주세요.'));
  return C().db.doc('nicks/' + nick.toLowerCase()).get().then(function(n){
    if(!n.exists) throw new Error('그 닉네임으로 가입한 친구가 없어요.');
    if(n.data().uid === m.uid) throw new Error('나와는 대결할 수 없어요.');
    return { uid: n.data().uid, nick: n.data().nick };
  });
}
function create(op, qs, host){
  if(off(true)) return Promise.reject(new Error(CHKMSG));
  var c = C(), m = me(), ref = c.db.collection(col()).doc(), b = c.db.batch();
  var data = { mode: D.mode, kind: D.kind, host: m.uid, hostNick: m.nick, guest: op.uid, guestNick: op.nick, qs: qs, status: 'invited', createdAt: c.FV.serverTimestamp(),
    hostScore: host ? host.score : 0, hostAt: host ? qs.length : 0, hostMs: host ? host.ms : 0, hostOk: host ? host.ok : 0, guestScore: -1, guestAt: 0, guestMs: 0, guestOk: 0 };
  b.set(c.db.doc('meta/' + m.uid), { lastDuel: c.FV.serverTimestamp() }, { merge: true });
  b.set(ref, data);
  return b.commit().then(function(){ return ref; }, function(e){ throw (e && e.code === 'permission-denied') ? new Error('신청은 20초에 한 번만 보낼 수 있어요. 상대가 나를 차단했을 수도 있어요.') : e; });
}
var CHKMSG = '점검 모드에서는 대결할 수 없어요. 맨 위 점검 버튼에서 ‘모두 열림’을 끄고 해 주세요.';
/* 점검 모드에서는 대결 기록에 아무것도 쓰지 않는다 */
function off(quiet){ if(!window.KGCHK) return false; if(!quiet) C().say(CHKMSG); return true; }
/* 실시간 점수 내기. 이걸로 둘 다 끝나면 점수와 '끝'을 한 번에 적는다. 지금 규칙이 한 번에 적는 것을 막으면 예전처럼 둘로 나눠 적는다 */
function putLive(id, u, end){
  if(off(true)) return;
  var ref = C().db.doc(col() + '/' + id);
  if(!end){ ref.update(u).catch(function(){}); return; }
  ref.update(Object.assign({ status: 'done' }, u)).catch(function(e){ if(!e || e.code !== 'permission-denied') throw e; return ref.update(u).then(function(){ return ref.update({ status: 'done' }); }); }).catch(function(){});
}
function send(){
  if(off()) return;
  var c = C(), el = document.getElementById('kgd-nick'), nick = el ? el.value : '';
  var btnEl = document.querySelector('[data-kgd="send"]'); if(btnEl) btnEl.disabled = true;
  var op;
  findNick(nick).then(function(o){ op = o; return makeQs(D.kind, nOf(D.mode)); }).then(function(qs){
    if(D.mode === 'chal'){ play({ mode: 'chal', role: 'host', qs: qs, op: op, kind: D.kind }); return; }
    return create(op, qs, null).then(function(ref){
      D.wait = { id: ref.id, nick: op.nick, until: Date.now() + LIVE_MS };
      watchDoc(ref.id, function(x){
        if(!x) return;
        if(x.status === 'playing' && D.wait){ D.wait = null; play({ mode: 'live', role: 'host', id: ref.id, qs: x.qs, op: op, kind: x.kind }); }
        else if(x.status === 'declined' && D.wait){ D.wait = null; unwatch(); c.say(op.nick + ' 님이 지금은 대결하지 않겠대요.'); c.renderOv(); }
      });
      c.renderOv(); tickWait();
    });
  }).catch(function(e){ c.say(e && e.message && /[가-힣]/.test(e.message) ? e.message : '신청하지 못했어요. 인터넷 연결을 확인해 주세요.'); if(btnEl) btnEl.disabled = false; });
}
var waitTimer = null;
function tickWait(){
  clearTimeout(waitTimer); waitTimer = null;
  if(!D.wait) return;
  var el = document.getElementById('kgd-left'), left = Math.ceil((D.wait.until - Date.now()) / 1000);
  if(left <= 0){ cancelWait('친구가 2분 안에 받지 않아서 신청이 끝났어요. 도전장 대결로 보내 보세요.'); return; }
  if(el) el.textContent = left + '초';
  waitTimer = setTimeout(tickWait, 1000);
}
function cancelWait(msg){
  var w = D.wait; if(!w) return; D.wait = null; clearTimeout(waitTimer); waitTimer = null; unwatch();
  if(!off(true)) C().db.doc(col() + '/' + w.id).update({ status: 'canceled' }).catch(function(){});
  C().say(msg || '신청을 취소했어요.', !msg); C().renderOv();
}
function watchDoc(id, cb){ unwatch(); D.watch = C().db.doc(col() + '/' + id).onSnapshot(function(d){ cb(d.exists ? Object.assign({ id: d.id }, d.data()) : null); }, function(){}); }
function unwatch(){ if(D.watch){ try{ D.watch(); }catch(e){} D.watch = null; } }
document.addEventListener('kgo-close-duel', function(){ clearTimeout(againTimer); againTimer = null; if(D.wait) cancelWait(); });

/* ---------- 받기·거절·차단 ---------- */
function findInbox(id){ for(var i = 0; i < D.inbox.length; i++) if(D.inbox[i].id === id) return D.inbox[i]; return null; }
function accept(id){
  var x = findInbox(id), c = C(); if(!x) return;
  if(off()) return;
  if(!alive(x)){ c.say('시간이 지나서 끝난 신청이에요.'); return; }
  var op = { uid: x.host, nick: x.hostNick };
  if(x.mode === 'chal'){ play({ mode: 'chal', role: 'guest', id: id, qs: x.qs, op: op, kind: x.kind, hostScore: x.hostScore, hostMs: x.hostMs, hostOk: x.hostOk }); return; }
  c.db.doc(col() + '/' + id).update({ status: 'playing', startedAt: c.FV.serverTimestamp() }).then(function(){
    play({ mode: 'live', role: 'guest', id: id, qs: x.qs, op: op, kind: x.kind });
  }).catch(function(){ c.say('신청을 받지 못했어요. 친구가 취소했을 수 있어요.'); });
}
function decline(id){ if(off()) return; C().db.doc(col() + '/' + id).update({ status: 'declined' }).catch(function(){}); D.inbox = D.inbox.filter(function(x){ return x.id !== id; }); fill(); }
function block(id){
  if(off()) return;
  var x = findInbox(id), c = C(), m = me(); if(!x) return;
  if(!confirm(x.hostNick + ' 님을 차단할까요? 차단하면 그 친구는 나에게 대결을 신청할 수 없어요. 설정의 친구와 대결에서 언제든 풀 수 있어요.')) return;
  c.db.doc('blocks/' + m.uid + '/u/' + x.host).set({ nick: x.hostNick, at: c.FV.serverTimestamp() }).then(function(){ decline(id); c.say(x.hostNick + ' 님을 차단했어요.', true); loadLists(); }).catch(function(){ c.say('차단하지 못했어요.'); });
}
function unblock(uid){ if(off()) return; var m = me(); C().db.doc('blocks/' + m.uid + '/u/' + uid).delete().then(loadLists).catch(function(){}); }

/* ---------- 풀기 ---------- */
O.addPage('duel-play', '대결', playBody);
function play(g){
  g.i = 0; g.score = 0; g.ok = 0; g.ms = 0; g.ans = []; g.opAt = 0; g.opScore = 0; g.opMs = 0; g.opOk = 0; g.done = false; g.fb = null;
  D.G = g;
  if(g.mode === 'live') watchDoc(g.id, function(x){ if(!x || D.G !== g) return; var o = g.role === 'host' ? 'guest' : 'host'; g.opAt = x[o + 'At'] || 0; g.opScore = Math.max(0, x[o + 'Score'] || 0); g.opMs = x[o + 'Ms'] || 0; g.opOk = x[o + 'Ok'] || 0; g.status = x.status; liveBar(); if(g.done) finishView(); maybeDone(x); });
  var ban = document.getElementById('kgd-ban'); if(ban) ban.remove();
  C().open('duel-play'); startQ();
}
function playBody(){
  var g = D.G; if(!g) return '<p class="kgo-sub kgo-pad">대결이 끝났어요.</p>';
  if(g.done) return resultHTML();
  var q = g.qs[g.i];
  var h = '<div class="kgd-head"><span>' + kindName(g.kind) + ' · ' + (g.i + 1) + ' / ' + gN() + '</span><span>나 ' + g.score + '점</span></div>';
  h += dotsHTML();
  h += g.mode === 'live' ? '<div id="kgd-live" class="kgd-live">' + liveHTML() + '</div>' : (g.role === 'guest' ? '<p class="kgo-sub kgo-pad">' + esc(g.op.nick) + ' 님은 ' + (g.hostOk != null ? g.hostOk + '개를 맞혀 ' : '') + g.hostScore + '점을 얻었어요.</p>' : '');
  h += '<div class="kgd-timer"><i id="kgd-bar"></i></div>';
  h += '<div class="kgo-card kgd-q"><p class="kgd-qt">' + (g.kind === 'vocab' ? '뜻에 맞는 낱말을 고르세요' : esc(String(q.q).split('\n')[0])) + '</p>' + (g.kind !== 'vocab' && String(q.q).indexOf('\n') >= 0 ? '<p class="kgd-sent">' + String(q.q).split('\n').slice(1).map(function(l){ return esc(l).replace(/\[\[(.+?)\]\]/g, '<u>$1</u>'); }).join('<br>') + '</p>' : '') + (g.kind === 'vocab' ? '<p class="kgd-mean">' + esc(q.q) + '</p>' + (q.ex ? '<p class="kgo-sub">' + esc(q.ex) + '</p>' : '') : '') + '</div>';
  h += '<div class="kgd-opts' + (q.t === 'ox' ? ' ox' : '') + '">' + q.o.map(function(o, i){
    var cls = '';
    if(g.fb){ if(i === q.a) cls = ' ok'; else if(i === g.fb.pick) cls = ' no'; }
    return '<button type="button" class="kgd-opt' + cls + '" data-kgd="pick" data-v="' + i + '"' + (g.fb ? ' disabled' : '') + '>' + esc(o) + '</button>';
  }).join('') + '</div>';
  if(g.fb && g.fb.ok) h += '<p class="kgd-gain">+' + g.fb.pts + '점' + (g.fb.pts >= 180 ? ' 아주 빨라요!' : '') + '</p>';
  if(g.fb && q.exp) h += '<p class="kgo-sub kgo-pad">' + esc(q.exp) + '</p>';
  return h;
}
/* 내 캐릭터(나만 — 친구 모습은 저장 규칙을 바꿔야 해서 닉네임만 보인다) */
function face(px){ try{ return window.V2Avatar && V2Avatar.hasSaved() ? '<span class="kgd-face">' + V2Avatar.thumbHTML(px, 'joy') + '</span>' : ''; }catch(e){ return ''; } }
function dotsHTML(){
  var g = D.G, n = gN(), h = '';
  for(var i = 0; i < n; i++) h += '<i class="' + (i < g.ans.length ? (g.ans[i] ? 'ok' : 'no') + (i === g.ans.length - 1 && g.fb ? ' new' : '') : i === g.i ? 'now' : '') + '"></i>';
  return '<div class="kgd-pd" role="img" aria-label="' + n + '문제 가운데 ' + g.ans.length + '문제를 풀었어요">' + h + '</div>';
}
function liveHTML(){ var g = D.G, n = gN(); return '<span>' + face(26) + ' 나 ' + g.i + '/' + n + ' · ' + g.score + '점</span><span>' + esc(g.op.nick) + ' ' + g.opAt + '/' + n + ' · ' + g.opScore + '점</span>'; }
function liveBar(){ var el = document.getElementById('kgd-live'); if(el) el.innerHTML = liveHTML(); }
var qTimer = null, nextTimer = null, barRaf = null;
function startQ(){
  var g = D.G; if(!g) return;
  g.fb = null; g.t0 = Date.now(); C().renderOv();
  clearTimeout(qTimer); clearTimeout(nextTimer); nextTimer = null; qTimer = setTimeout(function(){ if(D.G === g) pick(-1); }, Q_SEC * 1000);
  var bar = document.getElementById('kgd-bar');
  if(bar){ bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth; bar.style.transition = 'width ' + Q_SEC + 's linear'; bar.style.width = '0%'; }
}
function pick(i){
  var g = D.G; if(!g || g.fb || g.done) return;
  clearTimeout(qTimer); clearTimeout(nextTimer); nextTimer = null;
  var q = g.qs[g.i], ok = i === q.a, t = Math.max(0, Math.min(Q_SEC * 1000, Date.now() - g.t0));
  /* 맞히면 100점, 남은 시간만큼 최대 100점을 더 준다 */
  var pts = ok ? PT_BASE + Math.round(PT_SPEED * Math.max(0, Q_SEC * 1000 - t) / (Q_SEC * 1000)) : 0;
  if(ok){ g.ok++; g.score += pts; }
  g.ms += t; g.ans.push(ok ? 1 : 0); g.fb = { pick: i, ok: ok, pts: pts };
  try{ if(window.KGSfx) KGSfx.play(ok ? 'right' : 'wrong'); }catch(e){}
  try{ if(window.KGVib && KGVib.on() && navigator.vibrate){ var vm = Math.min(200, KGVib.ms()); navigator.vibrate(ok ? vm : [vm, 100, vm]); } }catch(e){}
  C().renderOv();
  pushProgress();
  nextTimer = setTimeout(function(){ if(D.G !== g) return; g.i++; if(g.i >= gN()){ finish(); } else startQ(); }, ok ? 900 : 1500);
}
function role(){ return D.G.role; }
function pushProgress(){
  var g = D.G; if(!g || g.mode !== 'live') return;
  var u = {}; u[role() + 'Score'] = g.score; u[role() + 'At'] = g.i + 1; u[role() + 'Ms'] = g.ms; u[role() + 'Ok'] = g.ok;
  putLive(g.id, u, g.i + 1 >= gN() && g.opAt >= gN());
}
function maybeDone(x){
  var n = (x && x.qs && x.qs.length) || N_LIVE;
  if(!off(true) && x && x.status === 'playing' && x.hostAt >= n && x.guestAt >= n) C().db.doc(col() + '/' + x.id).update({ status: 'done' }).catch(function(){});
}
function finish(){
  var g = D.G; g.done = true; clearTimeout(qTimer); clearTimeout(nextTimer); nextTimer = null;
  var c = C();
  if(g.mode === 'chal' && g.role === 'host'){
    create(g.op, g.qs, { score: g.score, ms: g.ms, ok: g.ok }).then(function(){ g.sent = true; finishView(); }).catch(function(e){ g.sendErr = e && e.message && /[가-힣]/.test(e.message) ? e.message : '도전장을 보내지 못했어요.'; finishView(); });
  } else if(g.mode === 'chal' && !off(true)){
    c.db.doc(col() + '/' + g.id).update({ guestScore: g.score, guestAt: gN(), guestMs: g.ms, guestOk: g.ok, status: 'done' }).catch(function(){});
  }
  finishView();
}
function finishView(){ if(C().page() === 'duel-play') C().renderOv(); }
function resultHTML(){
  var g = D.G, n = gN(), h = '<div class="kgo-card kgd-res-pop" style="text-align:center">' + face(92) + '<p class="kgd-final">' + g.score + '점</p><p class="kgo-sub">' + n + '문제 가운데 ' + g.ok + '개를 맞혔어요</p>';
  if(g.mode === 'chal' && g.role === 'host') h += '<p class="kgo-sub">' + (g.sent ? esc(g.op.nick) + ' 님에게 도전장을 보냈어요. 친구가 풀면 내 대결 기록에 결과가 나와요.' : g.sendErr ? esc(g.sendErr) : '도전장을 보내는 중…') + '</p>';
  else {
    var opDone = g.mode === 'chal' ? true : g.opAt >= n, os = g.mode === 'chal' ? g.hostScore : g.opScore, om = g.mode === 'chal' ? g.hostMs : g.opMs, ook = g.mode === 'chal' ? g.hostOk : g.opOk;
    if(!opDone) h += '<p class="kgo-sub">' + esc(g.op.nick) + ' 님이 아직 풀고 있어요. ' + g.opAt + '/' + n + ' · ' + g.opScore + '점</p>';
    else {
      var w = g.score > os || (g.score === os && g.ms < om) ? '이겼어요!' : g.score < os || (g.score === os && g.ms > om) ? '아쉽게 졌어요' : '비겼어요';
      h += '<p class="kgo-big">' + w + '</p><p class="kgo-sub">' + esc(g.op.nick) + ' 님 ' + os + '점' + (ook != null ? '(' + ook + '개)' : '') + ' · 나 ' + g.score + '점(' + g.ok + '개)' + (g.score === os ? ' · 점수가 같아 걸린 시간으로 정함' : '') + '</p>';
    }
  }
  h += '<div class="kgd-dots">' + g.ans.map(function(a){ return '<i class="' + (a ? 'ok' : 'no') + '"></i>'; }).join('') + '</div>';
  h += C().btn(g.mode === 'live' ? '바로 다시 신청하기' : '새 도전장 풀기', 'data-kgd="again"', 'kgo-btn pri') + '<div style="height:10px"></div>' + C().btn('대결 화면으로', 'data-kgd="end"', 'kgo-btn ghost') + '</div>';
  return h;
}
/* 같은 친구에게 같은 종류로 바로 다시: 실시간은 신청을 보내고, 도전장은 새 문제를 먼저 푼다 */
var againTimer = null;
function again(){
  if(off()) return;
  var g = D.G; if(!g) return; var nick = g.op.nick; D.mode = g.mode; D.kind = g.kind;
  endGame(); C().open('duel');
  againTimer = setTimeout(function(){ againTimer = null; var el = document.getElementById('kgd-nick'); if(!el || D.G || D.wait) return; el.value = nick; send(); }, 80);
}
function endGame(){ clearTimeout(againTimer); againTimer = null; unwatch(); clearTimeout(qTimer); clearTimeout(nextTimer); nextTimer = null; D.G = null; C().close(); loadLists(); }
document.addEventListener('kgo-close-duel-play', function(){
  var g = D.G; if(!g) return;
  if(!g.done){
    /* 중간에 나가면 남은 문제는 틀린 것으로 */
    var n = g.qs.length;
    clearTimeout(qTimer); clearTimeout(nextTimer); nextTimer = null; while(g.ans.length < n) g.ans.push(0); g.i = n - 1; g.done = true;
    if(g.mode === 'live'){ var u = {}; u[g.role + 'Score'] = g.score; u[g.role + 'At'] = n; u[g.role + 'Ms'] = g.ms + 60000; u[g.role + 'Ok'] = g.ok; putLive(g.id, u, g.opAt >= n); } /* 친구가 먼저 끝냈으면 나가면서 '끝'으로 */
    else if(g.role === 'guest' && !off(true)) C().db.doc(col() + '/' + g.id).update({ guestScore: g.score, guestAt: n, guestMs: g.ms + 60000, guestOk: g.ok, status: 'done' }).catch(function(){});
  }
  unwatch(); D.G = null; setTimeout(loadLists, 500);
});

/* ---------- 클릭 ---------- */
document.addEventListener('click', function(e){
  var t = e.target && e.target.closest ? e.target.closest('[data-kgd]') : null;
  if(!t || t.disabled) return;
  var a = t.getAttribute('data-kgd'), id = t.getAttribute('data-id');
  switch(a){
    case 'kind': D.kind = t.getAttribute('data-v'); C().renderOv(); break;
    case 'mode': D.mode = t.getAttribute('data-v'); C().renderOv(); break;
    case 'send': send(); break;
    case 'cancel': cancelWait(); break;
    case 'accept': accept(id); break;
    case 'decline': decline(id); break;
    case 'block': block(id); break;
    case 'unblock': unblock(t.getAttribute('data-uid')); break;
    case 'pick': pick(+t.getAttribute('data-v')); break;
    case 'end': endGame(); break;
    case 'again': again(); break;
    case 'ban-open': var b = document.getElementById('kgd-ban'); if(b) b.remove(); if(!D.G) C().open('duel'); break;
    case 'ban-x': var b2 = document.getElementById('kgd-ban'); if(b2) b2.remove(); break;
  }
});
document.addEventListener('keydown', function(e){ if(e.key === 'Enter' && e.target && e.target.id === 'kgd-nick'){ e.preventDefault(); send(); } });
/* 대결 화면을 열 때마다 목록 새로 */
var lastP = null;
setInterval(function(){ var p = C().page(); if(p !== lastP){ lastP = p; if(p === 'duel'){ C().S.msg = ''; loadLists(); } } }, 400);

/* ---------- 게임 탭 맨 위에 대결 게임 (선생님 12-25 "게임 탭에는 원래 있던 게임 외에 대결 게임을 상위로 배치") ----------
   skin.js는 고치지 않고, 게임 화면(h1 '미니게임')의 머리 줄 바로 아래에 끼워 넣는다. */
var GSVG = {
  live: '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>',
  chal: '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>'
};
function gCard(m, t, sub){ return '<button type="button" class="kgd-gc kgd-gc-' + m + '" data-kgd="g-open" data-v="' + m + '"><span class="kgd-gi">' + GSVG[m] + '</span><b>' + t + '</b><span>' + sub + '</span></button>'; }
function gamesInject(){
  var sk = document.getElementById('sk'); if(!sk) return;
  var ph = sk.querySelector('.sk-ph'); if(!ph) return;
  var h1 = ph.querySelector('h1'); if(!h1) return; var ht = h1.textContent.trim(); if(ht !== '미니게임' && !(ht === '게임' && h1.getAttribute('data-kgd-h'))) return;
  if(ht === '미니게임'){ h1.textContent = '게임'; h1.setAttribute('data-kgd-h', '1'); } /* 위에 대결이 오니 화면 제목은 '게임', 아래 묶음 이름이 '미니게임' */
  var n = (D.inbox || []).length, box = ph.querySelector('.kgd-games');
  if(box && box.getAttribute('data-n') === String(n)) return;
  var html = '<p class="kgd-gh">친구와 대결</p><div class="kgd-gg">' + gCard('live', '실시간 대결', '친구와 같은 ' + N_LIVE + '문제를 동시에 풀어요') + gCard('chal', '도전장 대결', '먼저 ' + N_CHAL + '문제를 풀고 친구가 7일 안에 겨뤄요') + '</div>' +
    (n ? '<button type="button" class="kgd-gin" data-kgd="g-open" data-v="">받은 대결 신청 ' + n + '개 보기</button>' : '') +
    '<p class="kgd-gh kgd-gh2">미니게임</p>';
  if(!box){ box = document.createElement('div'); box.className = 'kgd-games'; var head = h1.parentNode; if(head && head.parentNode === ph) ph.insertBefore(box, head.nextSibling); else ph.insertBefore(box, ph.firstChild); }
  box.setAttribute('data-n', String(n)); box.innerHTML = html;
}
document.addEventListener('click', function(e){
  var t = e.target && e.target.closest ? e.target.closest('[data-kgd="g-open"]') : null; if(!t) return;
  var v = t.getAttribute('data-v'); if(v === 'live' || v === 'chal') D.mode = v;
  C().open('duel');
});
if(window.MutationObserver){ new MutationObserver(function(){ gamesInject(); }).observe(document.body, { childList: true, subtree: true }); }
setInterval(gamesInject, 1500);
})();
