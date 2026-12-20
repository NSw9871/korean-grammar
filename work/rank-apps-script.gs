/**
 * 고등 국어 문법 — 실시간 순위표 (Google Apps Script 웹 앱)
 *
 * 스프레드시트: https://docs.google.com/spreadsheets/d/1RQ0a8bIaWpRpdLLZhO389jaHtwt3zRwwwKXJTELLo44/edit
 * 시트 탭: 순위표
 *   A:닉네임 | B:PIN해시(4자리) | C:XP | D:완료단계 | E:최고연속 | F:갱신시각
 *
 * - doGet  ?action=rank(기본)  : TOP 20 + 총 참여자 수 + 요청한 nick의 순위 (JSON, callback 있으면 JSONP)
 * - doGet  ?action=submit&...   : 점수 등록/갱신 (JSONP 겸용)
 * - doPost JSON 본문 {nick, pinHash, xp, doneCount, streak} : 점수 등록/갱신
 *
 * 정렬: XP 내림차순 → 완료단계 내림차순 → 갱신시각 오름차순(먼저 달성한 사람이 위)
 * 같은 닉네임으로 다시 올릴 때 PIN해시가 같으면 점수를 갱신하고, 다르면 거절한다.
 */
var SHEET_ID = '1RQ0a8bIaWpRpdLLZhO389jaHtwt3zRwwwKXJTELLo44';
var SHEET_NAME = '순위표';
var TOP_N = 20;
var MAX_ROWS = 5000;
var MAX_XP = 100000;      // 비정상 폭등 방지: 허용 XP 상한
var MAX_DONE = 40;        // 1단계 품사 40단계
var MAX_STREAK = 200;     // 최고 연속 정답 상한
var MAX_XP_JUMP = 5000;   // 한 번의 갱신에서 오를 수 있는 XP 폭
var MAX_DONE_JUMP = 20;   // 한 번의 갱신에서 늘릴 수 있는 완료 단계 수
var NICK_TAKEN_MSG = '이미 사용 중인 닉네임이거나 PIN이 달라요';

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action === 'submit' || p.action === 'update') {
      return handleSubmit(p, true, e);
    }
    return handleRank(p, e);
  } catch (err) {
    return respond({ ok: false, error: 'server_error', message: '서버 오류가 났어요. 잠시 뒤 다시 시도해 주세요.' }, e, true);
  }
}

function doPost(e) {
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      try { body = JSON.parse(e.postData.contents); } catch (_) { body = {}; }
    }
    return handleSubmit(body || {}, false, e);
  } catch (err) {
    return respond({ ok: false, error: 'server_error', message: '서버 오류가 났어요. 잠시 뒤 다시 시도해 주세요.' }, null, false);
  }
}

/* ---------------- 조회 ---------------- */
function handleRank(p, e) {
  var sh = getSheet_();
  var rows = readRows_(sh);
  rows.sort(compareRows_);
  for (var i = 0; i < rows.length; i++) rows[i].rank = i + 1;
  var top = rows.slice(0, TOP_N).map(publicRow_);
  var want = cleanNick(p.nick);
  var me = null;
  if (want) {
    var key = want.toLowerCase();
    for (var j = 0; j < rows.length; j++) {
      if (rows[j].nickKey === key) { me = publicRow_(rows[j]); break; }
    }
  }
  return respond({ ok: true, top: top, total: rows.length, me: me, serverTime: isoKst_(new Date()) }, e, true);
}

/* ---------------- 등록·갱신 ---------------- */
function handleSubmit(input, isGet, e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lock.waitLock(30000);
    locked = true;
  } catch (err) {
    return respond(err_('busy', '지금 접속이 많아요. 잠시 뒤 다시 시도해 주세요.'), e, isGet);
  }
  try {
    var nick = cleanNick(input.nick);
    if (!nick) return respond(err_('bad_nick', '닉네임은 2~12자의 한글·영문·숫자로 써 주세요.'), e, isGet);
    var pinHash = String(input.pinHash == null ? '' : input.pinHash).trim().toLowerCase();
    if (!/^[0-9a-f]{8,64}$/.test(pinHash)) return respond(err_('bad_pin', '4자리 숫자 PIN을 확인해 주세요.'), e, isGet);
    var xp = toIntStrict(input.xp);
    var doneCount = toIntStrict(input.doneCount);
    var streak = toIntStrict(input.streak);
    if (xp === null || xp < 0 || xp > MAX_XP) return respond(err_('bad_xp', 'XP 값이 올바르지 않아요.'), e, isGet);
    if (doneCount === null || doneCount < 0 || doneCount > MAX_DONE) return respond(err_('bad_done', '완료 단계 값이 올바르지 않아요.'), e, isGet);
    if (streak === null || streak < 0 || streak > MAX_STREAK) return respond(err_('bad_streak', '연속 정답 값이 올바르지 않아요.'), e, isGet);

    var sh = getSheet_();
    var rows = readRows_(sh);
    var nickKey = nick.toLowerCase();
    var existing = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].nickKey === nickKey) { existing = rows[i]; break; }
    }
    var now = new Date();
    if (existing) {
      if (existing.pinHash !== pinHash) {
        return respond(err_('nick_taken', NICK_TAKEN_MSG), e, isGet);
      }
      if (xp - existing.xp > MAX_XP_JUMP || doneCount - existing.doneCount > MAX_DONE_JUMP) {
        return respond(err_('too_fast', '점수가 갑자기 너무 많이 올랐어요. 화면을 새로고침한 뒤 다시 시도해 주세요.'), e, isGet);
      }
      var newXp = Math.max(existing.xp, xp);
      var newDone = Math.max(existing.doneCount, doneCount);
      var newStreak = Math.max(existing.streak, streak);
      if (newXp !== existing.xp || newDone !== existing.doneCount || newStreak !== existing.streak) {
        sh.getRange(existing.row, 3, 1, 4).setValues([[newXp, newDone, newStreak, timeCell_(now)]]);
      }
      rows = readRows_(sh);
    } else {
      if (rows.length >= MAX_ROWS) return respond(err_('full', '순위표가 가득 찼어요.'), e, isGet);
      sh.appendRow([nick, pinHash, xp, doneCount, streak, timeCell_(now)]);
      rows = readRows_(sh);
    }

    rows.sort(compareRows_);
    var me = null;
    for (var k = 0; k < rows.length; k++) {
      rows[k].rank = k + 1;
      if (rows[k].nickKey === nickKey) me = publicRow_(rows[k]);
    }
    var top = rows.slice(0, TOP_N).map(publicRow_);
    return respond({ ok: true, top: top, total: rows.length, me: me, serverTime: isoKst_(now) }, e, isGet);
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (_) {} }
  }
}

