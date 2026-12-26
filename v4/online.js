/* 학생 배포판: 가입·로그인(자동 로그인), 기록 저장, 순위표, 사용자 게시판 (Firebase)
   - 닉네임 + 비밀번호만 받는다. 이메일은 앱이 만든 가짜 주소(로그인용)라 메일이 가지 않는다.
   - 가입자는 하트 최대 10개(손님 5개), 5분마다 1개씩 저절로 채워짐(Nam 12-25).
   - 손님은 이름만 적어 순위표에 올릴 수 있다(익명 로그인, 가입자 닉네임과 같은 이름은 못 씀).
   - 보안은 Firestore 규칙(firestore.rules)이 지킨다. 이 파일의 검사는 안내용이다. */
(function(){
'use strict';
var CFG = window.KG_FIREBASE_CONFIG || null;
var ADMINS = window.KG_ADMINS || [];
/* NS: 배포판 '' , 4차 베타 '_v3' (firebase-config.js의 KG_NS). 계정은 같이 쓰고 순위표·게시판·기록은 따로 */
var NS = window.KG_NS || '';
var C = { ranks: 'ranks' + NS, gnames: 'gnames' + NS, posts: 'posts' + NS, prog: 'progress' + NS };
var AP = 'kgacct' + NS + '.';
var A = { member: AP + 'member', owner: AP + 'owner', nick: AP + 'nick', gname: AP + 'gname', upHash: AP + 'upHash', reported: AP + 'reported', guestTip: AP + 'guestTip', rankHint: AP + 'rankHint' };
var PFX = (window.K && typeof K.xp === 'string') ? K.xp.replace(/xp$/, '') : 'kgapp.v1.';
var EXCL = /\.(rd\.[^]*|hearts|heartTs|freeUntil|sound|allopen)$/;
var MAIL = '@students.korean-grammar.app';
var NICK_RE = /^[가-힣A-Za-z0-9]{2,10}$/;
var BAD = ['시발','씨발','씨바','시바','ㅅㅂ','ㅆㅂ','병신','ㅂㅅ','븅신','개새','새끼','쌔끼','ㅅㄲ','좆','존나','졸라','ㅈㄴ','지랄','ㅈㄹ','염병','엿먹','느금','니애미','니엄마','애미','애비','닥쳐','꺼져','미친놈','미친년','또라이','찐따','장애인','섹스','야동','fuck','shit','bitch','sex','porn'];

/* 점검 모드에서는 서버에 아무것도 쓰지 않는다. 쓰기 전에 모두 여기를 거친다 */
var OFFMSG = '점검 모드에서는 할 수 없어요. 맨 위 점검 버튼에서 ‘모두 열림’을 끄고 해 주세요.';
function off(){ if(!window.KGCHK) return false; say(OFFMSG); return true; }
function lg(k, d){ try{ var v = localStorage.getItem(k); return v === null ? d : v; }catch(e){ return d; } }
function ls(k, v){ try{ localStorage.setItem(k, String(v)); }catch(e){} }
function ld(k){ try{ localStorage.removeItem(k); }catch(e){} }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function toast2(m){ try{ toast(m); }catch(e){ try{ alert(m); }catch(e2){} } }
function norm(s){ return String(s || '').toLowerCase().replace(/[\s.,!?~\-_*·ㆍ'"`^]+/g, ''); }
function hasBad(s){ var n = norm(s); for(var i = 0; i < BAD.length; i++) if(n.indexOf(BAD[i]) >= 0) return true; return false; }
function hasPrivate(s){
  if(/(https?:\/\/|www\.|\.com|\.kr|\.net)/i.test(s)) return '링크는 올릴 수 없어요.';
  if(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(s)) return '이메일 주소는 쓸 수 없어요.';
  if(/01[016789][ .-]?[0-9]{3,4}[ .-]?[0-9]{4}/.test(s)) return '전화번호는 쓸 수 없어요.';
  return '';
}

/* ---------- 하트: 가입자 10개 (kgInit의 heartsSync보다 먼저 정해야 10개가 잘리지 않는다) ---------- */
function heartCap(member){ try{ window.HEART_MAX = member ? 10 : 5; window.HEART_MS = 5 * 60 * 1000; }catch(e){} }
heartCap(lg(A.member, '') === '1');

/* ---------- 상태 ---------- */
var S = { ready: false, failed: false, user: null, member: false, uid: '', nick: lg(A.nick, ''), admin: false, banned: false, busy: false,
  ranks: null, ranksAt: 0, ranksErr: '', posts: null, postsErr: '', lastPost: null, more: false, tab: 'login', msg: '', msgOk: false, pending: null };
var auth = null, db = null, FV = null;

function isMember(){ return S.member; }
function skin(){ return window.KGSkin || null; }
var OV = { page: null, stack: [] }, ROWS = [];
function emit(name){ try{ document.dispatchEvent(new CustomEvent(name)); }catch(e){} }
function curPage(){ return OV.page; }
/* 앱 화면(skin)만 다시 그림: 설정 묶음·홈 하트 숫자 */
function skinDraw(){ var k = skin(); if(k && k.draw) try{ k.draw(); }catch(e){} else { try{ window.render(); }catch(e2){} } }
/* 열린 온라인 창과 앱 화면을 함께 새로 그림 */
function redraw(){ if(OV.page) renderOv(); skinDraw(); }
function ovEl(){
  var el = document.getElementById('kgo-ov');
  if(!el){ el = document.createElement('div'); el.id = 'kgo-ov'; el.className = 'kgo-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.hidden = true; document.body.appendChild(el); }
  return el;
}
function renderOv(){
  var el = ovEl(), p = OV.page; if(!p){ el.hidden = true; return; }
  el.innerHTML = '<div class="kgo-wrap"><div class="kgo-top"><button type="button" class="kgo-back" data-kgo="back" aria-label="뒤로">' +
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h1>' + PAGES[p][0] + '</h1></div>' +
    '<div class="kgo-body" id="kgo-body">' + PAGES[p][1]() + '</div></div>';
  el.setAttribute('aria-label', PAGES[p][0]);
  el.hidden = false;
}
function openPage(p){
  if(!PAGES[p]) return;
  if(OV.page && OV.page !== p) OV.stack.push(OV.page);
  OV.page = p; S.msg = '';
  if(p === 'rank') loadRanks(false);
  if(p === 'board') loadPosts(false);
  renderOv();
  try{ document.documentElement.classList.add('kgo-lock'); ovEl().scrollTop = 0; var b = ovEl().querySelector('.kgo-back'); if(b) b.focus({ preventScroll: true }); }catch(e){}
}
function closePage(){
  var was = OV.page; emit('kgo-close-' + was);
  OV.page = OV.stack.pop() || null; S.msg = '';
  if(OV.page) renderOv(); else { ovEl().hidden = true; ovEl().innerHTML = ''; document.documentElement.classList.remove('kgo-lock'); }
  skinDraw();
}
/* ---------- Firebase 불러오기 ---------- */
var V = '10.14.1', BASE = 'https://www.gstatic.com/firebasejs/' + V + '/';
function js(src){ return new Promise(function(res, rej){ var s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = function(){ rej(new Error('load ' + src)); }; document.head.appendChild(s); }); }
var READY = !CFG ? Promise.reject(new Error('no config')) : js(BASE + 'firebase-app-compat.js').then(function(){
  return Promise.all([js(BASE + 'firebase-auth-compat.js'), js(BASE + 'firebase-firestore-compat.js')]);
}).then(function(){
  firebase.initializeApp(CFG);
  auth = firebase.auth(); db = firebase.firestore(); FV = firebase.firestore.FieldValue;
  return new Promise(function(res){ var first = true; auth.onAuthStateChanged(function(u){ onAuth(u).then(function(){ if(first){ first = false; S.ready = true; res(); redraw(); } }); }); });
});
READY.catch(function(){ S.failed = true; redraw(); });

function onAuth(u){
  S.user = u || null;
  if(S.pending) return S.pending.then(function(){ return afterAuth(S.user); }, function(){ return afterAuth(auth.currentUser); });
  return afterAuth(u);
}
function afterAuth(u){
  S.user = u || null;
  if(u && !u.isAnonymous){
    S.member = true; S.uid = u.uid; S.admin = ADMINS.indexOf(u.uid) >= 0;
    ls(A.member, '1'); heartCap(true);
    return db.doc('users/' + u.uid).get().then(function(d){
      if(d.exists){ S.nick = d.data().nick || ''; ls(A.nick, S.nick); }
      return db.doc('bans/' + u.uid).get().then(function(b){ S.banned = b.exists; }, function(){});
    }).catch(function(){}).then(function(){ return syncDown(u.uid); }).then(function(){ pushRank(); redraw(); emit('kgo-auth'); });
  }
  S.member = false; S.admin = false; S.banned = false; S.uid = u ? u.uid : '';
  if(lg(A.member, '') === '1'){ ld(A.member); }
  heartCap(false); try{ heartsSync(); }catch(e){}
  redraw(); emit('kgo-auth');
  return Promise.resolve();
}

/* ---------- 기록 묶기 (gzip + base64) ---------- */
function progKeys(){ var out = []; try{ for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(k && k.indexOf(PFX) === 0 && !EXCL.test(k)) out.push(k); } }catch(e){} return out.sort(); }
function snapshot(){ var o = {}; progKeys().forEach(function(k){ o[k] = lg(k, ''); }); return o; }
function hashOf(str){ var h = 5381; for(var i = 0; i < str.length; i++){ h = ((h << 5) + h + str.charCodeAt(i)) | 0; } return String(h) + ':' + str.length; }
function b64(buf){ var s = '', b = new Uint8Array(buf); for(var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s){ var bin = atob(s), b = new Uint8Array(bin.length); for(var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; }
function pack(obj){
  var json = JSON.stringify(obj);
  if(typeof CompressionStream === 'undefined') return Promise.resolve({ j: json });
  var cs = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Response(cs).arrayBuffer().then(function(ab){ return { z: b64(ab) }; });
}
function unpack(d){
  if(d.j) return Promise.resolve(JSON.parse(d.j));
  if(!d.z) return Promise.resolve({});
  var ds = new Blob([unb64(d.z)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(ds).text().then(function(t){ return JSON.parse(t); });
}
var NUMV = /^-?\d+(\.\d+)?$/;
function xpNow(){ var x = 0; try{ x = xp(); }catch(e){} try{ x += (kqRead(Date.now()).extra || 0); }catch(e){} return x | 0; }
function doneNow(){ var n = 0; try{ (MF.stages || []).forEach(function(s){ if(tierOf(s.id) >= 1) n++; }); }catch(e){} return n; }
function streakNow(){ try{ return streakDays() | 0; }catch(e){ return 0; } }

function syncDown(uid){
  if(window.KGCHK) return Promise.resolve();
  var ref = db.doc('users/' + uid + '/data/' + C.prog);
  return ref.get().then(function(snap){
    if(!snap.exists){ ls(A.owner, uid); return syncUp(true); }
    return unpack(snap.data()).then(function(cloud){
      var local = snapshot(), owner = lg(A.owner, '');
      var dirty = owner === uid && hashOf(JSON.stringify(local)) !== lg(A.upHash, '');
      var other = owner && owner !== uid;
      var merged = {}, changed = false;
      Object.keys(cloud).forEach(function(k){ merged[k] = cloud[k]; });
      if(!other) Object.keys(local).forEach(function(k){
        var lv = local[k], cv = cloud[k];
        if(cv === undefined){ merged[k] = lv; return; }
        if(NUMV.test(lv) && NUMV.test(cv)){ merged[k] = String(Math.max(+lv, +cv)); return; }
        if(/\.shop\.v1$/.test(k) && window.KGShop && KGShop.merge){ merged[k] = KGShop.merge(lv, cv); return; } /* 산 것·받은 보상은 두 기기 것을 합친다 */
        merged[k] = dirty ? lv : cv;
      });
      if(other) progKeys().forEach(function(k){ if(!(k in merged)){ ld(k); changed = true; } });
      Object.keys(merged).forEach(function(k){ if(local[k] !== merged[k]){ ls(k, merged[k]); changed = true; } });
      ls(A.owner, uid);
      if(changed){ try{ window.render(); }catch(e){} }
      return syncUp(false);
    });
  }).catch(function(e){ try{ console.warn('syncDown', e); }catch(x){} });
}
var upTimer = null, upBusy = false;
function syncUp(force){
  if(window.KGCHK) return Promise.resolve(); /* 점검 모드: 계정 기록을 건드리지 않음 */
  if(!S.member || !db || !S.uid) return Promise.resolve();
  var obj = snapshot(), str = JSON.stringify(obj), h = hashOf(str);
  if(!force && h === lg(A.upHash, '')) return Promise.resolve();
  if(upBusy) return Promise.resolve();
  upBusy = true;
  var uid = S.uid;
  return pack(obj).then(function(p){
    var data = { v: 1, xp: xpNow(), updatedAt: FV.serverTimestamp() };
    if(p.z) data.z = p.z; else data.j = p.j;
    return db.doc('users/' + uid + '/data/' + C.prog).set(data);
  }).then(function(){ ls(A.upHash, h); ls(A.owner, uid); }).catch(function(e){ try{ console.warn('syncUp', e); }catch(x){} }).then(function(){ upBusy = false; });
}
function syncSoon(ms){ clearTimeout(upTimer); upTimer = setTimeout(function(){ syncUp(false); }, ms || 2500); }
document.addEventListener('visibilitychange', function(){ if(document.hidden){ syncUp(false); } });
setInterval(function(){ if(!document.hidden) syncUp(false); }, 90000);

/* ---------- 순위표 ---------- */
var rankSig = '', rankTimer = null;
function rankData(name, guest){ return { name: name, xp: Math.min(xpNow(), 2000000), done: Math.min(doneNow(), 5000), streak: Math.min(streakNow(), 3660), guest: !!guest, updatedAt: FV.serverTimestamp() }; }
function pushRank(){
  if(window.KGCHK) return; /* 점검 모드: 순위표에 올리지 않음 */
  if(!db || !S.user) return;
  var guest = S.user.isAnonymous, name = guest ? lg(A.gname, '') : S.nick;
  if(!name || (S.member && S.banned)) return;
  var d = rankData(name, guest), sig = [d.name, d.xp, d.done, d.streak].join('|');
  if(sig === rankSig) return;
  db.doc(C.ranks + '/' + S.user.uid).set(d).then(function(){
    rankSig = sig; S.ranksAt = 0;
    if(!guest && lg(A.rankHint, '') !== '1'){ ls(A.rankHint, '1'); toast2('순위표에 내 기록이 올라갔어요. 문제를 풀 때마다 저절로 바뀌어요'); }
  }).catch(function(){ clearTimeout(rankTimer); rankTimer = setTimeout(pushRank, 16000); });
}
function loadRanks(force){
  if(!force && S.ranks && Date.now() - S.ranksAt < 60000) return;
  READY.then(function(){
    return db.collection(C.ranks).orderBy('xp', 'desc').limit(30).get();
  }).then(function(q){
    S.ranks = q.docs.map(function(d){ var x = d.data(); x.id = d.id; return x; }); S.ranksAt = Date.now(); S.ranksErr = '';
    fill('rank');
  }).catch(function(){ S.ranksErr = '순위표를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'; fill('rank'); });
}
function guestRegister(name){
  if(off()) return;
  name = String(name || '').trim();
  if(!NICK_RE.test(name)) return say('이름은 한글·영문·숫자 2~10자로 적어 주세요.');
  if(hasBad(name)) return say('그 이름은 쓸 수 없어요. 다른 이름을 적어 주세요.');
  if(RESERVED.test(name)) return say('선생님이나 관리자로 보일 수 있는 이름은 쓸 수 없어요.');
  var low = name.toLowerCase(), old = lg(A.gname, '');
  busy(true);
  READY.then(function(){ return auth.currentUser ? auth.currentUser : auth.signInAnonymously().then(function(c){ return c.user; }); })
  .then(function(u){
    S.user = u;
    return db.doc('nicks/' + low).get().then(function(n){
      if(n.exists) throw new Error('가입한 친구가 쓰는 닉네임이라 쓸 수 없어요.');
      return db.doc(C.gnames + '/' + low).get();
    }).then(function(g){
      if(g.exists && g.data().uid !== u.uid) throw new Error('다른 친구가 먼저 쓴 이름이에요.');
      var b = db.batch();
      if(!g.exists) b.set(db.doc(C.gnames + '/' + low), { uid: u.uid });
      b.set(db.doc(C.ranks + '/' + u.uid), rankData(name, true));
      return b.commit().then(function(){
        if(old && old.toLowerCase() !== low) db.doc(C.gnames + '/' + old.toLowerCase()).delete().catch(function(){});
      });
    });
  }).then(function(){ ls(A.gname, name); rankSig = ''; S.ranksAt = 0; say('순위표에 올렸어요. 이제 이 기기 기록이 저절로 바뀌어요.', true); redraw(); loadRanks(true); })
  .catch(function(e){ say(e && e.message && /[가-힣]/.test(e.message) ? e.message : (e && e.code === 'permission-denied' ? '잠시 뒤에 다시 올려 주세요. 같은 이름은 15초에 한 번만 바꿀 수 있어요.' : '올리지 못했어요. 인터넷 연결을 확인해 주세요.')); })
  .then(function(){ busy(false); });
}
function guestRemove(){
  if(off()) return;
  if(!S.user || !S.user.isAnonymous) return;
  if(!confirm('순위표에서 내 이름을 내릴까요?')) return;
  var u = S.user.uid, g = lg(A.gname, '');
  Promise.all([db.doc(C.ranks + '/' + u).delete(), g ? db.doc(C.gnames + '/' + g.toLowerCase()).delete() : null]).then(function(){ ld(A.gname); rankSig = ''; S.ranksAt = 0; say('순위표에서 내렸어요.', true); redraw(); loadRanks(true); }).catch(function(){ say('내리지 못했어요. 잠시 뒤 다시 해 주세요.'); });
}
/* 손님 순위를 지우기 전에, 가입·로그인이 되는지 따로 연 연결에서 먼저 확인한다(17회차 중간 6).
   여기서 틀리면 손님 이름과 순위가 그대로 남는다. 이 연결은 기기에 로그인 상태를 남기지 않고 바로 닫는다. */
function tryAuth(fn){
  var app = firebase.initializeApp(CFG, 'chk' + rnd()), a2 = app.auth();
  function end(){ return a2.signOut().catch(function(){}).then(function(){ return app.delete(); }).catch(function(){}); }
  return a2.setPersistence(firebase.auth.Auth.Persistence.NONE).then(function(){ return fn(a2); }).then(function(r){ return end().then(function(){ return r; }); }, function(e){ return end().then(function(){ throw e; }); });
}
function cleanGuest(){
  var u = auth.currentUser; if(!u || !u.isAnonymous) return Promise.resolve();
  var g = lg(A.gname, '');
  return Promise.all([db.doc(C.ranks + '/' + u.uid).delete().catch(function(){}), g ? db.doc(C.gnames + '/' + g.toLowerCase()).delete().catch(function(){}) : null]).then(function(){ ld(A.gname); });
}

/* ---------- 가입·로그인 ---------- */
function rnd(){ var a = new Uint8Array(10); crypto.getRandomValues(a); return Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); }
function errMsg(e){
  var c = e && e.code || '';
  if(/wrong-password|invalid-credential|user-not-found|invalid-login/.test(c)) return '닉네임이나 비밀번호가 맞지 않아요.';
  if(/too-many-requests/.test(c)) return '여러 번 틀려서 잠시 막혔어요. 조금 뒤에 다시 해 주세요.';
  if(/network/.test(c)) return '인터넷 연결을 확인해 주세요.';
  if(/weak-password/.test(c)) return '비밀번호는 6자 이상으로 정해 주세요.';
  if(/requires-recent-login/.test(c)) return '보안을 위해 로그아웃했다가 다시 로그인한 뒤 해 주세요.';
  if(e && e.message && /[가-힣]/.test(e.message)) return e.message;
  return '잠시 문제가 생겼어요. 다시 해 주세요.';
}
/* 선생님·관리자로 보일 수 있는 이름은 막는다(Nam 12-25, 관리자 계정은 이미 있음). 규칙에도 같은 막기가 있다. */
var RESERVED = /(관리자|관리인|운영자|운영진|선생님|교사|admin|manager|teacher)/i;
function signup(nick, pw, pw2){
  if(off()) return;
  nick = String(nick || '').trim();
  if(!NICK_RE.test(nick)) return say('닉네임은 한글·영문·숫자 2~10자로 정해 주세요. 띄어쓰기와 기호는 쓸 수 없어요.');
  if(hasBad(nick)) return say('그 닉네임은 쓸 수 없어요. 다른 닉네임을 정해 주세요.');
  if(RESERVED.test(nick)) return say('선생님이나 관리자로 보일 수 있는 닉네임은 쓸 수 없어요.');
  if(String(pw).length < 6) return say('비밀번호는 6자 이상으로 정해 주세요.');
  if(pw !== pw2) return say('비밀번호 두 칸이 서로 달라요.');
  var low = nick.toLowerCase();
  busy(true);
  var done; S.pending = new Promise(function(r){ done = r; });
  READY.then(function(){ return db.doc('nicks/' + low).get(); }).then(function(n){
    if(n.exists) throw new Error('이미 다른 친구가 쓰는 닉네임이에요.');
    var em = 'u' + rnd() + MAIL;
    return tryAuth(function(a){ return a.createUserWithEmailAndPassword(em, pw); }).then(cleanGuest).then(function(){ return auth.signInWithEmailAndPassword(em, pw); });
  }).then(function(cred){
    var u = cred.user, b = db.batch();
    b.set(db.doc('nicks/' + low), { uid: u.uid, nick: nick, email: u.email });
    b.set(db.doc('users/' + u.uid), { nick: nick, createdAt: FV.serverTimestamp() });
    return b.commit().then(function(){
      S.nick = nick; ls(A.nick, nick);
      heartCap(true);
      try{ store.set(K.hearts, 10); store.del(K.heartTs); }catch(e){}
    }, function(err){ return u.delete().catch(function(){}).then(function(){ throw (err && err.code === 'permission-denied') ? new Error('이미 다른 친구가 쓰는 닉네임이에요.') : err; }); });
  }).then(function(){ done(); say('가입했어요! 하트가 10개가 됐어요.', true); })
  .catch(function(e){ done(); say(errMsg(e)); })
  .then(function(){ S.pending = null; busy(false); });
}
function login(nick, pw){
  if(off()) return;
  nick = String(nick || '').trim();
  if(!nick || !pw) return say('닉네임과 비밀번호를 적어 주세요.');
  busy(true);
  READY.then(function(){ return db.doc('nicks/' + nick.toLowerCase()).get(); }).then(function(n){
    if(!n.exists) throw { code: 'invalid-credential' };
    var email = n.data().email;
    return tryAuth(function(a){ return a.signInWithEmailAndPassword(email, pw); }).then(cleanGuest).then(function(){ return auth.signInWithEmailAndPassword(email, pw); });
  }).then(function(){ say('로그인했어요.', true); }).catch(function(e){ say(errMsg(e)); }).then(function(){ busy(false); });
}
function clearLocal(){
  progKeys().forEach(ld);
  try{ for(var i = localStorage.length - 1; i >= 0; i--){ var k = localStorage.key(i); if(k && k.indexOf(PFX) === 0 && /(hearts|heartTs|freeUntil)$/.test(k)) ld(k); } }catch(e){}
  [A.owner, A.nick, A.upHash, A.member, A.rankHint].forEach(ld);
}
function logout(){
  if(off()) return;
  if(!confirm('로그아웃할까요? 기록은 내 계정에 남아 있어서 다시 로그인하면 이어서 할 수 있어요.')) return;
  busy(true);
  syncUp(true).then(function(){ return auth.signOut(); }).then(function(){ clearLocal(); location.reload(); }).catch(function(e){ busy(false); say(errMsg(e)); });
}
function changePw(oldpw, pw, pw2){
  if(off()) return;
  if(String(pw).length < 6) return say('새 비밀번호는 6자 이상으로 정해 주세요.');
  if(pw !== pw2) return say('새 비밀번호 두 칸이 서로 달라요.');
  var u = auth.currentUser; if(!u) return;
  busy(true);
  u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, oldpw)).then(function(){ return u.updatePassword(pw); })
  .then(function(){ say('비밀번호를 바꿨어요.', true); }).catch(function(e){ say(errMsg(e)); }).then(function(){ busy(false); });
}
function removeAccount(oldpw){
  if(off()) return;
  var u = auth.currentUser; if(!u) return;
  if(!oldpw) return say('탈퇴하려면 지금 비밀번호를 적어 주세요.');
  if(!confirm('정말 탈퇴할까요? 내 기록과 순위표 기록, 닉네임이 모두 지워지고 되돌릴 수 없어요. 게시판 글은 먼저 직접 지워 주세요.')) return;
  busy(true);
  var uid = u.uid, low = (S.nick || '').toLowerCase();
  u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, oldpw)).then(function(){
    return Promise.all([db.doc(C.ranks + '/' + uid).delete().catch(function(){}), db.doc('users/' + uid + '/data/' + C.prog).delete().catch(function(){})]);
  }).then(function(){ return low ? db.doc('nicks/' + low).delete().catch(function(){}) : null; })
  .then(function(){ /* users와 meta(글·대결 간격)를 한 묶음으로 지운다. 규칙이 meta를 못 지우게 하면 users만이라도 지운다 */
    var b = db.batch(); b.delete(db.doc('meta/' + uid)); b.delete(db.doc('users/' + uid));
    return b.commit().catch(function(){ return db.doc('users/' + uid).delete().catch(function(){}); });
  })
  .then(function(){ return u.delete(); })
  .then(function(){ clearLocal(); alert('탈퇴했어요.'); location.reload(); })
  .catch(function(e){ busy(false); say(errMsg(e)); });
}
/* 교사: 비밀번호를 잊은 학생의 닉네임 비우기 */
function adminFree(nick){
  if(off()) return;
  nick = String(nick || '').trim().toLowerCase(); if(!nick) return;
  busy(true);
  db.doc('nicks/' + nick).get().then(function(n){
    if(!n.exists) throw new Error('그 닉네임으로 가입한 계정이 없어요.');
    if(!confirm(n.data().nick + ' 닉네임을 비울까요? 그 학생은 같은 닉네임으로 새로 가입할 수 있고, 예전 기록은 사라져요.')) throw new Error('취소했어요.');
    var uid = n.data().uid;
    return Promise.all([db.doc(C.ranks + '/' + uid).delete().catch(function(){}), db.doc('users/' + uid).delete().catch(function(){})]).then(function(){ return db.doc('nicks/' + nick).delete(); });
  }).then(function(){ say('닉네임을 비웠어요.', true); S.ranksAt = 0; }).catch(function(e){ say(errMsg(e)); }).then(function(){ busy(false); });
}

/* ---------- 게시판 ---------- */
function loadPosts(more){
  READY.then(function(){
    var q = db.collection(C.posts).orderBy('createdAt', 'desc').limit(30);
    if(more && S.lastPost) q = q.startAfter(S.lastPost);
    return q.get();
  }).then(function(q){
    var list = q.docs.map(function(d){ var x = d.data(); x.id = d.id; return x; });
    S.posts = more && S.posts ? S.posts.concat(list) : list;
    S.lastPost = q.docs.length ? q.docs[q.docs.length - 1] : S.lastPost;
    S.more = q.docs.length === 30; S.postsErr = '';
    fill('board');
  }).catch(function(){ S.postsErr = '글을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'; fill('board'); });
}
function writePost(text){
  if(off()) return;
  text = String(text || '').replace(/\s+$/,'').replace(/^\s+/, '');
  if(!text) return say('글을 적어 주세요.');
  if(text.length > 300) return say('글은 300자까지 쓸 수 있어요.');
  var p = hasPrivate(text); if(p) return say(p + ' 이름, 학교, 사는 곳 같은 정보도 쓰지 말아 주세요.');
  if(hasBad(text)) return say('쓸 수 없는 말이 들어 있어요. 고쳐서 다시 올려 주세요.');
  if(S.banned) return say('선생님이 글쓰기를 막아 두었어요.');
  busy(true);
  var b = db.batch(), ref = db.collection(C.posts).doc();
  b.set(db.doc('meta/' + S.uid), { lastPost: FV.serverTimestamp() }, { merge: true });
  b.set(ref, { uid: S.uid, nick: S.nick, text: text, createdAt: FV.serverTimestamp(), reports: 0 });
  b.commit().then(function(){ var ta = document.getElementById('kgo-text'); if(ta) ta.value = ''; say('글을 올렸어요.', true); loadPosts(false); })
  .catch(function(e){ say(e && e.code === 'permission-denied' ? '글은 1분에 하나씩 올릴 수 있어요. 조금 뒤에 다시 올려 주세요.' : errMsg(e)); })
  .then(function(){ busy(false); });
}
function reported(){ try{ return JSON.parse(lg(A.reported, '[]')) || []; }catch(e){ return []; } }
function reportPost(id){
  if(off()) return;
  if(!S.member) return say('신고는 가입한 사람만 할 수 있어요.');
  if(!confirm('이 글을 신고할까요? 신고가 3번 쌓이면 글이 가려지고 선생님이 확인해요.')) return;
  var b = db.batch(), ref = db.doc(C.posts + '/' + id);
  b.set(db.doc(C.posts + '/' + id + '/reports/' + S.uid), { at: FV.serverTimestamp() });
  b.update(ref, { reports: FV.increment(1) });
  b.commit().then(function(){ var r = reported(); r.push(id); ls(A.reported, JSON.stringify(r.slice(-200))); say('신고했어요. 고마워요.', true); loadPosts(false); })
  .catch(function(){ var r = reported(); if(r.indexOf(id) < 0){ r.push(id); ls(A.reported, JSON.stringify(r.slice(-200))); } say('이미 신고한 글이에요.'); fill('board'); });
}
function deletePost(id){
  if(off()) return;
  if(!confirm('이 글을 지울까요?')) return;
  db.doc(C.posts + '/' + id).delete().then(function(){ S.posts = (S.posts || []).filter(function(p){ return p.id !== id; }); fill('board'); }).catch(function(){ say('지우지 못했어요.'); });
}
function banUser(uid, nick){
  if(off()) return;
  if(!S.admin) return;
  if(!confirm(nick + ' 학생의 글쓰기와 순위표 올리기를 막을까요?')) return;
  db.doc('bans/' + uid).set({ nick: nick, at: FV.serverTimestamp() }).then(function(){ say(nick + ' 학생의 글쓰기를 막았어요. 풀려면 순위표·게시판 관리에서 다시 누르세요.', true); }).catch(function(){ say('막지 못했어요.'); });
}
function unbanUser(uid, nick){
  if(off()) return;
  if(!S.admin) return;
  db.doc('bans/' + uid).delete().then(function(){ say(nick + ' 학생의 글쓰기를 다시 풀었어요.', true); }).catch(function(){ say('풀지 못했어요.'); });
}
function deleteRank(id, name){
  if(off()) return;
  if(!S.admin || !confirm(name + ' 기록을 순위표에서 지울까요?')) return;
  db.doc(C.ranks + '/' + id).delete().then(function(){ S.ranks = (S.ranks || []).filter(function(r){ return r.id !== id; }); fill('rank'); }).catch(function(){ say('지우지 못했어요.'); });
}

/* ---------- 화면 ---------- */
function say(m, ok){ S.msg = m; S.msgOk = !!ok; var el = document.getElementById('kgo-msg'); if(el){ el.textContent = m; el.className = 'kgo-msg' + (ok ? ' ok' : ''); el.hidden = !m; } else if(m) toast2(m); return false; }
function busy(b){ S.busy = b; Array.prototype.forEach.call(document.querySelectorAll('[data-kgo-btn]'), function(x){ x.disabled = b; }); }
function ago(ts){
  var t = ts && ts.toMillis ? ts.toMillis() : Date.now(), d = (Date.now() - t) / 1000;
  if(d < 60) return '방금'; if(d < 3600) return Math.floor(d / 60) + '분 전'; if(d < 86400) return Math.floor(d / 3600) + '시간 전';
  var x = new Date(t); return (x.getMonth() + 1) + '월 ' + x.getDate() + '일';
}
function msgBox(){ return '<p id="kgo-msg" class="kgo-msg' + (S.msgOk ? ' ok' : '') + '" role="status"' + (S.msg ? '' : ' hidden') + '>' + esc(S.msg) + '</p>'; }
function offline(){ return S.failed ? '<div class="kgo-card"><p class="kgo-sub">지금은 서버에 연결할 수 없어요. 인터넷이 연결되면 다시 열어 주세요. 문제 풀기는 그대로 할 수 있어요.</p></div>' : ''; }
function btn(label, attrs, cls){ return '<button type="button" data-kgo-btn ' + attrs + ' class="' + (cls || 'kgo-btn') + '"' + (S.busy ? ' disabled' : '') + '>' + label + '</button>'; }

function accountBody(){
  if(!S.ready && !S.failed) return '<p class="kgo-sub kgo-pad">불러오는 중…</p>';
  if(S.failed) return offline();
  var h = '';
  if(S.member){
    h += '<div class="kgo-card"><p class="kgo-big">' + esc(S.nick) + '</p><p class="kgo-sub">로그인되어 있어요. 이 기기에서는 로그아웃하기 전까지 저절로 로그인돼요.</p>' +
      '<ul class="kgo-list"><li>하트를 10개까지 모을 수 있어요(5분마다 1개씩 채워져요).</li><li>문제를 풀 때마다 기록이 계정에 저장되고 순위표가 저절로 바뀌어요.</li><li>다른 기기에서 로그인해도 기록이 이어져요.</li></ul>' +
      (S.banned ? '<p class="kgo-warn">선생님이 글쓰기와 순위표 올리기를 막아 두었어요.</p>' : '') +
      btn('로그아웃', 'data-kgo="logout"', 'kgo-btn ghost') + '</div>';
    h += '<p class="kgo-lbl">비밀번호 바꾸기</p><div class="kgo-card">' +
      '<input id="kgo-old" type="password" autocomplete="current-password" placeholder="지금 비밀번호" class="kgo-in">' +
      '<input id="kgo-pw" type="password" autocomplete="new-password" placeholder="새 비밀번호 (6자 이상)" class="kgo-in">' +
      '<input id="kgo-pw2" type="password" autocomplete="new-password" placeholder="새 비밀번호 한 번 더" class="kgo-in">' +
      btn('비밀번호 바꾸기', 'data-kgo="chpw"') + '</div>';
    h += '<p class="kgo-lbl">탈퇴</p><div class="kgo-card"><p class="kgo-sub">계정과 기록, 순위표 기록이 모두 지워져요.</p>' +
      '<input id="kgo-del" type="password" autocomplete="current-password" placeholder="지금 비밀번호" class="kgo-in">' +
      btn('탈퇴하기', 'data-kgo="remove"', 'kgo-btn danger') + '</div>';
    if(S.admin) h += '<p class="kgo-lbl">선생님 관리</p><div class="kgo-card"><p class="kgo-sub">비밀번호를 잊은 학생의 닉네임을 비우면 그 학생이 같은 닉네임으로 새로 가입할 수 있어요. 예전 기록은 사라져요.</p>' +
      '<input id="kgo-free" type="text" placeholder="학생 닉네임" class="kgo-in">' + btn('닉네임 비우기', 'data-kgo="free"', 'kgo-btn ghost') + '</div>';
    return h + msgBox();
  }
  var su = S.tab === 'signup';
  h += '<div class="kgo-seg" role="tablist"><button type="button" role="tab" aria-selected="' + !su + '" data-kgo="tab" data-v="login">로그인</button><button type="button" role="tab" aria-selected="' + su + '" data-kgo="tab" data-v="signup">가입하기</button></div>';
  h += '<div class="kgo-card">' +
    '<input id="kgo-nick" type="text" autocomplete="username" maxlength="10" placeholder="닉네임 (한글·영문·숫자 2~10자)" class="kgo-in">' +
    '<input id="kgo-pw" type="password" autocomplete="' + (su ? 'new-password' : 'current-password') + '" placeholder="비밀번호' + (su ? ' (6자 이상)' : '') + '" class="kgo-in">' +
    (su ? '<input id="kgo-pw2" type="password" autocomplete="new-password" placeholder="비밀번호 한 번 더" class="kgo-in">' : '') +
    btn(su ? '가입하기' : '로그인', 'data-kgo="' + (su ? 'signup' : 'login') + '"', 'kgo-btn pri') + '</div>';
  h += msgBox();
  h += '<div class="kgo-card kgo-note"><b>가입하면 좋은 점</b><ul class="kgo-list"><li>하트를 10개까지 모을 수 있어요.</li><li>한 번 로그인하면 이 기기에서 저절로 로그인돼요.</li><li>문제를 풀 때마다 순위표에 저절로 기록돼요.</li><li>게시판에 글을 쓸 수 있어요.</li></ul>' +
    '<b>꼭 지켜 주세요</b><ul class="kgo-list"><li>닉네임과 비밀번호만 받아요. 실명이나 학교 이름은 닉네임으로 쓰지 마세요.</li><li>비밀번호는 찾을 수 없으니 잘 기억해 두세요. 잊으면 선생님께 말해 새로 가입해야 해요.</li><li>다른 친구와 함께 쓰는 기기라면 다 쓴 뒤에 로그아웃해 주세요.</li></ul></div>';
  if(S.user && S.user.isAnonymous && lg(A.gname, '')) h += '<p class="kgo-sub kgo-pad">가입하거나 로그인하면 손님 이름 \'' + esc(lg(A.gname, '')) + '\'은 순위표에서 내려가요.</p>';
  return h;
}
function rankBody(){
  var h = offline(); if(S.failed) return h;
  if(S.member) h += '<p class="kgo-sub kgo-pad">' + (S.banned ? '선생님이 순위표 올리기를 막아 두었어요.' : esc(S.nick) + ' 님의 기록은 문제를 풀 때마다 저절로 올라가요.') + '</p>';
  else {
    var g = lg(A.gname, '');
    h += '<div class="kgo-card">' + (g && S.user && S.user.isAnonymous ?
      '<p class="kgo-sub">\'' + esc(g) + '\' 이름으로 올라가 있어요. 이 기기에서 문제를 풀면 기록이 저절로 바뀌어요.</p><div class="kgo-row"><input id="kgo-gname" type="text" maxlength="10" value="' + esc(g) + '" class="kgo-in" aria-label="순위표 이름">' + btn('이름 바꾸기', 'data-kgo="guest"') + '</div>' + btn('순위표에서 내리기', 'data-kgo="guest-off"', 'kgo-btn ghost') :
      '<p class="kgo-sub">로그인하지 않아도 이름을 적어 순위표에 올릴 수 있어요. 이름 옆에 \'손님\'이 붙어요.</p><div class="kgo-row"><input id="kgo-gname" type="text" maxlength="10" placeholder="이름 (2~10자)" class="kgo-in" aria-label="순위표 이름">' + btn('올리기', 'data-kgo="guest"', 'kgo-btn pri') + '</div>' +
      '<p class="kgo-sub kgo-small">실명 대신 별명을 써 주세요. <a data-kgo="open" data-v="account" role="button" tabindex="0" class="kgo-link">가입·로그인</a>하면 저절로 기록되고 하트도 10개가 돼요.</p>') + '</div>';
  }
  h += msgBox();
  h += '<div class="kgo-card kgo-tbl" id="kgo-rank">' + rankList() + '</div>';
  h += '<div class="kgo-pad">' + btn('새로고침', 'data-kgo="rank-reload"', 'kgo-btn ghost') + '</div>';
  return h;
}
function rankList(){
  if(S.ranksErr) return '<p class="kgo-sub">' + esc(S.ranksErr) + '</p>';
  if(!S.ranks) return '<p class="kgo-sub">순위표를 불러오는 중…</p>';
  if(!S.ranks.length) return '<p class="kgo-sub">아직 순위표에 오른 사람이 없어요. 첫 번째로 올라가 보세요!</p>';
  var me = S.user ? S.user.uid : '';
  var h = '<div class="kgo-r kgo-head"><span>순위</span><span>이름</span><span>XP</span><span>연속</span></div>';
  S.ranks.forEach(function(r, i){
    h += '<div class="kgo-r' + (r.id === me ? ' me' : '') + '"><span class="kgo-no">' + (i + 1) + '</span><span class="kgo-nm">' + (r.id === me && window.V2Avatar && V2Avatar.hasSaved() ? '<span class="kgd-face">' + V2Avatar.thumbHTML(26, 'joy') + '</span>' : '') + esc(r.name) + (r.guest ? ' <i class="kgo-tag">손님</i>' : '') +
      (S.admin ? ' <button type="button" class="kgo-mini" data-kgo="rank-del" data-id="' + esc(r.id) + '" data-n="' + esc(r.name) + '">지우기</button>' : '') + '</span><span>' + (r.xp || 0).toLocaleString('ko-KR') + '</span><span>' + (r.streak || 0) + '일</span></div>';
  });
  if(me && !S.ranks.some(function(r){ return r.id === me; }) && (S.member || lg(A.gname, ''))) h += '<p class="kgo-sub kgo-small">내 기록은 30위 안에 들면 여기에 보여요.</p>';
  return h;
}
function boardBody(){
  var h = offline(); if(S.failed) return h;
  h += '<div class="kgo-card kgo-note"><p class="kgo-sub">문법 공부 이야기, 앱에 바라는 점을 자유롭게 써 주세요. 실명, 전화번호, 학교, 사는 곳은 쓰지 마세요. 욕설이나 친구를 놀리는 글은 선생님이 지우고 글쓰기를 막을 수 있어요.</p></div>';
  if(S.member && !S.banned) h += '<div class="kgo-card"><textarea id="kgo-text" maxlength="300" rows="3" class="kgo-in kgo-ta" placeholder="글을 적어 주세요 (300자까지)"></textarea><div class="kgo-row kgo-between"><span id="kgo-count" class="kgo-sub kgo-small">0 / 300</span>' + btn('올리기', 'data-kgo="post"', 'kgo-btn pri') + '</div></div>';
  else if(S.member) h += '<p class="kgo-warn kgo-pad">선생님이 글쓰기를 막아 두었어요.</p>';
  else h += '<div class="kgo-card"><p class="kgo-sub">글쓰기와 신고는 가입한 사람만 할 수 있어요. 읽기는 누구나 할 수 있어요.</p>' + '<a data-kgo="open" data-v="account" role="button" tabindex="0" class="kgo-btn pri" style="margin-top:10px">가입·로그인</a></div>';
  h += msgBox();
  h += '<div id="kgo-posts">' + postList() + '</div>';
  return h;
}
function postList(){
  if(S.postsErr) return '<p class="kgo-sub kgo-pad">' + esc(S.postsErr) + '</p>';
  if(!S.posts) return '<p class="kgo-sub kgo-pad">글을 불러오는 중…</p>';
  var rep = reported(), me = S.uid, h = '';
  var list = S.posts.filter(function(p){ return S.admin || (p.reports || 0) < 3 || p.uid === me; });
  if(!list.length) return '<p class="kgo-sub kgo-pad">아직 글이 없어요. 첫 글을 남겨 보세요!</p>';
  list.forEach(function(p){
    var mine = me && p.uid === me, hid = (p.reports || 0) >= 3;
    h += '<div class="kgo-card kgo-post' + (hid ? ' hid' : '') + '"><div class="kgo-row kgo-between"><b>' + esc(p.nick) + '</b><span class="kgo-sub kgo-small">' + ago(p.createdAt) + '</span></div>' +
      (hid ? '<p class="kgo-warn kgo-small">신고가 ' + p.reports + '번 쌓여 다른 사람에게는 가려진 글이에요.</p>' : '') +
      '<p class="kgo-text">' + esc(p.text) + '</p><div class="kgo-row kgo-end">' +
      (mine || S.admin ? '<button type="button" class="kgo-mini" data-kgo="post-del" data-id="' + esc(p.id) + '">지우기</button>' : '') +
      (S.member && !mine ? '<button type="button" class="kgo-mini" data-kgo="report" data-id="' + esc(p.id) + '"' + (rep.indexOf(p.id) >= 0 ? ' disabled>신고함' : '>신고') + '</button>' : '') +
      (S.admin && !mine ? '<button type="button" class="kgo-mini" data-kgo="ban" data-uid="' + esc(p.uid) + '" data-n="' + esc(p.nick) + '">글쓰기 막기</button><button type="button" class="kgo-mini" data-kgo="unban" data-uid="' + esc(p.uid) + '" data-n="' + esc(p.nick) + '">막기 풀기</button>' : '') +
      '</div></div>';
  });
  if(S.more) h += '<div class="kgo-pad"><button type="button" class="kgo-btn ghost" data-kgo="more">글 더 보기</button></div>';
  return h;
}
var PAGES = { account: ['계정', accountBody], rank: ['순위표', rankBody], board: ['사용자 게시판', boardBody] };
function fill(p){
  if(curPage() !== p) return;
  if(p === 'rank'){ var r = document.getElementById('kgo-rank'); if(r){ r.innerHTML = rankList(); return; } }
  if(p === 'board'){ var b = document.getElementById('kgo-posts'); if(b){ b.innerHTML = postList(); return; } }
  renderOv();
}

/* ---------- 앱 화면에 끼워 넣기 (skin.js를 고치지 않음) ---------- */
var GEAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
var CHEV = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
function sRow(t, sub, page){ return '<div class="kgo-srow"><span><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><button type="button" data-kgo="open" data-v="' + page + '">열기' + CHEV + '</button></div>'; }
function settingsHTML(){
  var acc = S.member ? sRow(esc(S.nick || '내 계정'), '로그인됨 · 하트 10개 · 기록이 계정에 저장돼요', 'account') : sRow('가입·로그인', '가입하면 하트 10개, 자동 로그인, 순위표 자동 기록', 'account');
  return '<div class="kgo-sg"><p class="sk-lbl" style="padding:14px 22px 5px">계정</p><div class="sk-card" style="margin:0 18px;border-radius:20px;padding:4px 0">' + acc + '</div>' +
    '<p class="sk-lbl" style="padding:14px 22px 5px">함께하기</p><div class="sk-card" style="margin:0 18px;border-radius:20px;padding:4px 0">' + [sRow('순위표', 'XP가 많은 순서예요', 'rank'), sRow('사용자 게시판', '가입한 사람이 글을 쓸 수 있어요', 'board')].concat(ROWS.map(function(r){ return sRow(r.title, r.sub, r.page); })).join('<div style="height:1px;background:#F0F1F5;margin:0 16px"></div>') + '</div></div>';
}
function inject(){
  var box = document.getElementById('sk'); if(!box) return;
  var k = skin(), page = k && k.SK ? k.SK.page : null;
  var nav = box.querySelector('.sk-tabs');
  /* 앱이 아래 탭에 '설정'을 이미 두었으면(디자인 쪽, Nam 12-25) 새로 붙이지 않는다 */
  if(nav && !nav.querySelector('[data-kgo-tab]') && !nav.querySelector('[data-to="settings"],[data-p="settings"]')){
    nav.insertAdjacentHTML('beforeend', '<a data-sk="page" data-p="settings" data-kgo-tab role="button" tabindex="0"' + (page === 'settings' ? ' class="sk-on" aria-current="page"' : '') + '>' + GEAR + '<span>설정</span></a>');
    nav.classList.add('kgo-6');
  }
  if(page === 'settings' && !box.querySelector('.kgo-sg')){
    var ph = box.querySelector('.sk-ph'); var head = ph && ph.firstElementChild;
    if(head) head.insertAdjacentHTML('afterend', settingsHTML());
  }
  /* 로그아웃은 설정 맨 아래(Nam 12-25 "로그아웃은 설정 탭의 맨 아래에 넣기") */
  if(page === 'settings'){
    var ph2 = box.querySelector('.sk-ph'), lo = box.querySelector('.kgo-logout');
    var want = S.member ? (S.nick || '') : null;
    if(lo && (want === null || lo.getAttribute('data-n') !== want)){ lo.remove(); lo = null; }
    if(!lo && want !== null && ph2){
      var html = '<div class="kgo-logout" data-n="' + esc(want) + '"><div class="sk-card" style="margin:14px 18px 0;border-radius:20px;padding:4px 0"><div class="kgo-srow"><span><b>로그아웃</b><small>' + esc(want || '내 계정') + ' 계정으로 로그인되어 있어요</small></span><button type="button" data-kgo="logout" class="kgo-lo">로그아웃</button></div></div></div>';
      var tabsEl = ph2.querySelector('.sk-tabs');
      if(tabsEl && tabsEl.parentNode === ph2) tabsEl.insertAdjacentHTML('beforebegin', html); else ph2.insertAdjacentHTML('beforeend', html);
    }
  }
}
if(window.MutationObserver){ new MutationObserver(function(){ inject(); }).observe(document.body, { childList: true, subtree: true }); }
setInterval(inject, 1500);

window.KGOnline = { member: isMember, open: openPage, close: closePage,
  /* 다른 모듈(대결 등)이 쓰는 연결점 */
  addPage: function(id, title, fn){ PAGES[id] = [title, fn]; },
  addRow: function(r){ ROWS.push(r); },
  ctx: function(){ return { db: db, FV: FV, S: S, NS: NS, esc: esc, say: say, btn: btn, msgBox: msgBox, offline: offline, hasBad: hasBad, ready: READY, renderOv: renderOv, open: openPage, close: closePage, page: curPage }; }
};

/* 순위표 버튼(예전 data-x="rank")은 새 순위표로 */
document.addEventListener('click', function(e){
  var t = e.target && e.target.closest ? e.target.closest('[data-x="rank"]') : null;
  if(!t) return;
  e.preventDefault(); e.stopImmediatePropagation(); openPage('rank');
}, true);
document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && OV.page){ e.preventDefault(); closePage(); } });

document.addEventListener('click', function(e){
  var t = e.target && e.target.closest ? e.target.closest('[data-kgo]') : null;
  if(!t || t.disabled) return;
  var a = t.getAttribute('data-kgo'), v = function(id){ var el = document.getElementById(id); return el ? el.value : ''; };
  switch(a){
    case 'tab': S.tab = t.getAttribute('data-v'); S.msg = ''; renderOv(); break;
    case 'open': e.preventDefault(); openPage(t.getAttribute('data-v')); break;
    case 'back': closePage(); break;
    case 'login': login(v('kgo-nick'), v('kgo-pw')); break;
    case 'signup': signup(v('kgo-nick'), v('kgo-pw'), v('kgo-pw2')); break;
    case 'logout': logout(); break;
    case 'chpw': changePw(v('kgo-old'), v('kgo-pw'), v('kgo-pw2')); break;
    case 'remove': removeAccount(v('kgo-del')); break;
    case 'free': adminFree(v('kgo-free')); break;
    case 'guest': guestRegister(v('kgo-gname')); break;
    case 'guest-off': guestRemove(); break;
    case 'rank-reload': loadRanks(true); break;
    case 'rank-del': deleteRank(t.getAttribute('data-id'), t.getAttribute('data-n')); break;
    case 'post': writePost(v('kgo-text')); break;
    case 'post-del': deletePost(t.getAttribute('data-id')); break;
    case 'report': reportPost(t.getAttribute('data-id')); break;
    case 'ban': banUser(t.getAttribute('data-uid'), t.getAttribute('data-n')); break;
    case 'unban': unbanUser(t.getAttribute('data-uid'), t.getAttribute('data-n')); break;
    case 'more': loadPosts(true); break;
  }
});
document.addEventListener('input', function(e){
  if(e.target && e.target.id === 'kgo-text'){ var c = document.getElementById('kgo-count'); if(c) c.textContent = e.target.value.length + ' / 300'; }
});
document.addEventListener('keydown', function(e){
  if(e.key !== 'Enter' || !e.target || !e.target.id) return;
  var id = e.target.id;
  if(id === 'kgo-pw' || id === 'kgo-pw2' || id === 'kgo-nick'){ var b = document.querySelector('[data-kgo="login"],[data-kgo="signup"]'); if(b){ e.preventDefault(); b.click(); } }
  if(id === 'kgo-gname'){ var g = document.querySelector('[data-kgo="guest"]'); if(g){ e.preventDefault(); g.click(); } }
});

/* 한 판 끝날 때: 기록 저장, 순위표 갱신 */
if(typeof window.finishRun === 'function'){
  var fr = window.finishRun;
  window.finishRun = function(){
    var r = fr.apply(this, arguments);
    try{
      if(S.member){ syncSoon(2500); setTimeout(pushRank, 3000); }
      else if(S.user && S.user.isAnonymous && lg(A.gname, '')) setTimeout(pushRank, 3000);
      else if(window.run && run.reason === 'done'){
        var day = new Date().toDateString();
        if(lg(A.guestTip, '') !== day){ ls(A.guestTip, day); setTimeout(function(){ toast2('설정에서 가입하거나 이름을 적으면 순위표에 기록돼요'); }, 1800); }
      }
    }catch(e){}
    return r;
  };
}
})();
