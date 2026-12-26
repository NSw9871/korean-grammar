/* ============================================================
   미니게임 5종 — 새 캐릭터 디자인 (도토리 로비)
   시안(korean-grammar-game-design)의 화면을 v2의 실제 낱말 묶음(mgpool)과
   수준별 난이도(mgProfile)에 연결했다. index.html의 전역 함수들을 그대로 쓴다.
   ============================================================ */
(function(){
"use strict";
var root = null;
var MOLE_EXTRA = 0.5; /* 두더지가 머무는 시간 +0.5초 (모든 수준) */

/* ---------- 그림 ---------- */
function SQ(mood){ return '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M80 100C112 100 122 62 106 38C94 20 70 24 73 44C76 58 96 56 94 72C92 86 82 90 80 100Z" fill="#b8641f"/><path d="M88 88C104 84 112 62 102 46C96 36 84 38 86 48C88 56 100 60 96 74C94 80 90 84 88 88Z" fill="#e7a35b"/><ellipse cx="54" cy="88" rx="27" ry="24" fill="#d9873b"/><ellipse cx="54" cy="92" rx="16" ry="17" fill="#f7e2bf"/><path d="M32 34L30 12L46 26Z" fill="#d9873b"/><path d="M76 34L80 12L63 26Z" fill="#d9873b"/><path d="M34 30L33 18L42 26Z" fill="#f4b6c2"/><path d="M74 30L77 18L67 26Z" fill="#f4b6c2"/><circle cx="54" cy="50" r="27" fill="#d9873b"/><ellipse cx="54" cy="61" rx="14" ry="10" fill="#f7e2bf"/>' +
  (mood === "happy" ? '<path d="M40 48q5-6 10 0M58 48q5-6 10 0" stroke="#2b1a10" stroke-width="3.2" fill="none" stroke-linecap="round"/>' : '<circle cx="44" cy="48" r="5.5" fill="#2b1a10"/><circle cx="64" cy="48" r="5.5" fill="#2b1a10"/><circle cx="46" cy="46" r="2" fill="#fff"/><circle cx="66" cy="46" r="2" fill="#fff"/>') +
  '<ellipse cx="54" cy="57" rx="3.6" ry="2.6" fill="#5a2d12"/><path d="M49 62q5 5 10 0" stroke="#5a2d12" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="35" cy="59" rx="5" ry="3" fill="#ff8fa3" opacity=".75"/><ellipse cx="73" cy="59" rx="5" ry="3" fill="#ff8fa3" opacity=".75"/><ellipse cx="54" cy="84" rx="8" ry="9" fill="#a8652b"/><path d="M45 80q9-9 18 0q-9 4-18 0Z" fill="#6b3f1a"/><ellipse cx="44" cy="82" rx="5" ry="4" fill="#d9873b"/><ellipse cx="64" cy="82" rx="5" ry="4" fill="#d9873b"/><ellipse cx="42" cy="110" rx="9" ry="5" fill="#b8641f"/><ellipse cx="66" cy="110" rx="9" ry="5" fill="#b8641f"/></svg>'; }
var MOLE = '<svg viewBox="0 0 100 88" aria-hidden="true"><ellipse cx="50" cy="62" rx="36" ry="40" fill="#8a6a5a"/><ellipse cx="50" cy="66" rx="24" ry="22" fill="#c9a892"/><circle cx="38" cy="42" r="4" fill="#2b1a10"/><circle cx="62" cy="42" r="4" fill="#2b1a10"/><circle cx="39" cy="41" r="1.4" fill="#fff"/><circle cx="63" cy="41" r="1.4" fill="#fff"/><ellipse cx="50" cy="52" rx="8" ry="6" fill="#ff7a9a"/><rect x="45" y="58" width="10" height="7" rx="2" fill="#fff"/><ellipse cx="30" cy="54" rx="5" ry="3" fill="#ff9fb3" opacity=".7"/><ellipse cx="70" cy="54" rx="5" ry="3" fill="#ff9fb3" opacity=".7"/></svg>';
var CAT = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 40L22 8L44 28Z" fill="#ff9f43"/><path d="M82 40L78 8L56 28Z" fill="#ff9f43"/><path d="M24 34L26 18L38 28Z" fill="#ffd1b0"/><path d="M76 34L74 18L62 28Z" fill="#ffd1b0"/><ellipse cx="50" cy="56" rx="38" ry="34" fill="#ff9f43"/><path d="M44 24l3 12M56 24l-3 12M50 22v14" stroke="#e07b1c" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="68" rx="18" ry="13" fill="#fff1e0"/><circle cx="36" cy="52" r="5" fill="#2b1a10"/><circle cx="64" cy="52" r="5" fill="#2b1a10"/><circle cx="37.5" cy="50.5" r="1.8" fill="#fff"/><circle cx="65.5" cy="50.5" r="1.8" fill="#fff"/><path d="M46 62h8l-4 4Z" fill="#ff6f8e"/><path d="M50 66q-4 6-9 3M50 66q4 6 9 3" stroke="#2b1a10" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M14 62h18M14 70h18M68 62h18M68 70h18" stroke="#b5641a" stroke-width="2" stroke-linecap="round"/></svg>';
function ACORN(c){ return '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="24" rx="11" ry="13" fill="' + (c || "#c07a35") + '"/><path d="M7 18q13-14 26 0q-13 5-26 0Z" fill="#6b3f1a"/><path d="M20 6v6" stroke="#6b3f1a" stroke-width="3" stroke-linecap="round"/><ellipse cx="15" cy="24" rx="3" ry="5" fill="#fff" opacity=".3"/></svg>'; }
var BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#ffc928" stroke="#d9a000" stroke-width="1.5" stroke-linejoin="round"/></svg>';
function HEART(c){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="' + (c || "#ff5a6e") + '"/></svg>'; }
var FIRE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="#ff7a1f"/><path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1-3 1 1 2 0 2-2z" fill="#ffc928"/></svg>';
var XICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#22303c" stroke-width="3" stroke-linecap="round"/></svg>';
function SPK(on){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#22303c"/>' + (on ? '<path d="M16 8q3 4 0 8M18.5 5.5q5 6.5 0 13" stroke="#22303c" stroke-width="2" fill="none" stroke-linecap="round"/>' : '<path d="M16 9l5 6M21 9l-5 6" stroke="#22303c" stroke-width="2.2" stroke-linecap="round"/>') + '</svg>'; }
function STAR(on){ return '<svg viewBox="0 0 24 24" class="' + (on ? "m2-on" : "") + '" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="' + (on ? "#ffc928" : "#e3e8ee") + '" stroke="' + (on ? "#d9a000" : "#cdd5dd") + '" stroke-width="1.4" stroke-linejoin="round"/></svg>'; }
function ARR(d){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7") + '" stroke="#7438c7" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
var FLAG = '<svg viewBox="0 0 30 32" aria-hidden="true"><path d="M5 2v28" stroke="#5b6b78" stroke-width="3" stroke-linecap="round"/><path d="M6 3h20l-5 6 5 6H6z" fill="#ff5a4e"/></svg>';

/* ---------- 동물 친구 (Nam 12-25: 1차 다람쥐 · 2차 강아지 · 3차 고양이 · 4차 쿼카 · 5차 판다) ----------
   사진이 오면 img/mg/<id>.png · <id>_happy.png 로 넣으면 그림 대신 사진이 나온다(투명 PNG, 512px).
   남학생 달리기 선수는 img/mg/boy_run.png · boy_happy.png. 사진이 없으면 지금 있는 하준 얼굴 그림을 쓴다.
   동물 다섯은 Nam이 고른 카드 그림(img/mg/<id>.webp)을 쓴다. 아래 SVG는 예비용. */
function FACE(o, mood){
  var ec = o.ec || "#2b1a10", sc = o.sc || "#fff";
  var eyes = mood === "happy" ? '<path d="M33 52q5-6 10 0M57 52q5-6 10 0" stroke="' + ec + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
    : '<circle cx="38" cy="52" r="5" fill="' + ec + '"/><circle cx="62" cy="52" r="5" fill="' + ec + '"/><circle cx="39.6" cy="50.4" r="1.8" fill="' + sc + '"/><circle cx="63.6" cy="50.4" r="1.8" fill="' + sc + '"/>';
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' + o.back + '<ellipse cx="50" cy="56" rx="36" ry="33" fill="' + o.fur + '"/>' + (o.mid || "") + eyes + o.front +
    '<ellipse cx="28" cy="66" rx="6" ry="3.5" fill="#ff8fa3" opacity=".7"/><ellipse cx="72" cy="66" rx="6" ry="3.5" fill="#ff8fa3" opacity=".7"/></svg>';
}
var DOG = function(m){ return FACE({ fur: "#e8b778",
  back: '<path d="M16 34C6 44 8 70 20 74C26 62 26 46 30 34Z" fill="#9b6a3c"/><path d="M84 34C94 44 92 70 80 74C74 62 74 46 70 34Z" fill="#9b6a3c"/>',
  mid: '<ellipse cx="50" cy="70" rx="17" ry="13" fill="#fff4e4"/>',
  front: '<ellipse cx="50" cy="63" rx="6" ry="4.5" fill="#2b1a10"/><path d="M50 67v4M50 71q-5 5-9 1M50 71q5 5 9 1" stroke="#2b1a10" stroke-width="2.2" fill="none" stroke-linecap="round"/>' + (m === "happy" ? '<path d="M46 74q4 7 8 0Z" fill="#ff6f8e"/>' : '') }, m); };
var QUOKKA = function(m){ return FACE({ fur: "#b98a62",
  back: '<circle cx="22" cy="30" r="12" fill="#b98a62"/><circle cx="78" cy="30" r="12" fill="#b98a62"/><circle cx="22" cy="30" r="6" fill="#e9c3a3"/><circle cx="78" cy="30" r="6" fill="#e9c3a3"/>',
  mid: '<ellipse cx="50" cy="68" rx="20" ry="15" fill="#e2c2a2"/>',
  front: '<ellipse cx="50" cy="61" rx="5" ry="3.6" fill="#3a2414"/><path d="M38 68q12 12 24 0" stroke="#3a2414" stroke-width="2.6" fill="' + (m === "happy" ? "#ff8fa3" : "none") + '" stroke-linecap="round"/>' }, m); };
var PANDA = function(m){ return FACE({ fur: "#ffffff", ec: "#fff", sc: "#2b2b33",
  back: '<circle cx="22" cy="28" r="12" fill="#2b2b33"/><circle cx="78" cy="28" r="12" fill="#2b2b33"/>',
  mid: '<ellipse cx="50" cy="56" rx="36" ry="33" fill="none" stroke="#d9dce6" stroke-width="2"/><ellipse cx="37" cy="52" rx="10" ry="12" fill="#2b2b33" transform="rotate(-20 37 52)"/><ellipse cx="63" cy="52" rx="10" ry="12" fill="#2b2b33" transform="rotate(20 63 52)"/>',
  front: '<ellipse cx="50" cy="64" rx="5" ry="3.6" fill="#2b2b33"/><path d="M50 67q-4 6-8 3M50 67q4 6 8 3" stroke="#2b2b33" stroke-width="2.2" fill="none" stroke-linecap="round"/>' }, m); };
var ANIMALS = [
  { id: "squirrel", name: "다람쥐", art: function(m){ return SQ(m); } },
  { id: "dog", name: "강아지", art: DOG },
  { id: "cat", name: "고양이", art: function(){ return CAT; } },
  { id: "quokka", name: "쿼카", art: QUOKKA },
  { id: "panda", name: "판다", art: PANDA }
];
/* 달리기 게임 이름 — Nam이 정하면 여기 한 곳만 바꾸면 된다 */
var RELAY_TITLE = "숲속 달리기";
var RELAY_STEPS = [4, 6, 8, 10, 12];
function animalOf(d){ return ANIMALS[Math.max(1, Math.min(5, d || 1)) - 1]; }
var MG_VER = "?v=1226n"; /* 그림 캐시 번호 하나로 맞춤 */
var IMG_OK = {};
/* 4차 베타: 없는 png(<id>_happy·boy_run)를 미리 찔러 404가 콘솔에 쌓이던 것을 없앴다. 그림은 모두 webp(img/mg/<id>.webp)로 바로 쓴다. */
/* 동물 그림: Nam이 고른 카드 그림(img/mg/<id>.webp, 12-25). 기쁜 얼굴 그림(<id>_happy.png)이 따로 오면 그것을 쓴다 */
function petPic(a, mood){
  var k = a.id + (mood === "happy" ? "_happy" : "");
  return '<span class="m2-pw' + (mood === "happy" ? " m2-joy" : "") + '"><img class="m2-pic m2-ani" src="img/mg/' + (IMG_OK[k] ? k + ".png" : a.id + ".webp") + MG_VER + '" alt="" onerror="this.parentNode.classList.add(\'m2-noimg\')">' + a.art(mood) + '</span>';
}
/* 행운 쿠키에서 주는 먹이: 동물마다 다른 그림(img/mg/food_<id>.webp). 그림이 없거나 못 불러오면 도토리 */
var FOODS = { squirrel: 1, dog: 1, cat: 1, quokka: 1, panda: 1 };
function foodPic(a){ return a && FOODS[a.id] ? '<img src="img/mg/food_' + a.id + '.webp' + MG_VER + '" alt="" onerror="this.parentNode.classList.add(\'m2-noimg\')">' : ''; }
function food(a, cls){ var im = foodPic(a); return '<span class="m2-food' + (im ? '' : ' m2-noimg') + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + im + ACORN() + '</span>'; }
/* 달리기 상대: 오른쪽으로 달리는 그림(img/mg/<id>_run.webp). 못 불러오면 앉은 그림, 그것도 안 되면 위의 SVG */
function runPic(a, mood){
  return '<span class="m2-pw m2-run' + (mood === "happy" ? " m2-joy" : "") + '"><img class="m2-pic m2-ani" src="img/mg/' + a.id + '_run.webp' + MG_VER + '" alt="" onerror="var b=\'img/mg/' + a.id + '.webp' + MG_VER + '\';if(this.getAttribute(\'src\')!==b){this.src=b;}else{this.parentNode.classList.add(\'m2-noimg\');}">' + a.art(mood) + '</span>';
}
function boyPic(mood){
  var k = mood === "happy" ? "boy_happy" : "boy_run";
  if(IMG_OK[k] || IMG_OK.boy_run) return '<img class="m2-pic" src="img/mg/' + (IMG_OK[k] ? k : "boy_run") + '.png' + MG_VER + '" alt="">';
  return '<img class="m2-pic m2-face" src="img/poses/hajun_' + (mood === "happy" ? "joy" : "talk") + '_face.webp" alt="">';
}
var CLAW = '<svg class="m2-c" viewBox="0 0 54 42" aria-hidden="true"><rect x="17" y="0" width="20" height="12" rx="4" fill="#6d6d7a"/><path d="M20 10L8 26l6 14" stroke="#6d6d7a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 10l12 16-6 14" stroke="#6d6d7a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function DOLL(k, c){
  if(k === 0) return '<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="13" cy="12" r="7" fill="' + c + '"/><circle cx="37" cy="12" r="7" fill="' + c + '"/><circle cx="25" cy="28" r="18" fill="' + c + '"/><ellipse cx="25" cy="33" rx="8" ry="6" fill="#fff" opacity=".6"/><circle cx="19" cy="25" r="2.4" fill="#2b1a10"/><circle cx="31" cy="25" r="2.4" fill="#2b1a10"/><ellipse cx="25" cy="31" rx="3" ry="2" fill="#2b1a10"/></svg>';
  if(k === 1) return '<svg viewBox="0 0 50 50" aria-hidden="true"><ellipse cx="17" cy="10" rx="5" ry="11" fill="' + c + '"/><ellipse cx="33" cy="10" rx="5" ry="11" fill="' + c + '"/><ellipse cx="17" cy="11" rx="2.4" ry="7" fill="#ffb3c6"/><ellipse cx="33" cy="11" rx="2.4" ry="7" fill="#ffb3c6"/><circle cx="25" cy="30" r="17" fill="' + c + '"/><circle cx="19" cy="28" r="2.4" fill="#2b1a10"/><circle cx="31" cy="28" r="2.4" fill="#2b1a10"/><path d="M23 33h4l-2 2Z" fill="#ff6f8e"/></svg>';
  return '<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="28" r="18" fill="' + c + '"/><path d="M22 8q3-6 6 0" stroke="' + c + '" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="19" cy="25" r="2.6" fill="#2b1a10"/><circle cx="31" cy="25" r="2.6" fill="#2b1a10"/><path d="M21 31l4 4 4-4Z" fill="#ff9a1f"/><path d="M7 30q-5 2-2 7M43 30q5 2 2 7" stroke="' + c + '" stroke-width="4" fill="none" stroke-linecap="round"/></svg>';
}
/* 행운 쿠키: Nam이 12-26에 보낸 그림(깨기 전 통 쿠키, 깬 뒤 쪽지 쿠키)을 쓰고, 그림을 못 불러오면 예전 SVG */
function COOKIE(open){ return '<span class="m2-ckw"><img src="img/mg/cookie_' + (open ? "open" : "whole") + ".webp" + MG_VER + '" alt="" onerror="this.parentNode.classList.add(\'m2-noimg\')">' + COOKIE_SVG(open) + "</span>"; }
function COOKIE_SVG(open){ return open
  ? '<svg viewBox="0 0 220 170" aria-hidden="true"><path d="M20 110q10-70 80-60l-6 30-10 10 8 12-6 20q-50 8-66-12Z" fill="#f5c26b" stroke="#d99a37" stroke-width="4"/><path d="M200 110q-10-70-80-60l6 30 10 10-8 12 6 20q50 8 66-12Z" fill="#f5c26b" stroke="#d99a37" stroke-width="4"/><path d="M78 48h64v18H78z" fill="#fff" stroke="#ff9ab2" stroke-width="2"/></svg>'
  : '<svg viewBox="0 0 220 170" aria-hidden="true"><path d="M20 112q20-90 90-80t90 80q-35 30-90 10-55 20-90-10Z" fill="#f5c26b" stroke="#d99a37" stroke-width="4"/><path d="M110 34q-8 40 0 88" stroke="#d99a37" stroke-width="4" fill="none"/><path d="M60 70q10-14 24-16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/></svg>'; }
function inner(svg){ return svg.replace(/<\/?svg[^>]*>/g, ""); }
var MEMART = '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="8" y="14" width="40" height="56" rx="8" fill="#ff9a1f" transform="rotate(-10 28 42)"/><rect x="46" y="12" width="40" height="56" rx="8" fill="#fff" stroke="#ffc928" stroke-width="4" transform="rotate(8 66 40)"/><text x="66" y="46" text-anchor="middle" font-size="16" font-weight="900" fill="#8a5a00" transform="rotate(8 66 40)">짝</text></svg>';
var CLAWART = '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="10" y="4" width="76" height="76" rx="14" fill="#7438c7"/><rect x="18" y="14" width="60" height="50" rx="8" fill="#d8f4ff"/><path d="M48 14v14" stroke="#6d6d7a" stroke-width="3"/><path d="M42 30l-6 8M54 30l6 8" stroke="#6d6d7a" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="54" r="9" fill="#ff9ab2"/><circle cx="58" cy="54" r="9" fill="#ffd54a"/><rect x="40" y="68" width="16" height="8" rx="3" fill="#ff5a4e"/></svg>';
var MOLEART = '<svg viewBox="0 0 96 84" aria-hidden="true"><ellipse cx="48" cy="72" rx="40" ry="10" fill="#4a2f1d"/><g transform="translate(18 4) scale(.62)">' + inner(MOLE) + '</g><rect x="56" y="6" width="36" height="22" rx="6" fill="#fff7e6" stroke="#a86b33" stroke-width="3"/><text x="74" y="22" text-anchor="middle" font-size="12" font-weight="900" fill="#22303c">콩!</text></svg>';
var RELAYART = '<svg viewBox="0 0 96 84" aria-hidden="true"><g transform="translate(0 18) scale(.42)">' + inner(SQ()) + '</g><g transform="translate(50 26) scale(.44)">' + inner(CAT) + '</g><text x="48" y="22" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">VS</text></svg>';
var PETART = '<svg viewBox="0 0 96 84" aria-hidden="true"><g transform="translate(4 8) scale(.6)">' + inner(SQ("happy")) + '</g><g transform="translate(58 10) scale(.36)"><path d="M20 112q20-90 90-80t90 80q-35 30-90 10-55 20-90-10Z" fill="#f5c26b" stroke="#d99a37" stroke-width="6"/></g></svg>';

/* ---------- 도우미 ---------- */
function e(s){ return esc(s); }
function shuffle(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(a){ return a[Math.floor(Math.random() * a.length)]; }
function rnd(a, b){ return a + Math.random() * (b - a); }
function uniq(a){ var s = {}, o = []; a.forEach(function(x){ if(!s[x]){ s[x] = 1; o.push(x); } }); return o; }
var timers = [], iv = null;
function later(f, ms){ var t = setTimeout(f, ms); timers.push(t); return t; }
function clearAll(){ timers.forEach(clearTimeout); timers = []; if(iv){ clearInterval(iv); iv = null; } }
function $(id){ return document.getElementById(id); }
/* Nam 12-25 "게임에서 진동이 안 옴": 미니게임도 설정의 진동 켜기·진동 길이를 따름 (누르기·정답 한 번, 오답 두 번, 끝 세 번) */
function m2buzz(k){ try{ if(!window.KGVib || !KGVib.on() || !navigator.vibrate) return; var ms = Math.min(250, KGVib.ms()); navigator.vibrate(k === "bad" ? [ms, 120, ms] : k === "win" ? [ms, 100, ms, 100, ms] : ms); }catch(e){} }
function beep(k){ m2buzz(k); if(!soundOn()) return; if(k === "ok") soundRight(); else if(k === "bad") soundWrong(); else if(k === "win") soundFinish(); else soundTick(); }
function toast2(msg){ var el = document.createElement("div"); el.className = "m2-toast"; el.textContent = msg; root.appendChild(el); setTimeout(function(){ el.remove(); }, 1800); }
function floatAt(el, txt, color){
  if(!el) return; var r = el.getBoundingClientRect();
  var f = document.createElement("div"); f.className = "m2-float"; f.textContent = txt; if(color) f.style.color = color;
  f.style.left = (r.left + r.width / 2 - 20) + "px"; f.style.top = (r.top + 10) + "px";
  root.appendChild(f); setTimeout(function(){ f.remove(); }, 800);
}
var LV_NAMES = { 1: "기본", 2: "중급", 3: "고급", 4: "최고급" };
var TP_NAMES = { pos: "품사", morph: "형태소", syn: "문장성분", phon: "음운", word: "단어", sent: "문장 구조", expr: "문장 표현", mk: "중세 국어", norm: "맞춤법" };
var TP_ORDER = ["pos", "morph", "syn", "phon", "word", "sent", "expr", "mk", "norm"];
/* 문제에 쓰는 말 — data/mgpool2.js 의 KGV2_MGQ(수준마다 다를 수 있음) */
function qInfo(tp){
  var Q = (window.KGV2_MGQ || {})[tp], lv = String(S.ctx.level);
  if(Q) return Q[lv] || (Q[lv] === undefined && +lv > 3 && Q["3"]) || Q;
  return tp === "pos" ? { label: "품사", top: "는", obj: "를" } : tp === "morph" ? { label: "갈래", top: "는", obj: "를" } : { label: "성분·짜임", top: "은", obj: "을" };
}
function qLabel(tp){ return qInfo(tp).label; }
function qTopic(tp){ return qInfo(tp).top; }
function qObj(tp){ return qInfo(tp).obj; }
/* 함께 보기로 내면 둘 다 맞게 되는 이름 */
function clash(a, b){ var C = window.KGV2_MGCONFLICT || {}; return a === b || (C[a] || []).indexOf(b) >= 0 || (C[b] || []).indexOf(a) >= 0; }
/* 헷갈리기 쉬운 이름(같은 묶음) */
function nearLabels(tp, ans, labs){
  var F = (window.KGV2_MGFAM || {})[tp] || [], out = [];
  F.forEach(function(gr){ if(gr.indexOf(ans) >= 0) gr.forEach(function(l){ if(l !== ans && labs.indexOf(l) >= 0 && out.indexOf(l) < 0) out.push(l); }); });
  return out;
}
function josa(w){ var c = String(w).charCodeAt(String(w).length - 1); if(c < 0xAC00 || c > 0xD7A3) return "은(는)"; return (c - 0xAC00) % 28 ? "은" : "는"; }

/* ---------- 상태 ---------- */
var S = { screen: "hub", ctx: { level: 1, topic: "pos" }, g: null, modal: null, line: 0, d: 1 };
var LINES = ["오늘은 뭐 하고 놀까?", "나를 또 눌러 줘서 고마워!", "함정 낱말을 조심해!", "게임마다 하루 세 판까지 보너스 XP!", "도토리 하나 줄게!"];
var GAMES = [
  { id: "mole", name: "두더지 잡기", tag: "미션 카드만 콩!", c: "--red", d: "--redd", art: MOLEART, bg: "m2-g-mole", bc: "#ff5a4e" },
  { id: "mem", name: "짝 맞추기", tag: "낱말과 답 짝 찾기", c: "--ora", d: "--orad", art: MEMART, bg: "m2-g-mem", bc: "#ff9a1f" },
  { id: "relay", name: RELAY_TITLE, tag: "먼저 결승선에 가면 승리", c: "--grn", d: "--grnd", art: RELAYART, bg: "m2-g-relay", bc: "#3ec55b" },
  { id: "pet", name: "행운 쿠키", tag: "쓰다듬고 행운 뽑기", c: "--blu", d: "--blud", art: PETART, bg: "m2-g-pet", bc: "#2f8cff" },
  { id: "claw", name: "인형 뽑기", tag: "미션 인형을 집어라", c: "--pur", d: "--purd", art: CLAWART, bg: "m2-g-claw", bc: "#9a5cf0" }
];
/* 게임 아이콘 — 받은 그림(두더지·동물 카드·하준 얼굴)으로 만든다(Nam 12-26). 지도·게임 탭·로비·시작 창이 같이 쓴다.
   sz: 숫자(px) 또는 "100%"(감싼 상자에 맞춤) */
function mgIcon(id, sz){
  var v = MG_VER, I = function(src, cls){ return '<img class="' + cls + '" src="img/' + src + v + '" alt="" draggable="false" onerror="this.style.display=\'none\';try{var q=this.parentNode;while(q&&!q.classList.contains(\'m2ico\'))q=q.parentNode;if(q)q.classList.add(\'m2icon-fb\');}catch(e){}">'; };
  var body = {
    mole: '<i class="h"></i>' + I("mg/mole_up.webp", "a"),
    mem: '<i class="c c1">' + I("mg/cat.webp", "") + '</i><i class="c c2">' + I("mg/dog.webp", "") + '</i>',
    relay: I("poses/hajun_joy_face.webp", "b") + I("mg/squirrel.webp", "a"),
    pet: I("mg/squirrel.webp", "a") + '<i class="k">' + COOKIE(false) + '</i>',
    claw: '<i class="cl"><svg viewBox="0 0 40 30" aria-hidden="true"><path d="M20 0v10" stroke="#7a7f94" stroke-width="3"/><path d="M8 26c0-10 6-14 12-14s12 4 12 14" fill="none" stroke="#7a7f94" stroke-width="4" stroke-linecap="round"/></svg></i>' + I("mg/panda.webp", "a")
  }[id] || "";
  var wh = typeof sz === "number" ? "width:" + sz + "px;height:" + sz + "px" : "width:100%;height:100%";
  return '<span class="m2ico m2ico-' + id + '" style="' + wh + '" aria-hidden="true">' + body + '<span class="m2ico-fb">' + (MG_FBART[id] || '') + '</span></span>';
}
function G(id){ for(var i = 0; i < GAMES.length; i++) if(GAMES[i].id === id) return GAMES[i]; return GAMES[0]; }
var MG_FBART = {}; GAMES.forEach(function(g){ MG_FBART[g.id] = g.art; });
GAMES.forEach(function(g){ g.art = mgIcon(g.id, "100%"); });
/* 게임 난이도 5단계 — 낱말은 지금 수준·주제에서, 빠르기·보기 수 등은 난이도에서 */
var DIFF = {
  1: { moleSec: 22, life: [1.6, 2.0], gap: [0.9, 1.2], cards: 2, labels: 2, trap: 0.10, opt: 3, catAcc: 0.50, memSize: 4,  memPerPair: 7.5, moleClear: 40, flipBack: 0.9,  clawTry: 3, clawTargets: 1, petQ: 1, xpMul: 1.0 },
  2: { moleSec: 20, life: [1.4, 1.8], gap: [0.85, 1.15], cards: 3, labels: 3, trap: 0.20, opt: 3, catAcc: 0.58, memSize: 8,  memPerPair: 7.0, moleClear: 50, flipBack: 0.85, clawTry: 3, clawTargets: 1, petQ: 2, xpMul: 1.1 },
  3: { moleSec: 18, life: [1.2, 1.6], gap: [0.8, 1.1], cards: 3, labels: 4, trap: 0.30, opt: 4, catAcc: 0.66, memSize: 12, memPerPair: 6.5, moleClear: 60, flipBack: 0.75, clawTry: 3, clawTargets: 1, petQ: 3, xpMul: 1.2 },
  4: { moleSec: 16, life: [1.0, 1.4], gap: [0.7, 1.0], cards: 4, labels: 5, trap: 0.45, opt: 4, catAcc: 0.74, memSize: 16, memPerPair: 6.0, moleClear: 65, flipBack: 0.65, clawTry: 3, clawTargets: 1, petQ: 4, xpMul: 1.3 },
  5: { moleSec: 14, life: [0.9, 1.2], gap: [0.6, 0.9], cards: 4, labels: 6, trap: 0.60, opt: 5, catAcc: 0.82, memSize: 20, memPerPair: 5.5, moleClear: 70, flipBack: 0.55, clawTry: 3, clawTargets: 1, petQ: 5, xpMul: 1.4 }
};
function prof(){ var d = DIFF[S.d] || DIFF[1], o = {}; for(var k in d) o[k] = d[k]; o.d = S.d; return o; }
function ctxTp(tp){ return (tp === "special" || !tp) ? "pos" : tp; }
function tierKey(g, lv, tp){ return "kgchk_v4.v1.mg2.tier." + g + "." + lv + "." + ctxTp(tp); }
function tierGet(g, lv, tp){ var v = num(tierKey(g, lv, tp)); return Math.max(0, Math.min(5, v)); }
/* 점검용 주소(?mgall)에서는 기록은 그대로 두고 난이도만 모두 열어 본다 */
function tierOpen(g){ return /[?&]mgall\b/.test(location.search) ? 4 : tierGet(g, S.ctx.level, S.ctx.topic); }
function starsRow(n, cls){ var h = ""; for(var i = 0; i < 5; i++) h += STAR(i < n).replace('class="', 'class="' + (cls || "") + " "); return h; }
function pool(){ return mgPoolOf(S.ctx); }
/* 길의 미니게임 자리가 열렸는지 — 화면(skin)의 길 배치와 같은 규칙(KGSkin.mgSpotOpen) */
function spotOpen(g, lv, tp){ try{ if(window.KGSkin && KGSkin.mgSpotOpen) return KGSkin.mgSpotOpen(g, lv || S.ctx.level, tp || S.ctx.topic); }catch(err){} return true; }
function labelsOf(p){ return poolLabels(p); }
function bestKey(g){ return "kgchk_v4.v1.mg2.best." + g + "." + S.ctx.level + "." + S.ctx.topic; }

/* 문제 하나: 낱말 하나와 보기 n개 */
function makeQ(P, n, trapProb, used){
  var labs = labelsOf(P);
  var cand = mgPickWithTrap(P, 1, trapProb, function(x){ return !used || !used[x.w]; })[0] || pick(P);
  if(used) used[cand.w] = 1;
  var tp = S.ctx.topic, rest = labs.filter(function(l){ return !clash(l, cand.ans); });
  var k = Math.max(1, n - 1), others = [];
  /* 난이도 3부터 같은 묶음의 이름과 그 낱말만의 그럴듯한 오답을 먼저 넣는다(정답은 하나만) */
  if(S.d >= 3 || (S.d === 2 && cand.x)){
    var near = shuffle(nearLabels(tp, cand.ans, rest));
    var own = (((window.KGV2_MGNEAR || {})[tp] || {})[cand.w] || []).filter(function(x){ return x !== cand.ans && labs.indexOf(x) < 0 && !clash(x, cand.ans); });
    if(cand.x && cand.x !== cand.ans) own = [cand.x];
    var take = S.d >= 4 ? k : Math.ceil(k / 2);
    shuffle(own).concat(near).forEach(function(l){ if(others.length < take && others.indexOf(l) < 0) others.push(l); });
  }
  shuffle(rest).forEach(function(l){ if(others.length < k && others.indexOf(l) < 0) others.push(l); });
  return { w: cand.w, s: cand.s || "", a: cand.ans, trap: !!cand.trap, opts: shuffle([cand.ans].concat(others.slice(0, k))) };
}

/* ---------- 로비 ---------- */
function hubHTML(){
  var tiles = GAMES.map(function(g, i){
    var n = Math.min(3, mgDailyUsed(g.id));
    if(!spotOpen(g.id)) return '<button class="m2-tile m2-locked' + (i === 4 ? " m2-wide" : "") + '" data-m2="locked" data-g="' + g.id + '" aria-label="' + g.name + ' 잠김 · 길에서 앞의 버튼 세 개를 깨면 열려요">' +
      '<span class="m2-art">' + g.art + '</span><span><b>' + g.name + '</b><small>길에서 앞의 버튼 3개를 깨면 열려요</small><span class="m2-lockic" aria-hidden="true">🔒</span></span></button>';
    var best = num(bestKey(g.id));
    return '<button class="m2-tile' + (i === 4 ? " m2-wide" : "") + '" style="--c:var(' + g.c + ');--d:var(' + g.d + ')" data-m2="open" data-g="' + g.id + '">' +
      '<span class="m2-art">' + g.art + '</span>' +
      '<span>' + (best ? '<span class="m2-badge">최고 ' + best + '</span>' : '') + '<b>' + g.name + '</b><small>' + g.tag + '</small>' +
      '<span class="m2-tstars" aria-label="난이도 ' + tierGet(g.id, S.ctx.level, S.ctx.topic) + '/5 클리어">' + starsRow(tierGet(g.id, S.ctx.level, S.ctx.topic)) + '</span>' +
      '<span class="m2-dots" aria-label="오늘 보너스 ' + n + '/3">' + [0, 1, 2].map(function(k){ return '<i class="' + (k < n ? "m2-on" : "") + '"></i>'; }).join("") + '</span></span></button>';
  }).join("");
  var hs = heartsSync(Date.now());
  return '<div class="m2-top">' +
      '<button class="m2-iconbtn" data-m2="close" aria-label="미니게임 닫기">' + XICON + '</button>' +
      '<span class="m2-pill" aria-label="XP ' + xp() + '">' + BOLT + xp() + '</span>' +
      '<span class="m2-pill" aria-label="하트 ' + hs.hearts + '개">' + HEART() + hs.hearts + '</span>' +
      '<span class="m2-grow"></span>' +
      '<button class="m2-iconbtn" data-m2="sound" aria-label="효과음 ' + (soundOn() ? "끄기" : "켜기") + '">' + SPK(soundOn()) + '</button>' +
    '</div>' +
    '<div class="m2-chips" role="group" aria-label="수준">' + [1, 2, 3, 4].map(function(l){ return '<button class="m2-chip' + (S.ctx.level === l ? " m2-on" : "") + '" data-m2="level" data-v="' + l + '">' + LV_NAMES[l] + '</button>'; }).join("") + '</div>' +
    '<div class="m2-chips" role="group" aria-label="주제">' + TP_ORDER.map(function(t){ return '<button class="m2-chip' + (S.ctx.topic === t ? " m2-on" : "") + '" data-m2="topic" data-v="' + t + '">' + TP_NAMES[t] + '</button>'; }).join("") + '</div>' +
    '<div class="m2-stage">' +
      '<svg class="m2-cloud" style="left:14px;top:40px;width:70px" viewBox="0 0 70 30" aria-hidden="true"><ellipse cx="20" cy="20" rx="18" ry="10"/><ellipse cx="40" cy="14" rx="20" ry="13"/><ellipse cx="55" cy="21" rx="14" ry="9"/></svg>' +
      '<svg class="m2-cloud" style="right:18px;top:70px;width:56px" viewBox="0 0 70 30" aria-hidden="true"><ellipse cx="20" cy="20" rx="18" ry="10"/><ellipse cx="40" cy="14" rx="20" ry="13"/><ellipse cx="55" cy="21" rx="14" ry="9"/></svg>' +
      '<svg class="m2-hill" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70Q100 20 200 40T400 50V120H0Z" fill="#8fd46a"/><path d="M0 90Q120 60 240 76T400 80V120H0Z" fill="#6cbf4a"/></svg>' +
      '<div class="m2-bubble" id="m2bubble">' + LINES[S.line] + '</div>' +
      '<button class="m2-hero" id="m2hero" data-m2="hero" aria-label="도토리 캐릭터 쓰다듬기">' + SQ() + '</button>' +
    '</div>' +
    '<div class="m2-games"><h2 class="m2-disp">오늘의 미니게임</h2>' + tiles +
      '<p class="m2-note">' + LV_NAMES[S.ctx.level] + ' · ' + TP_NAMES[S.ctx.topic] + ' 낱말로 풀어요. 게임마다 하루 세 판까지 보너스 XP를 받아요.</p></div>';
}

/* ---------- 공통 틀 ---------- */
function shell(id, hud, body){
  var g = G(id);
  return '<div class="' + g.bg + '" style="min-height:100dvh;display:flex;flex-direction:column;position:relative">' +
    '<div class="m2-gtop"><button class="m2-iconbtn m2-quitbtn" data-m2="quit" aria-label="게임 그만하고 나가기">' + XICON + '<span>나가기</span></button><div class="m2-gtitle m2-disp">' + g.name + '</div>' + hud + '</div>' +
    '<div class="m2-bar" style="--bc:' + g.bc + '"><i id="m2tbar"></i></div>' + body + '</div>';
}
var RULES = {
  mole: ["미션에 맞는 낱말 두더지만 콩 때려요", "틀린 두더지를 치면 10점이 깎여요", "단계가 오를수록 클리어 점수도 올라가요"],
  mem: ["카드를 두 장씩 뒤집어요", "낱말 카드와 답 카드를 짝지어요", "빨리 끝낼수록 별이 많아요"],
  relay: ["나와 동물 친구가 번갈아 문제를 풀어요", "맞힌 쪽이 한 칸 앞으로 가요", "내가 틀리면 상대가 한 칸, 상대가 틀리면 내가 한 칸", "먼저 깃발에 닿으면 승리!"],
  pet: ["동물 친구를 세 번 쓰다듬어요", "행운 쿠키를 톡 깨요", "쿠키 속 문제를 모두 맞히면 클리어"],
  claw: ["◀ ▶를 눌러 집게를 조금씩 옮겨요(꾹 누르면 계속)", "인형 한가운데에 맞춰 ‘집기!’를 눌러요", "기회는 세 번! 미션 인형을 뽑으면 성공"]
};
function startModal(id){
  var g = G(id), p = S.g && S.g.p;
  var info = "";
  if(id === "mole") info = "구멍 " + (MOLE_HOLES[p.d - 1] || 9) + "개 · 제한 " + p.moleSec + "초 · 정답 +10, 오답 −10 · " + p.moleClear + "점 넘으면 클리어";
  else if(id === "mem") info = "카드 " + S.g.cards.length + "장 · 제한 " + Math.round(S.g.dur / 1000) + "초";
  else if(id === "relay") info = animalOf(S.d).name + "와 " + RELAY_STEPS[S.d - 1] + "칸 · 보기 " + S.g.q.opts.length + "개";
  else if(id === "pet") info = "보너스 문제 " + S.g.qs.length + "개";
  else if(id === "claw") info = "기회 " + S.g.tries + "번 · 목표 인형 " + S.g.goal + "개";
  return '<div class="m2-veil"><div class="m2-sheet m2-start" role="dialog" aria-modal="true" aria-label="' + g.name + ' 시작">' +
    '<div class="m2-art">' + g.art + '</div><h3>' + g.name + '</h3><div class="m2-sbody">' +
    '<ol class="m2-rules">' + RULES[id].map(function(r, i){ return '<li><b>' + (i + 1) + '</b>' + r + '</li>'; }).join("") + '</ol>' +
    (function(){
      var t = tierGet(id, S.ctx.level, S.ctx.topic), to = tierOpen(id), h = '<div class="m2-diffs" role="group" aria-label="난이도">';
      for(var k = 1; k <= 5; k++){
        var locked = k > to + 1;
        h += '<button class="m2-diff' + (k === S.d ? " m2-on" : "") + (k <= t ? " m2-clear" : "") + '" data-m2="diff" data-v="' + k + '"' + (locked ? ' disabled aria-label="난이도 ' + k + ' 잠김"' : ' aria-label="난이도 ' + k + '"') + '>' + (locked ? "🔒" : (k <= t ? "★" : k)) + '<small>' + k + '단계</small></button>';
      }
      return h + '</div>';
    })() +
    '<p class="m2-note" style="margin:-2px 0 14px">난이도 ' + S.d + ' · ' + LV_NAMES[S.ctx.level] + ' · ' + TP_NAMES[S.ctx.topic] + ' · ' + info + '</p></div>' +
    '<div class="m2-sbtns"><button class="m2-big" style="--c:var(' + g.c + ');--d:var(' + g.d + ')" data-m2="go">시작!</button>' +
    '<button class="m2-big m2-ghost" data-m2="quit">로비로</button></div></div></div>';
}
function resultModal(){
  var r = S.modal, g = G(r.id);
  var stars = [0, 1, 2].map(function(i){ return STAR(i < r.stars); }).join("");
  var miss = r.miss;
  var exp = miss.length ? (r.show
    ? '<div class="m2-explain">' + miss.map(function(m){ return '<div>' + (m.s ? sentHTML(m.s) + '<br>' : '') + '<b>' + e(m.w) + '</b>' + josa(m.w) + ' ‘' + e(m.a) + '’예요.' + (m.n ? '<br>' + e(m.n) : '') + (m.trap ? ' 헷갈리기 쉬운 함정 낱말이에요.' : '') + '</div>'; }).join("") + '</div>'
    : '<div style="margin-bottom:12px"><button class="m2-big m2-ghost" style="font-size:19px;min-height:48px" data-m2="explain">해설 보기 (틀린 ' + (r.id === "relay" ? '문제 ' : '낱말 ') + miss.length + '개)</button></div>') : "";
  return '<div class="m2-veil"><div class="m2-sheet" role="dialog" aria-modal="true" aria-label="결과">' +
    '<h3>' + r.title + '</h3><div class="m2-stars">' + stars + '</div><div class="m2-score">' + r.score + '</div>' +
    '<div class="m2-clearmsg' + (r.cleared ? " m2-ok" : "") + '">' + (r.cleared ? (r.unlocked ? "난이도 " + r.d + " 클리어! " + (r.d + 1) + "단계가 열렸어요" : "난이도 " + r.d + " 클리어!") : "난이도 " + r.d + " · " + CLEAR_HINT[r.id]) + '</div>' +
    '<div class="m2-tstars m2-big5">' + starsRow(tierGet(r.id, S.ctx.level, S.ctx.topic)) + '</div>' +
    '<div class="m2-xp">' + BOLT + (r.test ? '점검 모드 · 기록은 저장하지 않아요' : r.limited ? '오늘 보너스 XP는 다 받았어요' : '+' + r.xp + ' XP') + '</div>' + exp +
    '<div class="m2-sbtns">' + (r.cleared && r.d < 5 ? '<button class="m2-big" style="--c:var(' + g.c + ');--d:var(' + g.d + ')" data-m2="next">난이도 ' + (r.d + 1) + ' 도전!</button>' : '') +
    '<button class="m2-big' + (r.cleared && r.d < 5 ? " m2-ghost" : "") + '" style="--c:var(' + g.c + ');--d:var(' + g.d + ')" data-m2="again">한 판 더!</button>' +
    '<button class="m2-big m2-ghost" data-m2="quit">' + (S.fromMap ? "길로 돌아가기" : "게임 로비") + '</button></div></div></div>';
}
var CLEAR_HINT = { mole: "클리어 점수를 넘기면 클리어예요", mem: "시간 안에 모두 짝지으면 클리어예요", relay: "상대 동물을 이기면 클리어예요", pet: "보너스 문제를 모두 맞히면 클리어예요", claw: "목표만큼 인형을 뽑으면 클리어예요" };
function finish(id, score, stars, title, miss, cleared){
  clearAll();
  var amt = stars ? Math.round(stars * 5 * (S.g.p.xpMul || 1)) : 0;
  var test = /[?&]mgall\b/.test(location.search); /* 점검 주소: 기록·XP를 남기지 않음 */
  var gr = test ? { granted: 0, limited: false } : mgGrantXP(id, amt, 3);
  if(!test && score > num(bestKey(id))) store.set(bestKey(id), String(score));
  var seen = {}, m = [];
  (miss || []).forEach(function(x){ if(!seen[x.w]){ seen[x.w] = 1; m.push(x); } });
  var unlocked = false, t = tierGet(id, S.ctx.level, S.ctx.topic);
  if(cleared && S.d > t && !test){ store.set(tierKey(id, S.ctx.level, S.ctx.topic), String(S.d)); unlocked = S.d < 5; }
  S.modal = { kind: "result", id: id, d: S.d, cleared: !!cleared, unlocked: unlocked, score: score, stars: stars, title: title, miss: m, xp: gr.granted, limited: gr.limited && amt > 0, show: false, test: !!test };
  if(stars) beep("win");
  draw();
}

/* ---------- ① 두더지 ---------- */
/* 두더지 구멍 수: 1차 6 · 2차 9 · 3차 12 · 4차 15 · 5차 18 (Nam 12-26) */
var MOLE_HOLES = [6, 9, 12, 15, 18];
/* 제미나이가 그린 정원 배경(img/mg/mole_bgN.webp, 원본 864×1152에서 위 400px을 잘라 864×752)과
   그 그림 속 구멍 안쪽(어두운 곳)의 자리 [왼, 위, 오른, 아래] — 원본 좌표. 두더지는 구멍 안쪽 아래 가장자리에서 솟아오른다. */
var MOLE_BG_W = 864, MOLE_BG_H = 752;
var MOLE_SPOTS = {"6":[[82,154,278,214],[336,162,530,216],[590,156,782,218],[84,506,278,562],[336,506,528,562],[590,500,786,558]],"9":[[82,154,278,214],[338,162,530,216],[590,156,782,218],[82,332,276,392],[336,338,530,392],[592,332,782,394],[84,506,278,562],[338,506,528,562],[590,500,786,558]],"12":[[82,144,276,184],[338,148,530,186],[590,144,782,186],[82,260,278,302],[336,266,530,302],[592,262,782,304],[82,372,276,418],[336,374,528,420],[592,372,782,420],[84,506,278,562],[336,506,528,562],[590,500,786,558]],"15":[[82,128,278,170],[336,134,530,170],[590,130,782,172],[82,228,278,270],[336,234,530,270],[590,230,782,272],[82,330,276,370],[336,334,530,370],[590,332,782,372],[84,434,278,474],[338,434,528,474],[590,432,786,472],[84,534,278,574],[336,534,528,572],[590,532,786,570]],"18":[[82,140,276,174],[336,144,530,174],[592,140,782,174],[82,224,276,258],[338,228,530,258],[592,224,782,258],[82,308,276,342],[336,312,530,342],[590,308,782,344],[82,392,276,426],[336,396,530,426],[590,392,782,428],[84,482,278,508],[336,482,528,508],[590,478,784,506],[84,556,278,586],[336,556,528,584],[590,552,784,584]]};
function moleSpotCss(n, i){
  var b = (MOLE_SPOTS[n] || [])[i]; if(!b) return "";
  var w = b[2] - b[0], mw = w * 0.86, mh = mw * 0.87, x = b[0] + (w - mw) / 2, y = b[3] - mh;
  return "left:" + (x / MOLE_BG_W * 100).toFixed(2) + "%;top:" + (y / MOLE_BG_H * 100).toFixed(2) + "%;width:" + (mw / MOLE_BG_W * 100).toFixed(2) + "%;height:" + (mh / MOLE_BG_H * 100).toFixed(2) + "%";
}
/* 낱말만 보여 주는 게임에서 정답으로 볼 품사. 표는 data/pos_multi.js(품사 주제에서만 쓴다)
   ok: 그 글자 그대로 그 품사로도 쓰임 → 정답 · skip: 따지기 어려움 → 그 미션에는 아예 내지 않음 */
function posMulti(x){ return ctxTp(S.ctx.topic) === "pos" ? (window.KGV2_MGPOSMULTI || {})[x.w] : null; }
function fits(x, mission){ if(x.ans === mission) return true; var t = posMulti(x); return !!(t && t.ok && t.ok.indexOf(mission) >= 0); }
function wrongFor(x, mission){ var t = posMulti(x); return !fits(x, mission) && !clash(x.ans, mission) && !(t && t.skip && t.skip.indexOf(mission) >= 0) && !(t && t.ok && t.ok.some(function(l){ return clash(l, mission); })); }
function moleNew(){
  var p = prof(), P = pool();
  var labs = labelsOf(P).slice(0, Math.max(1, p.labels));
  var mission = pick(labs);
  return { id: "mole", p: p, P: P, mission: mission, score: 0, combo: 0, holes: new Array(MOLE_HOLES[p.d - 1] || 9).join(",").split(",").map(function(){ return null; }), end: 0, dur: p.moleSec * 1000, next: 0, miss: [] };
}
function moleHTML(){
  var m = S.g;
  var hud = '<span class="m2-pill">' + BOLT + '<span id="m2msc">' + m.score + '</span></span>';
  var N = m.holes.length, pic = !!MOLE_SPOTS[N];
  var holes = m.holes.map(function(h, i){ return '<button class="m2-hole" id="m2h' + i + '" data-m2="hit" data-i="' + i + '" aria-label="구멍 ' + (i + 1) + '"' + (pic ? ' style="' + moleSpotCss(N, i) + '"' : '') + '><span class="m2-mole" id="m2m' + i + '">' + (pic ? '<img class="m2-mimg" src="img/mg/mole_up.webp' + MG_VER + '" alt="" onerror="this.parentNode.classList.add(\'m2-fb\')"><img class="m2-mhit" src="img/mg/mole_hit.webp' + MG_VER + '" alt="" onerror="this.parentNode.classList.add(\'m2-fb\')"><span class="m2-mfb">' + MOLE + '</span>' : MOLE) + '<span class="m2-sign" id="m2s' + i + '"></span></span><span class="m2-front"></span></button>'; }).join("");
  return shell("mole", hud, '<div class="m2-mission m2-disp">‘<em>' + e(m.mission) + '</em>’ 두더지만 콩!</div>' +
    '<div class="m2-hud"><span class="m2-pill">' + FIRE + '콤보 <span id="m2mcb">0</span></span></div><div class="m2-field m2-n' + N + (pic ? ' m2-garden" style="background-image:url(img/mg/mole_bg' + N + '.webp' + MG_VER + ')' : '') + '">' + holes + '</div>');
}
function moleStart(){
  var m = S.g; m.end = Date.now() + m.dur; m.next = Date.now() + 400;
  var good = m.P.filter(function(x){ return fits(x, m.mission); });
  var bad = m.P.filter(function(x){ return wrongFor(x, m.mission); });
  var traps = bad.filter(function(x){ return x.trap; });
  iv = setInterval(function(){
    var now = Date.now(), left = m.end - now;
    var bar = $("m2tbar"); if(bar) bar.style.width = Math.max(0, left / m.dur * 100) + "%";
    if(left <= 0){ var goal = m.p.moleClear || 40; var st = m.score >= goal + 30 ? 3 : m.score >= goal ? 2 : m.score > 0 ? 1 : 0; finish("mole", m.score, st, st >= 2 ? "잘 잡았어요!" : "다음엔 더 정확하게!", m.miss, m.score >= goal); return; }
    m.holes.forEach(function(h, i){ if(h && now > h.until){ m.holes[i] = null; paintHole(i); } });
    if(now > m.next && m.holes.filter(Boolean).length < m.p.cards){
      var free = []; m.holes.forEach(function(h, i){ if(!h) free.push(i); });
      var i = pick(free), r = Math.random();
      var x = (r < 0.5 || !bad.length) ? pick(good) : (traps.length && Math.random() < m.p.trap ? pick(traps) : pick(bad));
      m.holes[i] = { x: x, until: now + (rnd(m.p.life[0], m.p.life[1]) + MOLE_EXTRA) * 1000 }; paintHole(i);
      m.next = now + rnd(m.p.gap[0], m.p.gap[1]) * 1000;
    }
  }, 80);
}
function paintHole(i){
  var h = S.g.holes[i], el = $("m2m" + i), s = $("m2s" + i), bt = $("m2h" + i); if(!el) return;
  if(h){ s.textContent = h.x.w; s.className = "m2-sign" + (h.x.w.length > 5 ? " m2-long" : ""); el.className = "m2-mole m2-up"; if(bt) bt.setAttribute("aria-label", "구멍 " + (i + 1) + ", " + h.x.w); }
  else { el.className = "m2-mole"; if(bt) bt.setAttribute("aria-label", "구멍 " + (i + 1)); }
}
function moleHit(i){
  var m = S.g, h = m.holes[i]; if(!h) return;
  var hole = $("m2h" + i), el = $("m2m" + i);
  m.holes[i] = null;
  if(fits(h.x, m.mission)){
    m.combo++; var add = 10; m.score += add; beep("ok");
    floatAt(hole, "+" + add); el.className = "m2-mole m2-up m2-bonk";
  } else {
    m.combo = 0; m.score = Math.max(0, m.score - 10); m.miss.push({ w: h.x.w, a: h.x.ans, trap: h.x.trap }); beep("bad");
    floatAt(hole, "−10", "#ff5a4e"); hole.classList.remove("m2-miss"); void hole.offsetWidth; hole.classList.add("m2-miss"); el.className = "m2-mole";
  }
  $("m2msc").textContent = m.score; $("m2mcb").textContent = m.combo;
  later(function(){ if(!m.holes[i] && el) el.className = "m2-mole"; }, 480);
}

/* ---------- ② 짝 맞추기 ---------- */
function memNew(){
  var p = prof(), P = pool();
  var labs = [];
  shuffle(labelsOf(P)).forEach(function(l){ if(!labs.some(function(x){ return x !== l && clash(x, l); })) labs.push(l); });
  var n = Math.max(2, Math.floor(p.memSize / 2));
  var used = {}, pairs = [];
  for(var guard = 0; pairs.length < n && guard < n * 20; guard++){
    var l = labs[pairs.length % labs.length];
    var c = P.filter(function(x){ return x.ans === l && !used[x.w]; });
    if(!c.length){ c = P.filter(function(x){ return !used[x.w]; }); if(!c.length) break; }
    var tr = c.filter(function(x){ return x.trap; });
    var x = (tr.length && Math.random() < p.trap) ? pick(tr) : pick(c);
    used[x.w] = 1; pairs.push(x);
  }
  n = pairs.length;
  var cards = [];
  pairs.forEach(function(x, k){ cards.push({ k: k, t: x.w, lab: false, x: x, s: "down" }); cards.push({ k: k, t: x.ans, lab: true, x: x, s: "down" }); });
  return { id: "mem", p: p, cards: shuffle(cards), n: n, first: -1, lock: false, done: 0, dur: Math.round(n * p.memPerPair * 1000), end: 0, miss: [] };
}
function memHTML(){
  var m = S.g;
  var hud = '<span class="m2-pill">짝 <span id="m2mdone">' + m.done + '</span>/' + m.n + '</span>';
  return shell("mem", hud, '<div class="m2-mission m2-disp">낱말과 <em>' + qLabel(S.ctx.topic) + '</em>' + qObj(S.ctx.topic) + ' 짝지어요</div>' +
    '<div class="m2-mgrid' + (m.cards.length <= 4 ? " m2-two" : m.cards.length === 12 ? "" : " m2-four") + '">' + m.cards.map(function(c, i){
      return '<button class="m2-card m2-' + c.s + '" id="m2c' + i + '" data-m2="flip" data-i="' + i + '" aria-label="' + (c.s === "down" ? "뒤집힌 카드" : e(c.t)) + '"><span class="m2-in"><span class="m2-f">' + ACORN("#fff4cc") + '</span><span class="m2-b' + (c.lab ? " m2-lab" : "") + (c.t.length > 5 ? " m2-long" : "") + '">' + e(c.t) + '</span></span></button>';
    }).join("") + '</div><span class="m2-sr" id="m2mlive" aria-live="polite"></span>');
}
function memStart(){
  var m = S.g; m.end = Date.now() + m.dur;
  iv = setInterval(function(){
    var left = m.end - Date.now(); var bar = $("m2tbar"); if(bar) bar.style.width = Math.max(0, left / m.dur * 100) + "%";
    if(left <= 0) finish("mem", m.done * 10, 0, "시간이 다 됐어요", m.miss, false);
  }, 100);
}
function setCard(i, cls){
  var el = $("m2c" + i), c = S.g && S.g.cards && S.g.cards[i]; if(!el) return;
  cls = cls || "";
  el.className = "m2-card" + (cls ? " " + cls : "");
  if(!c) return;
  var open = /m2-(up|done)/.test(cls);
  el.setAttribute("aria-label", open ? c.t : "뒤집힌 카드");
  if(/m2-done/.test(cls)) el.setAttribute("aria-disabled", "true"); else el.removeAttribute("aria-disabled");
}
var MEM_FLIP = 380; /* 카드가 완전히 뒤집히는 시간(.38s) — 그 뒤에 정답/오답 확인 모션을 보여 준다 */
function memFlip(i){
  var m = S.g, c = m.cards[i]; if(!m || m.lock || c.s !== "down") return;
  c.s = "up"; setCard(i, "m2-up"); beep("tap");
  if(m.first < 0){ m.first = i; return; }
  var f = m.cards[m.first], fi = m.first; m.first = -1;
  function now(ms, fn){ later(function(){ if(S.g === m) fn(); }, ms); } /* 다른 판으로 바뀌면 실행하지 않는다 */
  var sameLab = f.lab && c.lab && f.t === c.t && f.k !== c.k; /* 라벨이 모자라 생기는 같은 라벨 두 장도 짝으로 인정 */
  var ok = (f.lab !== c.lab && (f.lab ? f.t === c.x.ans : c.t === f.x.ans)) || sameLab;
  if(ok){
    var ids = [fi, i], add = 1;
    if(sameLab){
      add = 2; /* 같은 라벨 두 장 = 두 짝 완료: 짝이 되는 낱말 카드도 함께 뒤집어 보여 준다 */
      m.cards.forEach(function(x, idx){ if(!x.lab && (x.k === f.k || x.k === c.k)) ids.push(idx); });
    }
    ids.forEach(function(j){ m.cards[j].s = "done"; });
    m.done += add;
    var left = Math.max(0, m.end - Date.now()), st = left > m.dur * 0.5 ? 3 : left > m.dur * 0.2 ? 2 : 1;
    now(MEM_FLIP, function(){
      beep("ok");
      ids.forEach(function(j){ setCard(j, "m2-done"); });
      var d = $("m2mdone"); if(d) d.textContent = m.done;
      floatAt($("m2c" + i), sameLab ? "+2짝" : "+짝");
      var live = $("m2mlive"); if(live) live.textContent = "짝! " + (f.lab ? c.t : f.t);
    });
    if(m.done >= m.n){
      if(iv){ clearInterval(iv); iv = null; }
      now(MEM_FLIP + 800, function(){ finish("mem", m.n * 10 + Math.round(left / 1000), st, "모두 짝지었어요!", m.miss, true); }); /* 펄스(.55s)가 끝난 뒤 결과 모달 */
    }
  } else {
    m.lock = true;
    var wx = f.lab ? c.x : f.x; if(!(f.lab && c.lab)) m.miss.push({ w: wx.w, a: wx.ans, trap: wx.trap });
    var hold = Math.max(380, Math.round(m.p.flipBack * 650)); /* 두 앞면을 눈으로 확인하는 시간(난이도별) */
    now(MEM_FLIP, function(){
      beep("bad");
      [fi, i].forEach(function(j){ setCard(j, "m2-up m2-bad"); }); /* 앞면을 보인 채 흔들림 + 빨간 테두리 */
      var live = $("m2mlive"); if(live) live.textContent = "아쉬워요. 잠시 뒤 다시 덮여요.";
    });
    now(MEM_FLIP + hold, function(){ [fi, i].forEach(function(j){ setCard(j, "m2-bad"); }); }); /* m2-up을 빼면 부드럽게 뒷면으로 */
    now(MEM_FLIP * 2 + hold, function(){
      [fi, i].forEach(function(j){ m.cards[j].s = "down"; var el = $("m2c" + j); if(el && el.className !== "m2-card m2-bad") return; setCard(j, ""); });
      m.lock = false;
    });
  }
}

/* ---------- ③ 숲속 달리기 (1차 4칸 ~ 5차 12칸, 상대는 다람쥐·강아지·고양이·쿼카·판다) ---------- */
/* 품사는 문장에 밑줄 친 단어로 낸다(data/relay_pos.js). 다른 주제는 전처럼 낱말 묶음을 쓴다 */
function relayPool(){ var B = (window.KGV2_RELAYQ || {})[ctxTp(S.ctx.topic)]; return (B && B[String(S.ctx.level)]) || pool(); }
/* 상대가 틀릴 차례: 첫 차례는 빼고 중간~뒤에서 1·2차 두 번, 3차 한두 번, 4·5차 한 번. 상대가 틀리면 내가 한 칸 간다.
   그래서 상대가 틀리는 횟수만큼 나도 틀릴 수 있다(1·2차 두 문제, 4·5차 한 문제까지 틀려도 이김) */
function relayMissPlan(N, d){
  var n = d <= 2 ? 2 : d === 3 ? 1 + Math.floor(Math.random() * 2) : 1, c = [];
  for(var i = Math.ceil(N / 2); i < N; i++) c.push(i);
  return shuffle(c).slice(0, n).sort(function(a, b){ return a - b; });
}
/* 이번 차례에 틀릴까 — 한 번도 안 틀리고 결승선 앞까지 왔으면 여기서 한 번 틀린다 */
function relayFoeMiss(r){
  r.foeTurn++;
  var due = r.plan.length && r.foeTurn >= r.plan[0];
  if(due || (!r.foeMiss && r.foeTurn > 1 && r.cat >= r.N - 2)){ r.plan.shift(); r.foeMiss++; return true; }
  return false;
}
function sentHTML(s){ return e(s).replace(/\[\[(.+?)\]\]/g, '<u class="m2-u">$1</u>'); }
function relayNew(){ var p = prof(); var g = { id: "relay", p: p, P: relayPool(), foeTurn: 0, foeMiss: 0, plan: relayMissPlan(RELAY_STEPS[p.d - 1] || 5, p.d), used: {}, me: 0, cat: 0, turn: "me", picked: null, catPick: null, miss: [], N: RELAY_STEPS[p.d - 1] || 5, foe: animalOf(p.d) }; g.q = makeQ(g.P, p.opt, p.trap, g.used); return g; }
function relayHTML(){
  var r = S.g, N = r.N, foe = r.foe.name;
  function pos(n){ return "calc(" + n + " * (100% - 82px) / " + N + ")"; }
  var hud = '<span class="m2-pill">' + r.me + ' : ' + r.cat + ' / ' + N + '칸</span>';
  var steps = '<span class="m2-steps">' + new Array(N + 2).join("<i></i>") + '</span>';
  var lanes = '<div class="m2-track m2-n' + N + '">' +
    '<div class="m2-lane">' + steps + '<span class="m2-runner" style="left:' + pos(r.me) + '">' + boyPic(r.lastOk ? "happy" : "") + '</span><span class="m2-flag">' + FLAG + '</span></div>' +
    '<div class="m2-lane">' + steps + '<span class="m2-runner" style="left:' + pos(r.cat) + '">' + runPic(r.foe, r.turn === "cat" ? "happy" : "") + '</span><span class="m2-flag">' + FLAG + '</span></div></div>';
  var q = r.q, cat = r.turn === "cat";
  var opts = q.opts.map(function(o){
    var cls = "m2-opt", chosen = cat ? r.catPick : r.picked;
    if(chosen !== null){ if(o === q.a) cls += " m2-right"; else if(o === chosen) cls += " m2-wrong"; }
    if(cat && o === r.catPick) cls += " m2-cat";
    return '<button class="' + cls + '" data-m2="ans" data-v="' + e(o) + '"' + (cat || r.picked !== null ? " disabled" : "") + '>' + e(o) + '</button>';
  }).join("");
  var who = cat ? (r.catPick === null ? foe + ' 차례<span class="m2-think"><i></i><i></i><i></i></span>' : (r.catPick === q.a ? foe + "가 맞혔어요" : foe + "가 틀렸어요! 내가 한 칸"))
    : (r.picked === null ? "내 차례" : (r.picked === q.a ? "정답! 한 칸 앞으로" : "아쉬워요, " + foe + "가 한 칸"));
  return shell("relay", hud, '<div class="m2-vs"><span>나</span><span>' + foe + '</span></div>' + lanes +
    '<div class="m2-qcard"><div class="m2-who">' + who + '</div>' + (q.s ? '<div class="m2-ask">밑줄 친 단어의 품사는?</div><div class="m2-q m2-sent">' + sentHTML(q.s) + '</div>' : '<div class="m2-q">‘' + e(q.w) + '’의 ' + qLabel(S.ctx.topic) + qTopic(S.ctx.topic) + '?</div>') + '</div><div class="m2-opts">' + opts + '</div>');
}
function relayBar(){ var r = S.g, bar = $("m2tbar"); if(bar) bar.style.width = Math.max(r.me, r.cat) / r.N * 100 + "%"; }
function relayStart(){ relayBar(); }
function relayAns(v){
  var r = S.g; if(r.turn !== "me" || r.picked !== null) return;
  r.picked = v;
  r.lastOk = v === r.q.a;
  if(v === r.q.a){ r.me++; beep("ok"); } else { r.cat++; r.miss.push({ w: r.q.w, s: r.q.s, n: r.q.n, a: r.q.a, trap: r.q.trap }); beep("bad"); }
  draw(); relayBar();
  later(function(){ relayNext("cat"); }, 1100);
}
function relayNext(turn){
  var r = S.g, N = r.N;
  if(r.me >= N || r.cat >= N){
    var win = r.me > r.cat;
    finish("relay", Math.round(r.me / N * 100), win ? (!r.miss.length ? 3 : r.miss.length === 1 ? 2 : 1) : 0, win ? "내가 이겼어요!" : r.foe.name + "가 이겼어요", r.miss, win); return;
  }
  r.turn = turn; r.picked = null; r.catPick = null; if(turn === "me") r.lastOk = false; r.q = makeQ(r.P, r.p.opt, r.p.trap, r.used); draw(); relayBar();
  if(turn === "cat") later(function(){
    var ok = !relayFoeMiss(r); r.catPick = ok ? r.q.a : pick(r.q.opts.filter(function(o){ return o !== r.q.a; }));
    if(ok){ r.cat++; beep("bad"); } else { r.me++; beep("ok"); }
    draw(); relayBar(); if(!ok){ var fr = root.querySelector(".m2-lane:last-child .m2-runner"); if(fr) fr.classList.add("m2-stumble"); } later(function(){ relayNext("me"); }, 1300);
  }, 1300);
}

/* ---------- ④ 행운 쿠키 ---------- */
/* 쿠키 그림 두 장을 미리 받아 풀어 둔다: 깨는 순간에 처음 불러와 화면이 비지 않게 */
var ckReady = null;
function cookieReady(){
  if(!ckReady) ckReady = Promise.all(["whole", "open"].map(function(n){ var im = new Image(); im.src = "img/mg/cookie_" + n + ".webp" + MG_VER; return im.decode ? im.decode().catch(function(){}) : null; }));
  return ckReady;
}
/* 통 쿠키와 깬 쿠키를 한자리에 겹쳐 두고 보이는 쪽만 바꾼다 */
function cookieBox(open){ return '<button class="m2-cookie m2-ck2' + (open ? ' m2-opened" disabled aria-label="깬 행운 쿠키"' : ' m2-wiggle" data-m2="crack" aria-label="행운 쿠키 깨기"') + ' id="m2ck"><span class="m2-ck0">' + COOKIE(false) + '</span><span class="m2-ck1">' + COOKIE(true) + '</span></button>'; }
var PET_OPEN = '쪽지가 나왔어요! <em>보너스 문제</em>도 풀어 봐요';
function petHud(){ var p = S.g; return p.phase === "quiz" ? '문제 ' + (p.qi + 1) + '/' + p.qs.length : food(p.pal) + p.pets + '/3'; }
function petQ(){
  var p = S.g, q = p.qs[p.qi];
  return '<div class="m2-qcard"><div class="m2-who">보너스 문제' + (p.qs.length > 1 ? " " + (p.qi + 1) + "/" + p.qs.length : "") + '</div><div class="m2-q">‘' + e(q.w) + '’의 ' + qLabel(S.ctx.topic) + qTopic(S.ctx.topic) + '?</div></div>' +
    '<div class="m2-opts">' + q.opts.map(function(o){ return '<button class="m2-opt' + (p.picked !== null ? (o === q.a ? " m2-right" : o === p.picked ? " m2-wrong" : "") : "") + '" data-m2="pq" data-v="' + e(o) + '"' + (p.picked !== null ? " disabled" : "") + '>' + e(o) + '</button>'; }).join("") + '</div>';
}
/* 화면 전체를 다시 그리지 않고 필요한 곳만 바꾼다 */
function petPill(){ var pill = root.querySelector(".m2-gtop .m2-pill"); if(pill) pill.innerHTML = petHud(); }
function petQuiz(){ var b = $("m2pq"); if(b) b.innerHTML = petQ(); else draw(); petPill(); petBar(); }
function petCookie(){
  var p = S.g, b = $("m2pb"); p.phase = "cookie";
  if(b){ b.innerHTML = petBody(); b.classList.add("m2-soft"); } else draw();
  petPill(); petBar(); beep("win");
}
function petCrack(){
  var p = S.g, ck = $("m2ck"); if(!p || p.phase !== "cookie" || p.cracking || !ck) return;
  p.cracking = true; ck.classList.remove("m2-wiggle"); ck.classList.add("m2-crack"); beep("tap");
  var t0 = Date.now(), done = false;
  function show(){
    if(done || S.g !== p) return; done = true;
    later(function(){
      if(S.g !== p) return;
      p.phase = "quiz"; p.cracking = false; beep("win");
      ck.classList.remove("m2-crack"); ck.classList.add("m2-opened"); ck.disabled = true; ck.removeAttribute("data-m2"); ck.setAttribute("aria-label", "깬 행운 쿠키");
      var ms = $("m2pm"); if(ms) ms.innerHTML = PET_OPEN;
      var more = document.createElement("div"); more.className = "m2-more m2-fadein"; more.innerHTML = petMore(); ck.parentNode.appendChild(more);
      petPill(); petBar();
    }, Math.max(0, 260 - (Date.now() - t0)));
  }
  cookieReady().then(show); later(show, 700); /* 그림이 늦어도 0.7초 뒤에는 연다 */
}
function petMore(){ return '<div class="m2-slip">' + e(S.g.fortune) + '</div><div id="m2pq">' + petQ() + '</div>'; }
function petNew(){
  var p = prof(), P = pool(), used = {}, qs = []; cookieReady();
  for(var i = 0; i < Math.max(1, p.petQ || p.d); i++) qs.push(makeQ(P, p.opt, p.trap, used));
  return { id: "pet", p: p, pets: 0, phase: "pet", fortune: pick(MG_FORTUNES), qs: qs, qi: 0, picked: null, right: 0, miss: [], pal: animalOf(p.d) };
}
function petBody(){
  var p = S.g;
  if(p.phase === "pet") return '<div class="m2-mission m2-disp">' + p.pal.name + '를 <em>세 번</em> 쓰다듬어 줘요</div>' +
      '<div class="m2-petzone" id="m2pz"><button class="m2-pethero" id="m2ph" data-m2="pet" aria-label="' + p.pal.name + ' 쓰다듬기">' + petPic(p.pal, p.pets ? "happy" : "") + '</button></div>' +
      '<div class="m2-acorns">' + [0, 1, 2].map(function(i){ return food(p.pal, i < p.pets ? "m2-on" : ""); }).join("") + '</div>';
  var open = p.phase === "quiz";
  return '<div class="m2-mission m2-disp" id="m2pm">' + (open ? PET_OPEN : '행운 쿠키가 나왔어요! <em>톡</em> 깨 봐요') + '</div>' + cookieBox(open) + (open ? '<div class="m2-more">' + petMore() + '</div>' : '');
}
function petHTML(){ return shell("pet", '<span class="m2-pill">' + petHud() + '</span>', '<div id="m2pb">' + petBody() + '</div>'); }
function petBar(){ var bar = $("m2tbar"); if(bar) bar.style.width = S.g.pets / 3 * 100 + "%"; }
function petStart(){ petBar(); }
function petTap(){
  var p = S.g; if(p.phase !== "pet" || p.pets >= 3) return;
  p.pets++; beep("tap");
  var zone = $("m2pz"), hero = $("m2ph");
  for(var k = 0; k < 3; k++){
    var h = document.createElement("span"); h.className = "m2-heart"; h.innerHTML = HEART(["#ff5a6e", "#ff9ab2", "#ffc928"][k]);
    h.style.left = (40 + Math.random() * 20) + "%"; h.style.top = (20 + Math.random() * 30) + "%"; h.style.animationDelay = k * 0.1 + "s";
    zone.appendChild(h); (function(x){ setTimeout(function(){ x.remove(); }, 1300); })(h);
  }
  hero.innerHTML = petPic(p.pal, "happy"); hero.classList.remove("m2-bounce"); void hero.offsetWidth; hero.classList.add("m2-bounce");
  root.querySelectorAll(".m2-acorns .m2-food").forEach(function(s, i){ s.classList.toggle("m2-on", i < p.pets); });
  petPill(); petBar();
  if(p.pets >= 3) later(petCookie, 700);
}
function petPick(v){
  var p = S.g; if(p.picked !== null) return; p.picked = v;
  var q = p.qs[p.qi], ok = v === q.a; beep(ok ? "ok" : "bad");
  if(ok) p.right++; else p.miss.push({ w: q.w, a: q.a, trap: q.trap });
  petQuiz();
  later(function(){
    if(p.qi + 1 < p.qs.length){ p.qi++; p.picked = null; petQuiz(); return; }
    var all = p.right === p.qs.length;
    finish("pet", p.right * 30 + 10, all ? 3 : p.right ? 2 : 1, all ? "행운 대성공!" : "행운은 그대로예요", p.miss, all);
  }, 900);
}

/* ---------- ⑤ 인형 뽑기 ---------- */
var DCOL = ["#ff9ab2", "#ffd54a", "#9ad1ff", "#b4e48c", "#d7b4ff", "#ffb27a"];
/* 인형 자리(유리 상자 너비의 %): 아래층 네 자리에 놓고 나머지는 두 인형 사이 위층에 얹는다. 가운데끼리 13%씩 떨어져 집게로 하나씩 겨눌 수 있다 */
function clawSpots(n){ var low = [11, 37, 63, 89], up = shuffle([24, 50, 76]), s = low.slice(0, n).map(function(x){ return { x: x, top: false }; }); while(s.length < n) s.push({ x: up[s.length - 4], top: true }); return shuffle(s); }
/* 집게 한 걸음 4%(약 13px). 인형 한가운데와의 거리: 3.2% 이하 = 제대로 잡음 · 6.5% 이하 = 잡다가 놓침 · 그 밖 = 헛집기 */
var CLAW_STEP = 4, CLAW_HIT = 3.2, CLAW_NEAR = 6.5;
/* 위층 인형은 아래 받치던 인형이 둘 다 없어지면 바닥으로 내려온다 */
function clawTop(c, d){ return d.top && c.dolls.some(function(b){ return !b.top && !b.gone && Math.abs(b.cx - d.cx) < 14; }); }
function clawNew(){
  var p = prof(), P = pool();
  var labs = labelsOf(P);
  var mission = pick(labs.filter(function(l){ return P.filter(function(x){ return x.ans === l; }).length >= 2; }).concat([]) .length ? labs.filter(function(l){ return P.filter(function(x){ return x.ans === l; }).length >= 2; }) : labs);
  var good = shuffle(P.filter(function(x){ return x.ans === mission; }));
  var goal = Math.max(1, Math.min(p.clawTargets, good.length));
  var nGood = Math.min(good.length, goal + 1);
  var bad = P.filter(function(x){ return wrongFor(x, mission); }); /* 통용되는 낱말은 틀린 인형으로 넣지 않는다 */
  var traps = shuffle(bad.filter(function(x){ return x.trap; })), plain = shuffle(bad.filter(function(x){ return !x.trap; }));
  var words = good.slice(0, nGood), seen = {};
  words.forEach(function(x){ seen[x.w] = 1; });
  while(words.length < 6 && (traps.length || plain.length)){
    var x = (traps.length && Math.random() < p.trap) ? traps.shift() : (plain.shift() || traps.shift());
    if(x && !seen[x.w]){ seen[x.w] = 1; words.push(x); }
  }
  words = shuffle(words);
  var spot = clawSpots(words.length);
  return { id: "claw", p: p, mission: mission, pos: 50, st: null, stX: 0, tries: p.clawTry, maxTries: p.clawTry, goal: goal, wins: 0, busy: false, drop: false, held: null, miss: [],
    dolls: words.map(function(x, i){ return { x: x, k: i % 3, c: DCOL[i % DCOL.length], gone: false, cx: spot[i].x, top: spot[i].top }; }) };
}
function clawHTML(){
  var c = S.g;
  var coin = '<circle cx="12" cy="12" r="10" fill="#ffc928" stroke="#d9a000" stroke-width="2"/><path d="M12 7v10M9 9h5a2 2 0 0 1 0 4h-4a2 2 0 0 0 0 4h5" stroke="#d9a000" stroke-width="2" fill="none" stroke-linecap="round"/>';
  var hud = '<span class="m2-coins" aria-label="남은 기회 ' + c.tries + '">' + new Array(c.maxTries).join(",").split(",").map(function(_, i){ return '<svg viewBox="0 0 24 24" class="' + (i < c.maxTries - c.tries ? "m2-used" : "") + '" aria-hidden="true">' + coin + '</svg>'; }).join("") + '</span>';
  var dolls = c.dolls.map(function(d, i){ return '<div class="m2-doll' + (clawTop(c, d) ? " m2-upper" : "") + (d.gone ? " m2-gone" : "") + '" id="m2d' + i + '" style="left:' + d.cx + '%">' + DOLL(d.k, d.c) + '<span>' + e(d.x.w) + '</span></div>'; }).join("");
  return shell("claw", hud, '<div class="m2-mission m2-disp">‘<em>' + e(c.mission) + '</em>’ 인형을 뽑아요 · 성공 <span id="m2cw">' + c.wins + '</span>/' + c.goal + '</div>' +
    '<div class="m2-machine"><div class="m2-marquee">' + new Array(10).join("<i></i>") + '</div>' +
      '<div class="m2-glass"><div class="m2-rail"></div>' +
        '<div class="m2-clawbox" id="m2cb" style="left:' + c.pos + '%"><span class="m2-rope"></span>' + CLAW + '</div>' +
        '<div class="m2-pile">' + dolls + '</div></div></div>' +
    '<div class="m2-ctrl"><button class="m2-round" data-m2="mv" data-d="-1" aria-label="집게 왼쪽으로">' + ARR(-1) + '</button><button class="m2-round" data-m2="mv" data-d="1" aria-label="집게 오른쪽으로">' + ARR(1) + '</button><button class="m2-grab" data-m2="grab">집기!</button></div>');
}
function clawBar(){ var bar = $("m2tbar"); if(bar) bar.style.width = S.g.tries / S.g.maxTries * 100 + "%"; }
function clawStart(){ clawBar(); }
function clawMove(d){
  var c = S.g; if(!c || c.id !== "claw" || c.busy) return;
  var n = Math.max(6, Math.min(94, c.pos + d * CLAW_STEP)); if(n === c.pos) return;
  c.pos = n; beep("tap"); var cb = $("m2cb"); if(cb) cb.style.left = c.pos + "%";
}
/* 집게에서 가장 가까운 인형 */
function clawNearest(c){ var b = -1, m = 999; c.dolls.forEach(function(d, i){ var x = Math.abs(d.cx - c.pos); if(!d.gone && x < m){ m = x; b = i; } }); return { i: b, off: m }; }
function clawGrab(){
  var c = S.g; if(c.busy || c.tries <= 0) return;
  c.busy = true; c.tries--; clawBar();
  var n = clawNearest(c), i = n.i, d = c.dolls[i], kind = n.off <= CLAW_HIT ? "hit" : n.off <= CLAW_NEAR ? "near" : "miss";
  var cb = $("m2cb"), el = $("m2d" + i), pile = cb && cb.parentNode, coins = root.querySelectorAll(".m2-coins svg");
  if(coins[c.maxTries - c.tries - 1]) coins[c.maxTries - c.tries - 1].classList.add("m2-used");
  /* 줄 길이: 잡을 인형의 머리까지, 헛집으면 바닥 가까이까지 */
  var deep = pile ? pile.clientHeight - 104 : 168;
  if(kind !== "miss" && el && pile) deep = el.getBoundingClientRect().top - pile.getBoundingClientRect().top - 28;
  if(cb){ cb.style.setProperty("--rope", Math.round(deep) + "px"); cb.classList.add("m2-drop"); }
  function same(ms, fn){ later(function(){ if(S.g === c) fn(); }, ms); }
  function end(ms, msg){ same(ms, function(){ c.busy = false; draw(); clawBar(); if(c.wins >= c.goal || c.tries <= 0) clawEnd(); else if(msg) toast2(msg); }); }
  function hold(cls){ /* 인형을 집게에 매달고 바닥 자리는 비운다 */
    var h = document.createElement("span"); h.className = "m2-held" + (cls ? " " + cls : ""); h.innerHTML = DOLL(d.k, d.c); h.style.setProperty("--fall", Math.round(deep - 30) + "px");
    if(cb){ cb.appendChild(h); cb.classList.remove("m2-drop"); } if(el) el.classList.add("m2-gone");
  }
  same(650, function(){
    if(kind === "hit" && d.x.ans === c.mission){ d.gone = true; c.wins++; beep("ok"); hold(""); end(1100); }
    else if(kind === "near"){
      hold("m2-lose"); if(cb) cb.classList.add("m2-sway");
      same(850, function(){ beep("bad"); });
      same(1300, function(){ if(el){ el.classList.remove("m2-gone"); el.classList.add("m2-land"); } });
      end(1650, "아슬아슬하게 놓쳤어요! 인형 한가운데에 맞춰 봐요");
    } else {
      if(kind === "hit"){ c.miss.push({ w: d.x.w, a: d.x.ans, trap: d.x.trap }); if(el) el.classList.add("m2-wobble"); }
      beep("bad"); if(cb) cb.classList.remove("m2-drop");
      end(750, kind === "hit" ? "미션 인형이 아니에요" : "헛집었어요! 인형 위로 옮겨 봐요");
    }
  });
}
/* ◀ ▶ 꾹 누르기: 0.35초 뒤부터 0.11초마다 한 걸음 */
var mvHold = null;
function mvStop(){ clearTimeout(mvHold); mvHold = null; window.removeEventListener("blur", mvStop); }
function mvDown(ev){
  var b = ev.target.closest ? ev.target.closest('[data-m2="mv"]') : null; if(!b || ev.button) return; mvStop();
  window.addEventListener("blur", mvStop); /* 누른 채 다른 탭·앱으로 가도 멈춘다. 손을 떼면 mvStop이 함께 지운다 */
  var d = +b.getAttribute("data-d"); mvHold = setTimeout(function rep(){ if(!root || root.hidden || !b.isConnected) return mvStop(); clawMove(d); mvHold = setTimeout(rep, 110); }, 350);
}
/* 별: 첫 번째 기회에 뽑으면 3개, 두 번째 2개, 세 번째 1개 */
function clawEnd(){ var c = S.g; var won = c.wins >= c.goal; finish("claw", c.wins * 50, won ? 1 + c.tries : 0, c.wins ? "인형 " + c.wins + "개 획득!" : "아쉽게 놓쳤어요", c.miss, won); }

/* ---------- 그리기 ---------- */
var NEW = { mole: moleNew, mem: memNew, relay: relayNew, pet: petNew, claw: clawNew };
var VIEW = { mole: moleHTML, mem: memHTML, relay: relayHTML, pet: petHTML, claw: clawHTML };
var START = { mole: moleStart, mem: memStart, relay: relayStart, pet: petStart, claw: clawStart };
function draw(){
  if(!root) return;
  var html = S.screen === "hub" ? hubHTML() : VIEW[S.screen]();
  if(S.modal && S.modal.kind === "start") html += startModal(S.screen);
  if(S.modal && S.modal.kind === "result") html += resultModal();
  root.setAttribute("data-tp", S.ctx.topic);
  root.firstChild.innerHTML = html;
  if(S.screen !== "hub" && S.modal){ var b = $("m2tbar"); if(b) b.style.width = S.modal.kind === "start" ? "100%" : "0%"; }
}
function openGame(id, d){
  clearAll();
  var t = tierOpen(id);
  S.d = Math.max(1, Math.min(d || (tierGet(id, S.ctx.level, S.ctx.topic) + 1), t + 1, 5));
  S.screen = id; S.g = NEW[id](); S.modal = { kind: "start" }; draw();
}
function go(){ S.modal = null; draw(); START[S.screen](); }

function onClick(ev){
  var t = ev.target.closest ? ev.target.closest("[data-m2]") : null; if(!t || !root.contains(t)) return;
  unlockAudio();
  var a = t.getAttribute("data-m2");
  if(a === "close"){ close(); return; }
  if(a === "open"){ beep("tap"); openGame(t.getAttribute("data-g")); }
  else if(a === "locked"){ beep("bad"); toast2("길에서 앞의 버튼 3개를 깨면 열려요"); }
  else if(a === "go"){ beep("tap"); go(); }
  else if(a === "quit"){ if(S.fromMap){ close(); return; } clearAll(); S.screen = "hub"; S.g = null; S.modal = null; draw(); }
  else if(a === "again"){ openGame(S.modal.id, S.modal.d); go(); }
  else if(a === "next"){ openGame(S.modal.id, S.modal.d + 1); }
  else if(a === "diff"){ openGame(S.screen, parseInt(t.getAttribute("data-v"), 10)); beep("tap"); }
  else if(a === "explain"){ S.modal.show = true; draw(); }
  else if(a === "sound"){ store.set(K.sound, soundOn() ? "0" : "1"); draw(); }
  else if(a === "level"){ S.ctx.level = parseInt(t.getAttribute("data-v"), 10); beep("tap"); draw(); }
  else if(a === "topic"){ S.ctx.topic = t.getAttribute("data-v"); beep("tap"); draw(); }
  else if(a === "hero"){
    S.line = (S.line + 1) % LINES.length; beep("tap");
    $("m2bubble").textContent = LINES[S.line];
    var h = $("m2hero"); h.innerHTML = SQ("happy"); h.classList.remove("m2-bounce"); void h.offsetWidth; h.classList.add("m2-bounce");
    setTimeout(function(){ if($("m2hero") === h) h.innerHTML = SQ(); }, 700);
  }
  else if(a === "hit") moleHit(+t.getAttribute("data-i"));
  else if(a === "flip") memFlip(+t.getAttribute("data-i"));
  else if(a === "ans") relayAns(t.getAttribute("data-v"));
  else if(a === "pet") petTap();
  else if(a === "crack") petCrack();
  else if(a === "pq") petPick(t.getAttribute("data-v"));
  else if(a === "mv") clawMove(+t.getAttribute("data-d"));
  else if(a === "grab") clawGrab();
}
function open(game, ctx, fromMap){
  if(!root){
    root = document.createElement("div"); root.id = "mg2"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "문법 미니게임");
    root.innerHTML = '<div class="m2-app"></div>';
    document.body.appendChild(root);
    root.addEventListener("click", onClick);
    root.addEventListener("pointerdown", mvDown); ["pointerup", "pointercancel", "pointerleave"].forEach(function(n){ root.addEventListener(n, mvStop); });
    root.addEventListener("contextmenu", function(ev){ if(ev.target.closest && ev.target.closest('[data-m2="mv"]')) ev.preventDefault(); });
  }
  clearAll();
  if(ctx){ S.ctx.level = ctx.level || 1; S.ctx.topic = (ctx.topic === "special" || !ctx.topic) ? "pos" : ctx.topic; }
  S.screen = "hub"; S.g = null; S.modal = null; S.fromMap = !!fromMap;
  root.hidden = false; document.documentElement.style.overflow = "hidden";
  draw();
  if(game && NEW[game]) openGame(game);
}
function close(){
  mvStop(); clearAll(); if(root) root.hidden = true; document.documentElement.style.overflow = "";
  S.screen = "hub"; S.g = null; S.modal = null;
  try{ keepScroll = true; render(); }catch(err){}
}
/* 길 옆 캐릭터 — 누르면 그 게임이 열린다 */
var SIDE = {
  mole: function(){ return '<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="90" rx="40" ry="9" fill="#4a2f1d"/><g transform="translate(6 0) scale(.88)">' + inner(MOLE) + '</g></svg>'; },
  mem: function(){ return MEMART; },
  relay: function(){ return boyPic("happy"); },
  pet: function(){ return SQ("happy"); },
  claw: function(){ return '<svg viewBox="0 0 50 50" aria-hidden="true">' + inner(DOLL(1, "#ff9ab2")) + '</svg>'; }
};
function sideHTML(game, level, topic, side){
  var g = G(game), t = tierGet(game, level, topic);
  return '<button class="pchar pchar-' + side + '" data-act="mg2-open" data-game="' + game + '" data-lv="' + level + '" data-tp="' + topic + '" aria-label="' + g.name + ' 게임 · 난이도 ' + t + '/5 클리어">' +
    '<span class="pchar-art">' + SIDE[game]() + '</span><span class="pchar-name">' + g.name + '</span>' +
    '<span class="pchar-stars">' + starsRow(t) + '</span></button>';
}
var ORDER = ["mole", "mem", "relay", "pet", "claw"];
window.MG_VER = MG_VER;
window.MG2 = { open: open, close: close, sideHTML: sideHTML, order: ORDER, tier: tierGet, icon: mgIcon, _state: S };
})();