/* ---------------- 시트 읽기·쓰기 도우미 ---------------- */
function getSheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, 6).setValues([['닉네임', 'PIN해시(4자리)', 'XP', '완료단계', '최고연속', '갱신시각']]);
  }
  return sh;
}

function readRows_(sh) {
  var last = sh.getLastRow();
  if (last < 2) return [];
  var vals = sh.getRange(2, 1, last - 1, 6).getValues();
  var out = [];
  for (var i = 0; i < vals.length; i++) {
    var nick = String(vals[i][0] == null ? '' : vals[i][0]).replace(/^\s+|\s+$/g, '').replace(/\s+/g, ' ');
    if (!nick) continue;
    var t = vals[i][5];
    var ts = 0;
    if (t instanceof Date) ts = t.getTime();
    else if (t) ts = parseKst_(String(t));
    out.push({
      row: i + 2,
      nick: nick,
      nickKey: nick.toLowerCase(),
      pinHash: String(vals[i][1] == null ? '' : vals[i][1]).replace(/^\s+|\s+$/g, '').toLowerCase(),
      xp: toInt(vals[i][2]),
      doneCount: toInt(vals[i][3]),
      streak: toInt(vals[i][4]),
      ts: ts,
      updatedAtText: (t instanceof Date) ? timeKst_(t) : String(t == null ? '' : t).replace(/^'/, '')
    });
  }
  return out;
}

function compareRows_(a, b) {
  if (b.xp !== a.xp) return b.xp - a.xp;
  if (b.doneCount !== a.doneCount) return b.doneCount - a.doneCount;
  if (a.ts !== b.ts) return a.ts - b.ts;
  return a.nickKey < b.nickKey ? -1 : (a.nickKey > b.nickKey ? 1 : 0);
}

function publicRow_(r) {
  return { rank: r.rank || 0, nick: r.nick, xp: r.xp, doneCount: r.doneCount, streak: r.streak, updatedAt: r.updatedAtText };
}

/* ---------------- 값 검사·형식 ---------------- */
function cleanNick(v) {
  if (typeof v !== 'string') return null;
  var nick = v.replace(/^\s+|\s+$/g, '').replace(/\s+/g, ' ');
  var len = Array.from(nick).length;
  if (len < 2 || len > 12) return null;
  if (!/^[0-9A-Za-z\uAC00-\uD7A3\u3131-\u318E _.-]+$/.test(nick)) return null;
  return nick;
}

function toIntStrict(v) {
  if (typeof v === 'number') return (isFinite(v) && Math.floor(v) === v) ? v : null;
  if (typeof v === 'string') {
    var s = v.replace(/^\s+|\s+$/g, '');
    if (/^-?\d+$/.test(s)) return parseInt(s, 10);
  }
  return null;
}
function toInt(v) { var n = toIntStrict(v); return n === null ? 0 : n; }

function timeKst_(d) { return Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'); }
/* 시트가 날짜로 자동 변환하지 않도록 앞에 ' 를 붙여 글자로 저장한다(시트 표시에는 ' 가 안 보임) */
function timeCell_(d) { return "'" + timeKst_(d); }
function isoKst_(d) { return Utilities.formatDate(d, 'Asia/Seoul', "yyyy-MM-dd'T'HH:mm:ss+09:00"); }
function parseKst_(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(s);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5], +m[6]);
  var t = Date.parse(s);
  return isNaN(t) ? 0 : t;
}

function err_(code, message) { return { ok: false, error: code, message: message }; }

/* ---------------- 응답 (JSON / JSONP) ---------------- */
function respond(obj, e, isGet) {
  var body = JSON.stringify(obj);
  var cb = isGet && e && e.parameter && e.parameter.callback;
  if (cb && /^[A-Za-z_$][0-9A-Za-z_$.]{0,63}$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body)
    .setMimeType(ContentService.MimeType.JSON);
}
