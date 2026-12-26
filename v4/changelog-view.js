/* 변경 기록 탭(Nam 12-26 13:33) — 데이터는 changelog.js(window.KG_CHANGELOG)만 바꾸면 갱신된다.
   읽기 전용: 저장소(localStorage·서버)를 읽거나 쓰지 않는다. 정렬·필터·검색은 화면이 떠 있는 동안만 기억한다.
   데이터가 커서 탭을 처음 열 때 script 태그로 불러온다. 학생 배포판에 넣을지는 따로 정한다. */
(function(){
'use strict';
var SRC = 'changelog.js?v=1226chg1', REPO = 'https://github.com/NSw9871/korean-grammar/commit/';
var U = { sort: 'new', f: 'all', q: '', more: false }, state = 0, over = null, opener = null, held = [], comp = false; /* state 0 전, 1 불러오는 중, 2 됨, 3 실패 */
var BAD = { app: '#13734F', v2: '#1F5FA8', v2check: '#33407F', v3: '#6B3FB5', v4: '#4B3BC9', beta: '#8A4B0F', design: '#4F5566' };
function D(){ return window.KG_CHANGELOG || null; }
function E(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function T(s){ return E(s).replace(/`([^`]+)`/g, '<code>$1</code>'); }
function plain(s){ return String(s || '').replace(/`/g, ''); }
function load(){
  if(D()){ state = 2; return; } if(state === 1) return; state = 1;
  var s = document.createElement('script'); s.src = SRC;
  s.onload = function(){ state = D() ? 2 : 3; paint(); }; s.onerror = function(){ s.remove(); state = 3; paint(); };
  document.head.appendChild(s);
}
function reviews(){ return D().reviews.map(function(r){ return { id: r.id, day: r.day, date: r.date, app: r.app, appLabel: r.appLabel, title: r.round, summary: r.result, detail: ['검수 대상: ' + r.target], commits: [], review: r.result, who: '제미나이', docs: r.doc && r.doc !== '—' ? [r.doc] : [], source: 'gemini' }; }); }
function set(k){ var d = D(); if(k === 'reviews') return reviews(); return d.milestones.filter(function(m){ return k === 'all' || (k.indexOf('src:') === 0 ? m.source === k.slice(4) : m.app === k); }); }
function hay(m){ return m._h || (m._h = plain([m.title, m.summary, m.detail.join(' '), m.commits.join(' '), m.who, m.review, m.date, m.appLabel].join(' ')).toLowerCase()); }
function list(){
  var a = set(U.f), q = U.q.trim().toLowerCase(); if(q) a = a.filter(function(m){ return hay(m).indexOf(q) >= 0; });
  a = a.map(function(m, i){ return [m, i]; }).sort(function(x, y){ return x[0].day < y[0].day ? -1 : x[0].day > y[0].day ? 1 : (x[0].date.slice(11) || '99') < (y[0].date.slice(11) || '99') ? -1 : (x[0].date.slice(11) || '99') > (y[0].date.slice(11) || '99') ? 1 : x[1] - y[1]; }).map(function(p){ return p[0]; });
  return U.sort === 'new' ? a.reverse() : a;
}
function dayTx(d){ var p = d.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일 (' + '일월화수목금토'.charAt(new Date(Date.UTC(+p[0], p[1] - 1, +p[2])).getUTCDay()) + ')'; }
function badge(m){ return '<span class="kcl-b" style="background:' + (BAD[m.app] || '#4F5566') + '">' + E(m.appLabel.replace('본앱·공개웹', '본앱').replace('4차 베타(v4)', '4차 베타')) + '</span>'; }
function body(){
  if(state === 3) return '<div class="kcl-empty"><p>변경 기록을 불러오지 못했어요.</p><button type="button" data-kcl="retry">다시 불러오기</button></div>';
  if(state !== 2) return '<p class="kcl-empty">불러오는 중이에요.</p>';
  var a = list(), h = '', day = ''; if(!a.length) return '<p class="kcl-empty">찾는 기록이 없어요.</p>';
  a.forEach(function(m){
    if(m.day !== day){ if(day) h += '</div>'; day = m.day; h += '<h2 class="kcl-day">' + dayTx(day) + '</h2><div class="kcl-list">'; }
    h += '<button type="button" class="kcl-card" data-kcl="open" data-id="' + m.id + '" aria-haspopup="dialog"><span class="kcl-meta">' + badge(m) + '<span>' + (m.date.slice(11) || '시각 없음') + '</span>' + (m.commits.length ? '<span class="kcl-n">커밋 ' + m.commits.length + '</span>' : '') + '</span><b>' + T(m.title) + '</b><span class="kcl-sum">' + T(m.summary) + '</span></button>';
  });
  return h + '</div>';
}
function chips(){ return D() ? D().filters.map(function(f){ return '<button type="button" data-kcl="f" data-v="' + f.key + '" aria-pressed="' + (U.f === f.key) + '">' + E(f.label) + ' ' + set(f.key).length + '</button>'; }).join('') : ''; }
function sub(){ return D() ? dayTx(D().since).replace(/ \(.*/, '') + '부터 ' + dayTx(D().until).replace(/ \(.*/, '') + '까지 · ' + D().milestones.length + '개 항목 · 커밋 ' + D().commits.length + '건' : '앱이 달라진 과정을 모았어요'; }
/* skin.js가 화면을 그릴 때 부른다 */
function html(){
  load();
  return '<div id="kcl"><div class="kcl-head"><h1>변경 기록</h1><button type="button" class="kcl-sort" data-kcl="sort">' + sortTx() + '</button></div><p class="kcl-sub">' + sub() + '</p>' +
    '<div class="kcl-stick"><input id="kcl-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="낱말이나 커밋 번호로 찾기" aria-label="변경 기록 찾기" value="' + E(U.q) + '"><div class="kcl-chips" role="group" aria-label="앱별로 보기">' + chips() + '</div></div>' +
    '<div class="kcl-body" aria-live="off">' + body() + '</div></div>';
}
function sortTx(){ return U.sort === 'new' ? '최신순' : '처음부터'; }
function paint(all){
  var r = document.getElementById('kcl'); if(!r) return;
  r.querySelector('.kcl-body').innerHTML = body(); r.querySelector('.kcl-sub').textContent = sub(); r.querySelector('.kcl-sort').textContent = sortTx();
  var c = r.querySelector('.kcl-chips'); if(!c.children.length) c.innerHTML = chips();
  else Array.prototype.forEach.call(c.children, function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === U.f)); });
}
function toList(){ var s = document.querySelector('#kcl .kcl-stick'), b = document.querySelector('#kcl .kcl-body'); if(s && b){ var y = b.getBoundingClientRect().top + window.scrollY - s.offsetHeight - 8; if(window.scrollY > y) window.scrollTo(0, Math.max(0, y)); } }
/* 세부 내용 */
function sheet(id){
  var m = D().milestones.concat(reviews()).filter(function(x){ return x.id === id; })[0]; if(!m) return;
  shut(true); opener = '[data-kcl="open"][data-id="' + id + '"]'; U.more = false;
  over = document.createElement('div'); over.id = 'kcl-ov';
  var cs = m.commits.map(function(s){ var c = D().commits.filter(function(x){ return x.sha === s; })[0]; return '<a href="' + REPO + s + '" target="_blank" rel="noopener noreferrer"><code>' + s + '</code><span>' + (c ? E(c.date.slice(5)) + ' · ' + T(c.msg) : '') + '</span></a>'; });
  over.innerHTML = '<div class="kcl-sheet" role="dialog" aria-modal="true" aria-labelledby="kcl-t" tabindex="-1"><div class="kcl-top"><span class="kcl-meta">' + badge(m) + '<span>' + dayTx(m.day) + ' ' + m.date.slice(11) + '</span></span><button type="button" data-kcl="close" aria-label="닫기">✕</button></div><div class="kcl-in"><h2 id="kcl-t">' + T(m.title) + '</h2><p>' + T(m.summary) + '</p>' +
    (m.detail.length ? '<h3>세부 내용</h3><ul>' + m.detail.map(function(t){ return '<li>' + T(t) + '</li>'; }).join('') + '</ul>' : '') +
    (m.review && m.source !== 'gemini' ? '<h3>검수</h3><p>' + T(m.review) + '</p>' : m.id.charAt(0) === 'C' && m.review ? '<h3>검수</h3><p>' + T(m.review) + '</p>' : '') + '<h3>작업한 이</h3><p>' + T(m.who) + '</p>' +
    (cs.length ? '<h3>관련 커밋 ' + cs.length + '건</h3><div class="kcl-cs">' + cs.slice(0, 4).join('') + (cs.length > 4 ? '<div class="kcl-rest" hidden>' + cs.slice(4).join('') + '</div><button type="button" data-kcl="more" aria-expanded="false">커밋 ' + (cs.length - 4) + '건 더 보기</button>' : '') + '</div>' : '') +
    (m.docs.length ? '<h3>관련 문서</h3><ul>' + m.docs.map(function(t){ return '<li>' + T(t.split('/').filter(Boolean).pop()) + '</li>'; }).join('') + '</ul>' : '') + '</div></div>';
  document.body.appendChild(over); document.documentElement.classList.add('kcl-lock');
  held = Array.prototype.filter.call(document.body.children, function(x){ return x !== over && !x.inert && !/^(SCRIPT|STYLE|LINK)$/.test(x.tagName); }); held.forEach(function(x){ x.inert = true; });
  over.querySelector('[data-kcl="close"]').focus({ preventScroll: true });
}
function shut(quiet){
  if(!over) return; over.remove(); over = null; held.forEach(function(x){ x.inert = false; }); held = []; document.documentElement.classList.remove('kcl-lock');
  if(!quiet){ var b = document.querySelector(opener); if(b) b.focus({ preventScroll: true }); }
}
document.addEventListener('click', function(ev){
  if(over && ev.target === over) return shut();
  var b = ev.target.closest && ev.target.closest('[data-kcl]'); if(!b) return; var a = b.getAttribute('data-kcl');
  if(a === 'open') sheet(b.getAttribute('data-id'));
  else if(a === 'close') shut();
  else if(a === 'more'){ var r = over.querySelector('.kcl-rest'); r.hidden = false; b.remove(); r.querySelector('a').focus({ preventScroll: true }); }
  else if(a === 'sort'){ U.sort = U.sort === 'new' ? 'old' : 'new'; paint(); toList(); }
  else if(a === 'f'){ U.f = b.getAttribute('data-v'); paint(); toList(); }
  else if(a === 'retry'){ state = 0; load(); paint(); }
});
/* 앱의 숫자·엔터 단축키보다 먼저 받는다 */
window.addEventListener('keydown', function(ev){
  if(over){
    if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); shut(); return; }
    if(ev.key === 'Tab'){ var f = over.querySelectorAll('button,.kcl-cs>a,.kcl-rest:not([hidden])>a'), l = f[f.length - 1]; if(ev.shiftKey && document.activeElement === f[0]){ ev.preventDefault(); l.focus(); } else if(!ev.shiftKey && document.activeElement === l){ ev.preventDefault(); f[0].focus(); } }
    ev.stopPropagation();
  } else if(ev.target && ev.target.id === 'kcl-q') ev.stopPropagation();
}, true);
/* 한글은 조합이 끝난 뒤에 찾는다 */
function find(el){ if(U.q === el.value) return; U.q = el.value; paint(); toList(); }
document.addEventListener('compositionstart', function(ev){ if(ev.target.id === 'kcl-q') comp = true; });
document.addEventListener('compositionend', function(ev){ if(ev.target.id === 'kcl-q'){ comp = false; find(ev.target); } });
document.addEventListener('input', function(ev){ if(ev.target.id === 'kcl-q' && !comp && !ev.isComposing) find(ev.target); });
window.KGChanges = { html: html };
}());
