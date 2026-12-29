(function () {
  'use strict';

  var KEY = 'kgchk_v4.v1.avatar.v1';
  var CHAR_LIST = [
    { id: 'student', name: '서윤', ic: '🙋‍♀️', free: true,  price: 0 },
    { id: 'hajun',   name: '하준', ic: '🙋‍♂️', free: true,  price: 0 },
    { id: 'panda',   name: '팬더', ic: '🐼',   free: true,  price: 0 },
    { id: 'minji',   name: '민지', ic: '👱‍♀️', free: false, price: 150 },
    { id: 'doyun',   name: '도윤', ic: '🧑',   free: false, price: 150 },
    { id: 'sora',    name: '소라', ic: '🎀',   free: false, price: 180 },
    { id: 'jihu',    name: '지후', ic: '📘',   free: false, price: 180 },
    { id: 'yeona',   name: '연아', ic: '🌸',   free: false, price: 220 },
    { id: 'taemin',  name: '태민', ic: '⚡',   free: false, price: 220 }
  ];
  var CHAR_IDS = CHAR_LIST.map(function(c){ return c.id; });
  function isValidChar(id){ return CHAR_IDS.indexOf(id) >= 0; }
  function charMeta(id){
    for(var i = 0; i < CHAR_LIST.length; i++) if(CHAR_LIST[i].id === id) return CHAR_LIST[i];
    return CHAR_LIST[0];
  }

  var LOOK_NAMES = ['기본', '밤색 · 호박빛 눈', '차콜 · 잿빛 눈', '애쉬 · 올리브빛 눈'];
  var looks = Array(2).fill(LOOK_NAMES);
  var hairFilters = [
    ['', 'sepia(.48) saturate(1.25) brightness(.95)', 'saturate(.12) brightness(.76)', 'saturate(.56) hue-rotate(27deg) brightness(1.24)'],
    ['', 'sepia(.32) saturate(1.24) brightness(1.16)', 'saturate(.16) brightness(.72)', 'sepia(.42) saturate(.74) brightness(1.26)']
  ];
  /* 신규 6종 SVG 캐릭터 전용 머리색·눈색 팔레트 (모든 머리 파츠가 동일한 gradient/fill 공유 → 부분 미적용 0%) */
  var HAIR_PAL = [
    { top: '#4A3634', mid: '#3A2826', bot: '#2A1C1A', hi: '#785A56', eye: '#3B2C2A' },
    { top: '#8B5A2B', mid: '#6E421B', bot: '#4F2D12', hi: '#B9834E', eye: '#8C5A1B' },
    { top: '#4F5563', mid: '#3A3F4B', bot: '#272B35', hi: '#7F879A', eye: '#4F5B70' },
    { top: '#A99B87', mid: '#8C7E6A', bot: '#6D6150', hi: '#CFC3B0', eye: '#6D7A4F' }
  ];
  var OUTFIT_PAL = [
    ['#638477', '#769386', '#4C6D64'],
    ['#445976', '#5E7190', '#344963'],
    ['#77937D', '#8EA792', '#5B7867'],
    ['#A3866E', '#B69A80', '#866A55']
  ];
  var outfits = ['기본색', '네이비', '세이지', '따뜻한 베이지'];
  var accessories = ['둥근 안경','사각 안경','둥근 반투명 선글라스','사각 반투명 선글라스','둥근 검정 선글라스','사각 검정 선글라스','반짝이 안경','별가루']; /* 6·7은 움직이는 소품(초록 점) */

  /* M120: 캐릭터별 전용 액세서리 카탈로그 및 1:1 썸네일/SVG 렌더링 */
  var CHAR_ACCESSORIES = {
    panda: [
      { name: '대나무 모자', ic: '👒', kind: 'p-hat' },
      { name: '빨간 리본', ic: '🎀', kind: 'p-ribbon' },
      { name: '초록 나뭇잎', ic: '🍃', kind: 'p-leaf' },
      { name: '대나무 가지', ic: '🎋', kind: 'p-bamboo' },
      { name: '둥근 선글라스', ic: '🕶', kind: 'p-sun' },
      { name: '꽃 핀', ic: '🌸', kind: 'p-flower' },
      { name: '반짝이 별', ic: '✨', kind: 'p-spark' },
      { name: '황금 별가루', ic: '🌟', kind: 'p-star' }
    ],
    student: [
      { name: '둥근 안경', ic: '👓', kind: 'g-0' },
      { name: '사각 안경', ic: '🤓', kind: 'g-1' },
      { name: '둥근 반투명 선글라스', ic: '🕶', kind: 'g-2' },
      { name: '사각 반투명 선글라스', ic: '🕶', kind: 'g-3' },
      { name: '둥근 검정 선글라스', ic: '🕶', kind: 'g-4' },
      { name: '사각 검정 선글라스', ic: '🕶', kind: 'g-5' },
      { name: '반짝이 안경', ic: '✨', kind: 'g-6' },
      { name: '별가루', ic: '🌟', kind: 'g-7' }
    ],
    hajun: [
      { name: '둥근 안경', ic: '👓', kind: 'g-0' },
      { name: '사각 안경', ic: '🤓', kind: 'g-1' },
      { name: '둥근 반투명 선글라스', ic: '🕶', kind: 'g-2' },
      { name: '사각 반투명 선글라스', ic: '🕶', kind: 'g-3' },
      { name: '둥근 검정 선글라스', ic: '🕶', kind: 'g-4' },
      { name: '사각 검정 선글라스', ic: '🕶', kind: 'g-5' },
      { name: '반짝이 안경', ic: '✨', kind: 'g-6' },
      { name: '별가루', ic: '🌟', kind: 'g-7' }
    ],
    minji: [
      { name: '리본 머리핀', ic: '🎀', kind: 'g-7' },
      { name: '사각 안경', ic: '🤓', kind: 'g-1' },
      { name: '둥근 반투명 선글라스', ic: '🕶', kind: 'g-2' },
      { name: '사각 반투명 선글라스', ic: '🕶', kind: 'g-3' },
      { name: '둥근 검정 선글라스', ic: '🕶', kind: 'g-4' },
      { name: '사각 검정 선글라스', ic: '🕶', kind: 'g-5' },
      { name: '반짝이 안경', ic: '✨', kind: 'g-6' },
      { name: '별가루', ic: '🌟', kind: 'g-7' }
    ],
    doyun: [
      { name: '둥근 안경', ic: '👓', kind: 'g-0' },
      { name: '사각 안경', ic: '🤓', kind: 'g-1' },
      { name: '둥근 반투명 선글라스', ic: '🕶', kind: 'g-2' },
      { name: '사각 반투명 선글라스', ic: '🕶', kind: 'g-3' },
      { name: '둥근 검정 선글라스', ic: '🕶', kind: 'g-4' },
      { name: '사각 검정 선글라스', ic: '🕶', kind: 'g-5' },
      { name: '반짝이 안경', ic: '✨', kind: 'g-6' },
      { name: '별가루', ic: '🌟', kind: 'g-7' }
    ],
    sora: [
      { name: '둥근 안경', ic: '👓', kind: 'g-0' },
      { name: '사각 안경', ic: '🤓', kind: 'g-1' },
      { name: '둥근 반투명 선글라스', ic: '🕶', kind: 'g-2' },
      { name: '사각 반투명 선글라스', ic: '🕶', kind: 'g-3' },
      { name: '둥근 검정 선글라스', ic: '🕶', kind: 'g-4' },
      { name: '사각 검정 선글라스', ic: '🕶', kind: 'g-5' },
      { name: '반짝이 안경', ic: '✨', kind: 'g-6' },
      { name: '별가루', ic: '🌟', kind: 'g-7' }
    ],
    jihu: [
      { name: '둥근 안경', ic: '👓', kind: 'g-0' },
      { name: '사각 안경', ic: '🤓', kind: 'g-1' },
      { name: '둥근 반투명 선글라스', ic: '🕶', kind: 'g-2' },
      { name: '사각 반투명 선글라스', ic: '🕶', kind: 'g-3' },
      { name: '둥근 검정 선글라스', ic: '🕶', kind: 'g-4' },
      { name: '사각 검정 선글라스', ic: '🕶', kind: 'g-5' },
      { name: '반짝이 안경', ic: '✨', kind: 'g-6' },
      { name: '별가루', ic: '🌟', kind: 'g-7' }
    ],
    yeona: [
      { name: '꽃 머리핀', ic: '🌸', kind: 'g-7' },
      { name: '사각 안경', ic: '🤓', kind: 'g-1' },
      { name: '둥근 반투명 선글라스', ic: '🕶', kind: 'g-2' },
      { name: '사각 반투명 선글라스', ic: '🕶', kind: 'g-3' },
      { name: '둥근 검정 선글라스', ic: '🕶', kind: 'g-4' },
      { name: '사각 검정 선글라스', ic: '🕶', kind: 'g-5' },
      { name: '반짝이 안경', ic: '✨', kind: 'g-6' },
      { name: '별가루', ic: '🌟', kind: 'g-7' }
    ],
    taemin: [
      { name: '둥근 안경', ic: '👓', kind: 'g-0' },
      { name: '사각 안경', ic: '🤓', kind: 'g-1' },
      { name: '둥근 반투명 선글라스', ic: '🕶', kind: 'g-2' },
      { name: '사각 반투명 선글라스', ic: '🕶', kind: 'g-3' },
      { name: '둥근 검정 선글라스', ic: '🕶', kind: 'g-4' },
      { name: '사각 검정 선글라스', ic: '🕶', kind: 'g-5' },
      { name: '반짝이 안경', ic: '✨', kind: 'g-6' },
      { name: '별가루', ic: '🌟', kind: 'g-7' }
    ]
  };
  function accListFor(charId){
    return CHAR_ACCESSORIES[charId] || CHAR_ACCESSORIES.student;
  }
  function pandaExtraSVG(a, g, id){
    if(!a.extra || !a.extra.length) return '';
    var n = a.extra[0];
    if(n === 0) return '<g class="kgav-panda-prop"><ellipse cx="120" cy="84" rx="56" ry="11" fill="#FDE68A" stroke="#B45309" stroke-width="2.4"/><path d="M74 84 Q120 34 166 84 Z" fill="#FCD34D" stroke="#B45309" stroke-width="2.4"/><path d="M84 74 Q120 66 156 74" fill="none" stroke="#16A34A" stroke-width="5" stroke-linecap="round"/></g>';
    if(n === 1) return '<g class="kgav-panda-prop"><path d="M72 90 L52 76 Q46 90 52 104 Z M72 90 L92 76 Q98 90 92 104 Z" fill="#F43F5E" stroke="#9F1239" stroke-width="2"/><circle cx="72" cy="90" r="6" fill="#FDA4AF" stroke="#9F1239" stroke-width="2"/></g>';
    if(n === 2) return '<g class="kgav-panda-prop"><path d="M120 76 Q116 56 128 46" fill="none" stroke="#15803D" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="136" cy="54" rx="14" ry="7" transform="rotate(-24 136 54)" fill="#4ADE80" stroke="#15803D" stroke-width="1.8"/></g>';
    if(n === 3) return '<g class="kgav-panda-prop"><path d="M168 256 L198 176" stroke="#15803D" stroke-width="6" stroke-linecap="round"/><ellipse cx="192" cy="196" rx="13" ry="5.5" transform="rotate(-35 192 196)" fill="#4ADE80" stroke="#15803D" stroke-width="1.5"/><ellipse cx="204" cy="182" rx="11" ry="5" transform="rotate(15 204 182)" fill="#86EFAC" stroke="#15803D" stroke-width="1.5"/></g>';
    if(n === 4) return '<g class="kgav-eyewear" data-char="panda" stroke-linecap="round"><ellipse cx="' + g.lx + '" cy="' + g.ey + '" rx="22" ry="16" fill="#1E2030" fill-opacity=".86" stroke="#11131A" stroke-width="3.2"/><ellipse cx="' + g.rx + '" cy="' + g.ey + '" rx="22" ry="16" fill="#1E2030" fill-opacity=".86" stroke="#11131A" stroke-width="3.2"/><path d="M' + (g.lx + 22) + ' ' + (g.ey - 2) + ' Q120 ' + (g.ey - 7) + ' ' + (g.rx - 22) + ' ' + (g.ey - 2) + '" fill="none" stroke="#11131A" stroke-width="3.2"/></g>';
    if(n === 5) return '<g class="kgav-panda-prop"><circle cx="164" cy="96" r="11" fill="#F9A8D4" stroke="#BE185D" stroke-width="1.8"/><circle cx="164" cy="96" r="4.5" fill="#FDE047"/></g>';
    if(n === 6) return '<g fill="#FFC53D" stroke="#E0A100" stroke-width="1.2"><path class="kgav-st" d="' + star(64, 52, 11) + '"/><path class="kgav-st" d="' + star(178, 56, 12) + '"/></g>';
    if(n === 7) return stardust(a, g);
    return '';
  }


  /* 캐릭터별 개별 소품 좌표/크기 보정 맵 (총 8종) */
  var geom = {
    student: {
      w:251, h:300, cx:145, lx:109, rx:171, ey:140, lensW:21, lensH:17, hatX:123, earY:158, ex1:71, ex2:196,
      iris:[[109,143],[171,137]],
      /* 머리 전체(앞머리·옆머리·뒷머리 하단까지 확장, 구멍 제거) */
      hair:'M0 0H251V212H186L180 198Q208 176 208 144Q212 104 166 56Q162 96 122 120L84 116L76 144Q60 142 58 156Q54 180 90 186L98 202L74 214H0Z',
      cloth:'M0 216L77 205L111 207L125 222L140 226L158 222L165 211L190 207L251 222V300H0Z',
      clothing:['','hue-rotate(203deg) saturate(.66) brightness(.82)','hue-rotate(100deg) saturate(.55) brightness(1.12)','sepia(.50) saturate(.78) brightness(1.30)']
    },
    hajun: {
      w:229, h:300, cx:117, lx:83, rx:151, ey:136, lensW:22, lensH:17, hatX:111, earY:155, ex1:50, ex2:184,
      iris:[[83,139],[152,136]],
      /* 옆머리·뒷머리 아래쪽까지 확장해 머리색 미적용 구간 제거 */
      hair:'M0 0H229V168H182Q182 142 174 116L152 84L130 66L121 76L122 108L110 103L91 80Q74 108 58 124L50 156L46 168H0Z',
      cloth:'M0 205L81 194L93 201L91 214L98 221L119 229L144 216L148 200L169 202L229 224V300H0Z',
      clothing:['','hue-rotate(43deg) saturate(.73) brightness(.82)','hue-rotate(250deg) saturate(.72) brightness(1.07)','sepia(.50) saturate(.66) brightness(1.35)']
    },
    minji:  { w:240, h:300, cx:120, lx:90,  rx:150, ey:136, lensW:20, lensH:16, hatX:120, svg:true, style:'ponytail' },
    doyun:  { w:240, h:300, cx:120, lx:89,  rx:151, ey:134, lensW:21, lensH:16, hatX:120, svg:true, style:'wavy' },
    sora:   { w:240, h:300, cx:120, lx:92,  rx:148, ey:140, lensW:19, lensH:15, hatX:120, svg:true, style:'twintail' },
    jihu:   { w:240, h:300, cx:120, lx:88,  rx:152, ey:133, lensW:21, lensH:16, hatX:120, svg:true, style:'dandy' },
    yeona:  { w:240, h:300, cx:120, lx:91,  rx:149, ey:138, lensW:20, lensH:16, hatX:120, svg:true, style:'long' },
    taemin: { w:240, h:300, cx:120, lx:87,  rx:153, ey:132, lensW:21, lensH:16, hatX:120, svg:true, style:'sporty' },
    panda:  { w:240, h:300, cx:120, lx:88,  rx:152, ey:138, lensW:22, lensH:17, hatX:120, svg:true, style:'panda' }
  };

  var draft = null, session = null, host = null, opener = null, onSave = null, serial = 0;
  var curTab = 1, TABS = [['캐릭터','🙋'],['외모','🎨'],['옷','👕'],['소품','✨']];
  var hist = [], hi = -1, onlyOwned = false;

  function bounded(n, max, fallback) {
    return Number.isInteger(n) && n >= 0 && n < max ? n : fallback;
  }
  function clean(a) {
    if (!a || typeof a !== 'object' || (a.version !== 1 && a.version !== 2) || !isValidChar(a.gender)) return null;
    var extras=Array.isArray(a.extra)?a.extra:[];
    if(a.version===1) extras=extras.filter(function(n){return n===1||n===2;}).map(function(n){return n-1;});
    extras=extras.filter(function(n){return bounded(n,8,-1)!==-1;}).slice(0,1);
    return {version:2,gender:a.gender,look:bounded(a.look,4,0),outfit:bounded(a.outfit,4,0),extra:extras};
  }
  /* 저장은 상점과 같은 길로(점검 주소에서는 기기에 남기지 않음) */
  function getRaw(){ return window.KGShop ? KGShop.get(KEY) : window.localStorage.getItem(KEY); }
  function putRaw(v){ try{ if(window.KGShop) KGShop.put(KEY,v); else window.localStorage.setItem(KEY,v); }catch(_){} }
  function read() {
    try {
      var raw=JSON.parse(getRaw()), profile=clean(raw);
      if(profile && raw.version===1){ putRaw(JSON.stringify(profile)); }
      return profile||session;
    } catch (_) { return session; }
  }

  /* 신규 6종 캐릭터 벡터 일러스트 — 모든 머리 부위(data-hair="1")가 단일 hairGrad 사용 */
  function drawSvgChar(a, g, id, mood) {
    var hp = HAIR_PAL[a.look] || HAIR_PAL[0];
    var op = OUTFIT_PAL[a.outfit] || OUTFIT_PAL[0];
    var skin = '#FFE1CB', skinShade = '#F2C3A5', line = '#4A3A36';
    var grad = '<linearGradient id="' + id + 'hg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + hp.top + '"/>' +
      '<stop offset="55%" stop-color="' + hp.mid + '"/>' +
      '<stop offset="100%" stop-color="' + hp.bot + '"/>' +
      '</linearGradient>';
    var hf = 'url(#' + id + 'hg)';
    var backHair = '', frontHair = '';
    if (g.style === 'ponytail') {
      backHair = '<path data-hair="1" d="M168 84 Q212 72 216 128 Q218 168 192 198 Q186 164 176 144 Q170 124 162 104 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<ellipse cx="176" cy="96" rx="10" ry="12" fill="#F46E7D" stroke="' + line + '" stroke-width="2"/>' +
        '<path data-hair="1" d="M58 148 Q56 90 120 62 Q184 90 182 148 Q182 196 166 204 H74 Q58 196 58 148 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4"/>';
      frontHair = '<path data-hair="1" d="M62 122 Q68 62 120 56 Q172 62 178 122 Q158 96 140 108 Q128 90 112 108 Q96 92 78 118 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path data-hair="1" d="M114 57 Q122 36 134 52" fill="none" stroke="' + hp.mid + '" stroke-width="5" stroke-linecap="round"/>';
    } else if (g.style === 'wavy') {
      backHair = '<path data-hair="1" d="M52 138 Q50 72 120 58 Q190 72 188 138 Q188 176 168 184 H72 Q52 176 52 138 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4"/>';
      frontHair = '<path data-hair="1" d="M56 124 Q58 64 120 52 Q182 64 184 124 Q168 94 150 110 Q134 86 116 112 Q98 88 82 110 Q70 98 56 124 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path data-hair="1" d="M84 74 Q120 62 154 74" fill="none" stroke="' + hp.hi + '" stroke-width="4" stroke-linecap="round" opacity=".55"/>';
    } else if (g.style === 'twintail') {
      backHair = '<path data-hair="1" d="M64 114 Q28 112 24 166 Q22 204 48 220 Q58 192 64 168 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path data-hair="1" d="M176 114 Q212 112 216 166 Q218 204 192 220 Q182 192 176 168 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<circle cx="60" cy="116" r="9" fill="#FFC531" stroke="' + line + '" stroke-width="2"/><circle cx="180" cy="116" r="9" fill="#FFC531" stroke="' + line + '" stroke-width="2"/>' +
        '<path data-hair="1" d="M58 148 Q58 76 120 62 Q182 76 182 148 Q182 194 164 202 H76 Q58 194 58 148 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4"/>';
      frontHair = '<path data-hair="1" d="M64 128 Q68 68 120 60 Q172 68 176 128 Q160 104 142 114 Q128 96 112 114 Q92 98 78 122 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>';
    } else if (g.style === 'dandy') {
      backHair = '<path data-hair="1" d="M54 134 Q54 68 120 56 Q186 68 186 134 Q186 172 170 182 H70 Q54 172 54 134 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4"/>';
      frontHair = '<path data-hair="1" d="M58 122 Q64 58 120 52 Q178 58 182 122 Q166 96 146 102 Q130 92 108 106 Q86 98 72 118 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path data-hair="1" d="M126 55 Q150 66 164 88" fill="none" stroke="' + hp.hi + '" stroke-width="3.5" stroke-linecap="round" opacity=".5"/>';
    } else if (g.style === 'long') {
      backHair = '<path data-hair="1" d="M50 132 Q48 64 120 54 Q192 64 190 132 L198 250 Q178 264 156 254 L144 206 H96 L84 254 Q62 264 42 250 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>';
      frontHair = '<path data-hair="1" d="M62 124 Q64 62 120 54 Q176 62 178 124 Q162 100 144 108 Q128 88 112 108 Q96 96 76 118 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M150 96 L160 88 L168 96 L160 104 Z" fill="#F9A8D4" stroke="' + line + '" stroke-width="1.6"/>';
    } else {
      /* sporty */
      backHair = '<path data-hair="1" d="M54 132 Q54 68 120 56 Q186 68 186 132 Q184 166 168 176 H72 Q56 166 54 132 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4"/>';
      frontHair = '<path data-hair="1" d="M56 122 L66 74 L84 82 L98 48 L118 68 L138 44 L156 76 L176 68 L184 122 Q168 94 148 106 Q130 84 114 106 Q92 86 72 114 Z" fill="' + hf + '" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path data-hair="1" d="M98 78 Q120 66 144 76" fill="none" stroke="' + hp.hi + '" stroke-width="3.6" stroke-linecap="round" opacity=".5"/>';
    }

    var eyes = '';
    if (mood === 'joy') {
      eyes = '<path d="M' + (g.lx - 11) + ' ' + g.ey + ' Q' + g.lx + ' ' + (g.ey - 12) + ' ' + (g.lx + 11) + ' ' + g.ey + '" fill="none" stroke="' + line + '" stroke-width="3.6" stroke-linecap="round"/>' +
        '<path d="M' + (g.rx - 11) + ' ' + g.ey + ' Q' + g.rx + ' ' + (g.ey - 12) + ' ' + (g.rx + 11) + ' ' + g.ey + '" fill="none" stroke="' + line + '" stroke-width="3.6" stroke-linecap="round"/>';
    } else if (mood === 'sad') {
      eyes = '<circle cx="' + g.lx + '" cy="' + g.ey + '" r="8.5" fill="' + hp.eye + '"/><circle cx="' + g.rx + '" cy="' + g.ey + '" r="8.5" fill="' + hp.eye + '"/>' +
        '<circle cx="' + (g.lx - 3) + '" cy="' + (g.ey - 3) + '" r="2.6" fill="#fff"/><circle cx="' + (g.rx - 3) + '" cy="' + (g.ey - 3) + '" r="2.6" fill="#fff"/>' +
        '<path d="M' + (g.lx - 4) + ' ' + (g.ey + 11) + ' Q' + (g.lx - 6) + ' ' + (g.ey + 22) + ' ' + (g.lx - 2) + ' ' + (g.ey + 26) + '" fill="none" stroke="#72BDEA" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="M' + (g.rx + 4) + ' ' + (g.ey + 11) + ' Q' + (g.rx + 6) + ' ' + (g.ey + 22) + ' ' + (g.rx + 2) + ' ' + (g.ey + 26) + '" fill="none" stroke="#72BDEA" stroke-width="3.2" stroke-linecap="round"/>';
    } else {
      eyes = '<ellipse cx="' + g.lx + '" cy="' + g.ey + '" rx="8.5" ry="9.5" fill="' + hp.eye + '"/><ellipse cx="' + g.rx + '" cy="' + g.ey + '" rx="8.5" ry="9.5" fill="' + hp.eye + '"/>' +
        '<circle cx="' + (g.lx - 3) + '" cy="' + (g.ey - 3.5) + '" r="3" fill="#fff"/><circle cx="' + (g.rx - 3) + '" cy="' + (g.ey - 3.5) + '" r="3" fill="#fff"/>' +
        '<circle cx="' + (g.lx + 2.5) + '" cy="' + (g.ey + 3.5) + '" r="1.4" fill="#fff" opacity=".8"/><circle cx="' + (g.rx + 2.5) + '" cy="' + (g.ey + 3.5) + '" r="1.4" fill="#fff" opacity=".8"/>';
    }

    var mouth = mood === 'joy'
      ? '<path d="M106 168 Q120 186 134 168 Z" fill="#E36D75" stroke="' + line + '" stroke-width="2.4" stroke-linejoin="round"/>'
      : mood === 'glad'
      ? '<path d="M108 168 Q120 180 132 168" fill="none" stroke="' + line + '" stroke-width="2.8" stroke-linecap="round"/>'
      : mood === 'sad'
      ? '<path d="M109 177 Q120 167 131 177" fill="none" stroke="' + line + '" stroke-width="2.8" stroke-linecap="round"/>'
      : '<path d="M111 172 H129" fill="none" stroke="' + line + '" stroke-width="2.6" stroke-linecap="round"/>';

    var brow = (mood === 'down' || mood === 'sad')
      ? '<path d="M' + (g.lx - 10) + ' ' + (g.ey - 17) + ' L' + (g.lx + 9) + ' ' + (g.ey - 22) + ' M' + (g.rx - 9) + ' ' + (g.ey - 22) + ' L' + (g.rx + 10) + ' ' + (g.ey - 17) + '" fill="none" stroke="' + hp.bot + '" stroke-width="2.6" stroke-linecap="round"/>'
      : '<path d="M' + (g.lx - 9) + ' ' + (g.ey - 19) + ' Q' + g.lx + ' ' + (g.ey - 23) + ' ' + (g.lx + 9) + ' ' + (g.ey - 19) + ' M' + (g.rx - 9) + ' ' + (g.ey - 19) + ' Q' + g.rx + ' ' + (g.ey - 23) + ' ' + (g.rx + 9) + ' ' + (g.ey - 19) + '" fill="none" stroke="' + hp.bot + '" stroke-width="2.4" stroke-linecap="round"/>';

    var body = '<path d="M38 298 Q42 232 94 214 L120 226 L146 214 Q198 232 202 298 Z" fill="' + op[0] + '" stroke="' + line + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M90 214 L120 244 L150 214 L142 204 H98 Z" fill="#FFFFFF" stroke="' + line + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M120 244 V298" fill="none" stroke="' + op[2] + '" stroke-width="2.4" opacity=".6"/>' +
      '<path d="M94 214 L108 242 M146 214 L132 242" fill="none" stroke="' + op[1] + '" stroke-width="3" stroke-linecap="round"/>';

    var sweat = (mood === 'plain' || mood === 'down')
      ? '<g transform="translate(174 128)"><g class="score-drop score-sweat"><path d="M0 1c2 5 5 8 5 12a5 5 0 0 1-10 0c0-4 3-7 5-12Z" fill="#72bdea" stroke="#4e91c7" stroke-width="1"/></g></g>'
      : '';

    return '<svg class="pose-art" viewBox="0 0 ' + g.w + ' ' + g.h + '" width="' + g.w + '" height="' + g.h + '" aria-hidden="true">' +
      '<defs>' + grad + '</defs>' +
      backHair +
      '<rect x="106" y="182" width="28" height="34" rx="10" fill="' + skinShade + '" stroke="' + line + '" stroke-width="2.2"/>' +
      body +
      '<circle cx="62" cy="146" r="11" fill="' + skin + '" stroke="' + line + '" stroke-width="2.2"/>' +
      '<circle cx="178" cy="146" r="11" fill="' + skin + '" stroke="' + line + '" stroke-width="2.2"/>' +
      '<path d="M64 134 Q64 78 120 78 Q176 78 176 134 Q176 196 120 198 Q64 196 64 134 Z" fill="' + skin + '" stroke="' + line + '" stroke-width="2.5"/>' +
      '<ellipse cx="82" cy="158" rx="10" ry="5.5" fill="#F99AA6" opacity=".45"/>' +
      '<ellipse cx="158" cy="158" rx="10" ry="5.5" fill="#F99AA6" opacity=".45"/>' +
      brow + eyes + mouth +
      frontHair +
      eyewear(a, g, id) +
      sweat +
      '</svg>';
  }

  function artLayer(a, g, id, base) {
    var hairFilter = hairFilters[a.gender === 'student' ? 0 : 1][a.look];
    var colors = OUTFIT_PAL;
    var c = colors[a.outfit], hoodie = '';
    if(a.gender === 'hajun'){
      var outline='M8 281Q12 250 40 231Q61 217 82 208L88 198Q94 198 96 210L99 216Q118 231 142 213L148 199Q153 196 158 205L162 210Q186 221 204 238Q219 255 224 282Q193 296 120 296Q50 296 8 281Z';
      hoodie='<defs><clipPath id="'+id+'hood"><path d="'+outline+'"/></clipPath><pattern id="'+id+'hoodgrain" width="7" height="6" patternUnits="userSpaceOnUse"><path d="M1 1l1 1m3 1 1 1M2 5h1" stroke="#fff9dd" stroke-width=".6" opacity=".15"/><path d="M6 1h1M1 3h1" stroke="#41342f" stroke-width=".6" opacity=".14"/></pattern></defs>'+
        '<g clip-path="url(#'+id+'hood)"><path d="'+outline+'" fill="'+c[0]+'"/>'+
        '<path d="'+outline+'" fill="url(#'+id+'hoodgrain)"/>'+
        '<path d="M80 214Q77 228 90 245Q106 251 120 263Q138 247 151 244Q161 231 161 213L151 200Q150 208 143 215Q118 236 98 219Q92 215 91 202Z" fill="'+c[1]+'" stroke="'+c[2]+'" stroke-width="2.1" stroke-linejoin="round"/>'+
        '<path d="M93 229Q108 240 120 250Q135 241 148 227M54 241q-10 15-11 43m131-43q10 17 12 44" fill="none" stroke="'+c[2]+'" stroke-width="1.7" stroke-linecap="round" opacity=".75"/>'+
        '<path d="M103 244q1 16-3 28m36-28q-1 17 3 28" fill="none" stroke="#e7dec8" stroke-width="2.5" stroke-linecap="round"/>'+
        '<path d="m100 272-.5 3m39.5-3 .5 3M87 288 99 278h42l12 10" fill="none" stroke="'+c[2]+'" stroke-width="1.7"/></g>'+
        '<path d="'+outline+'" fill="none" stroke="#5d5252" stroke-width="1.6" stroke-linejoin="round"/>';
    }
    var eye=['','#f3b46f','#acbadf','#b9c885'][a.look];
    var irises=eye?g.iris.map(function(pt){
      return '<ellipse cx="'+pt[0]+'" cy="'+pt[1]+'" rx="5.8" ry="7.7" fill="'+eye+'" fill-opacity=".28" style="mix-blend-mode:screen"/>';
    }).join(''):'';
    var headOnly = a.gender==='hajun' ? '<clipPath id="'+id+'head"><path d="M0 0H229V194H144Q141 197 141 207L143 213Q119 226 99 216L98 207Q98 198 94 194H0Z"/></clipPath>' : '';
    var hairLayer = '';
    if (hairFilter) {
      /* 전체 머리 영역에 단일 클립 + 명시적 크기 filter 적용 (부분 미적용 버그 방지) */
      hairLayer = '<g data-hair="1" clip-path="url(#'+id+'h)"><use href="#'+id+'b" style="filter:'+hairFilter+'"/></g>';
    }
    return '<defs><g id="'+id+'b">'+base+'</g><clipPath id="'+id+'h"><path clip-rule="evenodd" d="'+g.hair+'"/></clipPath><clipPath id="'+id+'c"><path d="'+g.cloth+'"/></clipPath>'+headOnly+'</defs><use href="#'+id+'b"'+(headOnly?' clip-path="url(#'+id+'head)"':'')+'/>'+
      hairLayer+
      irises+(a.gender==='hajun'?hoodie:a.outfit?'<g clip-path="url(#'+id+'c)"><use href="#'+id+'b" style="filter:'+g.clothing[a.outfit]+'"/></g>':'');
  }

  function star(x,y,s){ var q=s*.22; return 'M'+x+' '+(y-s)+'L'+(x+q)+' '+(y-q)+'L'+(x+s)+' '+y+'L'+(x+q)+' '+(y+q)+'L'+x+' '+(y+s)+'L'+(x-q)+' '+(y+q)+'L'+(x-s)+' '+y+'L'+(x-q)+' '+(y-q)+'Z'; }
  function stardust(a,g){
    var hx=g.hatX; return '<g fill="#FFC53D" stroke="#E0A100" stroke-width="1.2">'+[[hx-82,44,13],[hx+70,30,15],[hx-50,18,9],[hx+90,74,9],[hx-96,92,8]].map(function(p){return '<path class="kgav-st" d="'+star(Math.max(16,Math.min(g.w-16,p[0])),p[1],p[2])+'"/>';}).join('')+'</g>';
  }
  function eyewear(a,g,id) {
    if(!a.extra.length) return '';
    var n=a.extra[0], glint=n===6; if(n===7) return stardust(a,g); if(glint) n=0;
    var square=n%2===1, tint=Math.floor(n/2);
    var l=g.lx, r=g.rx, y=g.ey, w=g.lensW||21, h=square?(g.lensH||16)-1:(g.lensH||17)+1;
    var color=tint===0?'#52444c':'#34303e';
    function lens(x,y) {
      return square?'<rect x="'+(x-w)+'" y="'+(y-h)+'" width="'+(2*w)+'" height="'+(2*h)+'" rx="8"/>':
        '<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'"/>';
    }
    var shine=tint===2?'<defs><linearGradient id="'+id+'lens" x1="0%" y1="0%" x2="25%" y2="100%"><stop stop-color="#32313b"/><stop offset=".52" stop-color="#16151c"/><stop offset="1" stop-color="#08080d"/></linearGradient></defs>':'';
    return '<g class="kgav-eyewear" data-char="'+a.gender+'" data-lens="'+tint+'" stroke-linecap="round" stroke-linejoin="round">'+shine+
      '<g fill="none" stroke="'+color+'" stroke-width="3.6"><path d="M'+(l+w)+' '+(y-4)+'Q'+((l+r)/2)+' '+(y-8)+' '+(r-w)+' '+(y-4)+' M'+(l-w)+' '+(y-4)+'l-9-3 M'+(r+w)+' '+(y-4)+'l8-3"/></g>'+
      '<g fill="'+(tint===2?'url(#'+id+'lens)':tint===1?'#423c55':'#fff')+'" fill-opacity="'+(tint===2?'1':tint===1?'.31':'.04')+'" stroke="'+color+'" stroke-width="3.6">'+lens(l,y)+lens(r,y)+'</g>'+
      (glint?'<g class="kgav-gl" fill="none" stroke="#fff" stroke-width="4"><path d="M'+(l-7)+' '+(y+8)+'l12-17M'+(r-7)+' '+(y+8)+'l12-17"/></g><path fill="#FFC53D" class="kgav-st" d="'+star(r+w-1,y-h+1,9)+'"/>':'')+
      (tint?'<path class="kgav-right-glint" d="M'+(l+7)+' '+(y-10)+'q5 1 8 5 M'+(r+7)+' '+(y-10)+'q5 1 8 5" fill="none" stroke="#e3e1ee" opacity="'+(tint===2?'.55':'.37')+'" stroke-width="2.3"/>':'')+'</g>';
  }

  /* M118: 팬더 캐릭터 전용 SVG — 팬더 비율(귀·눈 패치·통통한 몸·스카프/대나무 소품) */
  function drawPandaChar(a, g, id, mood) {
    var PANDA_LOOK = [
      { ear: '#2A2D34', patch: '#2D3138', body: '#FFFFFF', shade: '#E7EBF0', cheek: '#F9A8B8', line: '#262930' },
      { ear: '#5C3B28', patch: '#6B442D', body: '#FFF9F2', shade: '#EFE2D3', cheek: '#F6A69A', line: '#3F271B' },
      { ear: '#5A4154', patch: '#6A4C63', body: '#FFF8FB', shade: '#F2E0E8', cheek: '#F48FB1', line: '#422E3D' },
      { ear: '#2F4F44', patch: '#385E51', body: '#F7FFFB', shade: '#DDEEE6', cheek: '#F7B2B7', line: '#213830' }
    ];
    var PANDA_OUTFIT = ['#34D399', '#EF4444', '#3B82F6', '#FBBF24'];
    var pk = PANDA_LOOK[a.look] || PANDA_LOOK[0];
    var sc = PANDA_OUTFIT[a.outfit] || PANDA_OUTFIT[0];
    var eyes = '';
    if (mood === 'joy') {
      eyes = '<path d="M' + (g.lx - 10) + ' ' + g.ey + ' Q' + g.lx + ' ' + (g.ey - 10) + ' ' + (g.lx + 10) + ' ' + g.ey + '" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round"/>' +
        '<path d="M' + (g.rx - 10) + ' ' + g.ey + ' Q' + g.rx + ' ' + (g.ey - 10) + ' ' + (g.rx + 10) + ' ' + g.ey + '" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round"/>';
    } else if (mood === 'sad') {
      eyes = '<circle cx="' + g.lx + '" cy="' + g.ey + '" r="7.5" fill="#181A20"/><circle cx="' + g.rx + '" cy="' + g.ey + '" r="7.5" fill="#181A20"/>' +
        '<circle cx="' + (g.lx - 2.5) + '" cy="' + (g.ey - 2.5) + '" r="2.8" fill="#FFFFFF"/><circle cx="' + (g.rx - 2.5) + '" cy="' + (g.ey - 2.5) + '" r="2.8" fill="#FFFFFF"/>' +
        '<path d="M' + (g.lx - 5) + ' ' + (g.ey + 11) + ' Q' + (g.lx - 7) + ' ' + (g.ey + 22) + ' ' + (g.lx - 3) + ' ' + (g.ey + 26) + '" fill="none" stroke="#72BDEA" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="M' + (g.rx + 5) + ' ' + (g.ey + 11) + ' Q' + (g.rx + 7) + ' ' + (g.ey + 22) + ' ' + (g.rx + 3) + ' ' + (g.ey + 26) + '" fill="none" stroke="#72BDEA" stroke-width="3.2" stroke-linecap="round"/>';
    } else {
      eyes = '<circle cx="' + g.lx + '" cy="' + g.ey + '" r="7.5" fill="#14161B"/><circle cx="' + g.rx + '" cy="' + g.ey + '" r="7.5" fill="#14161B"/>' +
        '<circle cx="' + (g.lx - 2.8) + '" cy="' + (g.ey - 3) + '" r="3" fill="#FFFFFF"/><circle cx="' + (g.rx - 2.8) + '" cy="' + (g.ey - 3) + '" r="3" fill="#FFFFFF"/>' +
        '<circle cx="' + (g.lx + 2.2) + '" cy="' + (g.ey + 2.6) + '" r="1.4" fill="#FFFFFF" opacity=".85"/><circle cx="' + (g.rx + 2.2) + '" cy="' + (g.ey + 2.6) + '" r="1.4" fill="#FFFFFF" opacity=".85"/>';
    }
    var mouth = mood === 'joy'
      ? '<path d="M107 166 Q120 184 133 166 Z" fill="#F07A8B" stroke="' + pk.line + '" stroke-width="2.2" stroke-linejoin="round"/>'
      : mood === 'sad'
      ? '<path d="M110 176 Q120 166 130 176" fill="none" stroke="' + pk.line + '" stroke-width="2.6" stroke-linecap="round"/>'
      : '<path d="M109 167 Q115 174 120 167 Q125 174 131 167" fill="none" stroke="' + pk.line + '" stroke-width="2.6" stroke-linecap="round"/>';
    var prop = '';
    if (a.outfit === 0) {
      /* 대나무 잎 목걸이/소품 */
      prop = '<path d="M74 236 L120 222 L166 236" fill="none" stroke="' + pk.line + '" stroke-width="2" opacity=".45"/>' +
        '<path d="M168 242 Q192 212 206 184" fill="none" stroke="#16A34A" stroke-width="5" stroke-linecap="round"/>' +
        '<ellipse cx="192" cy="196" rx="14" ry="6" transform="rotate(-30 192 196)" fill="#4ADE80" stroke="#15803D" stroke-width="1.6"/>' +
        '<ellipse cx="204" cy="182" rx="12" ry="5" transform="rotate(18 204 182)" fill="#86EFAC" stroke="#15803D" stroke-width="1.6"/>';
    } else if (a.outfit === 1) {
      /* 빨간 스카프 */
      prop = '<path d="M70 214 Q120 238 170 214 L176 234 Q120 258 64 234 Z" fill="' + sc + '" stroke="' + pk.line + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M144 236 L158 278 L138 274 L132 238 Z" fill="' + sc + '" stroke="' + pk.line + '" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (a.outfit === 2) {
      /* 파란 리본 */
      prop = '<path d="M120 228 L94 214 Q86 228 94 242 Z M120 228 L146 214 Q154 228 146 242 Z" fill="' + sc + '" stroke="' + pk.line + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<circle cx="120" cy="228" r="8" fill="#60A5FA" stroke="' + pk.line + '" stroke-width="2.2"/>';
    } else {
      /* 노란 우비 */
      prop = '<path d="M52 296 Q58 228 120 220 Q182 228 188 296 Z" fill="' + sc + '" stroke="' + pk.line + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M120 220 V296" stroke="#D97706" stroke-width="2.4"/><circle cx="120" cy="244" r="3.5" fill="#FFF"/><circle cx="120" cy="264" r="3.5" fill="#FFF"/>';
    }
    var sweat = (mood === 'plain' || mood === 'down')
      ? '<g transform="translate(174 128)"><g class="score-drop score-sweat"><path d="M0 1c2 5 5 8 5 12a5 5 0 0 1-10 0c0-4 3-7 5-12Z" fill="#72bdea" stroke="#4e91c7" stroke-width="1"/></g></g>'
      : '';
    return '<svg class="pose-art kg-panda-char" viewBox="0 0 ' + g.w + ' ' + g.h + '" width="' + g.w + '" height="' + g.h + '" aria-hidden="true">' +
      '<g class="kg-panda-ears">' +
        '<circle cx="64" cy="92" r="26" fill="' + pk.ear + '" stroke="' + pk.line + '" stroke-width="2.6"/>' +
        '<circle cx="64" cy="92" r="12" fill="#4B4F5A" opacity=".35"/>' +
        '<circle cx="176" cy="92" r="26" fill="' + pk.ear + '" stroke="' + pk.line + '" stroke-width="2.6"/>' +
        '<circle cx="176" cy="92" r="12" fill="#4B4F5A" opacity=".35"/>' +
      '</g>' +
      '<path d="M46 296 Q50 218 120 210 Q190 218 194 296 Z" fill="' + pk.ear + '" stroke="' + pk.line + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<ellipse cx="120" cy="262" rx="46" ry="36" fill="' + pk.body + '"/>' +
      '<ellipse cx="120" cy="144" rx="76" ry="66" fill="' + pk.body + '" stroke="' + pk.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="120" cy="186" rx="56" ry="18" fill="' + pk.shade + '" opacity=".45"/>' +
      '<ellipse cx="' + g.lx + '" cy="' + (g.ey + 2) + '" rx="23" ry="19" transform="rotate(-14 ' + g.lx + ' ' + (g.ey + 2) + ')" fill="' + pk.patch + '"/>' +
      '<ellipse cx="' + g.rx + '" cy="' + (g.ey + 2) + '" rx="23" ry="19" transform="rotate(14 ' + g.rx + ' ' + (g.ey + 2) + ')" fill="' + pk.patch + '"/>' +
      eyes +
      '<ellipse cx="70" cy="160" rx="11" ry="6" fill="' + pk.cheek + '" opacity=".62"/>' +
      '<ellipse cx="170" cy="160" rx="11" ry="6" fill="' + pk.cheek + '" opacity=".62"/>' +
      '<ellipse cx="120" cy="158" rx="9" ry="6.5" fill="' + pk.line + '"/>' +
      mouth +
      prop +
      pandaExtraSVG(a, g, id) +
      sweat +
      '</svg>';
  }

  function art(a,p) {
    var g=geom[a.gender] || geom.student, id='kgav'+(++serial);
    if (g.style === 'panda') return drawPandaChar(a, g, id, p || 'glad');
    if (g.svg) return drawSvgChar(a, g, id, p || 'glad');
    if (typeof poseSVG !== 'function') return '';
    return poseSVG(a.gender,p,id).replace(/<image\b[^>]*\/>/,function(base){return artLayer(a,g,id,base);})
      .replace('</svg>',eyewear(a,g,id)+(p==='plain'?
        '<g transform="translate('+(a.gender==='student'?197:174)+' 128)"><g class="score-drop score-sweat"><path d="M0 1c2 5 5 8 5 12a5 5 0 0 1-10 0c0-4 3-7 5-12Z" fill="#72bdea" stroke="#4e91c7" stroke-width="1"/></g></g>':'')+'</svg>');
  }
  var labels = {joy:'매우 기쁜 표정',glad:'조금 기쁜 표정',plain:'잔잔한 표정, 천천히 흐르는 땀 한 방울',down:'땀 한 방울을 흘리는 표정',sad:'두 눈에서 눈물이 흐르는 표정'};
  function renderResult(pct) {
    var a=read();
    if(!a) return '';
    var p=pct===100?'joy':pct>=80?'glad':pct>=50?'plain':pct>=30?'down':'sad';
    return '<div class="score-portrait kgav-result" data-pose="'+p+'" role="img" aria-label="'+labels[p]+'">'+art(a,p)+'</div>';
  }
  function snapDraft(){ return JSON.stringify({gender:draft.gender, look:draft.look, outfit:draft.outfit, extra:(draft.extra||[]).slice()}); }
  function pushHist(){ try{ var k=snapDraft(); if(hist[hi]===k) return; hist=hist.slice(0,hi+1); hist.push(k); hi=hist.length-1; }catch(e){} }
  function applyHist(){ try{ var o=JSON.parse(hist[hi]); draft.gender=o.gender; draft.look=o.look; draft.outfit=o.outfit; draft.extra=o.extra||[]; }catch(e){} }
  function sameAsSaved(){
    var a=clean(draft), b=read();
    if(!a||!b) return false;
    return a.gender===b.gender && a.look===b.look && a.outfit===b.outfit && (a.extra||[]).join(',')===(b.extra||[]).join(',');
  }
  /* 상점(shop.js) 연동: 캐릭터 해금 포함 */
  function keyOf(k,i,gender){
    if(k==='gender') return 'char:'+CHAR_IDS[i];
    return k==='look'?'look:'+gender+':'+i:k+':'+i;
  }
  function owned(k){ return !window.KGShop || KGShop.owns(k); }
  function missing(){
    var out=[]; if(!draft) return out;
    var ck = 'char:'+draft.gender;
    if(!charMeta(draft.gender).free && !owned(ck)) out.push(ck);
    [['look',draft.look],['outfit',draft.outfit],['extra',(draft.extra||[])[0]]].forEach(function(p){
      if(p[1]===undefined) return;
      var k=keyOf(p[0],p[1],draft.gender);
      if(!owned(k)) out.push(k);
    });
    return out;
  }
  var asking=false;
  function totalXP(){ try{ return parseInt(localStorage.getItem('kgchk_v4.v1.xp')||'0', 10)||0; }catch(e){ return 0; } }
  function renderEditor() {
    var a=draft||read()||{version:2,gender:'student',look:0,outfit:0,extra:[]};
    var g=a.gender==='hajun'?1:0;
    var tab=Math.max(0, Math.min(3, curTab));
    var items;
    if(tab===0) items=CHAR_LIST.map(function(c,i){ return ['gender',i,c.name,'ch:'+c.id]; });
    else if(tab===1) items=looks[g].map(function(n,i){ return ['look',i,n,'sw:g'+g+'-'+i]; });
    else if(tab===2) items=outfits.map(function(n,i){ return ['outfit',i,n,'sw:o-'+i]; });
    else items=[{name:'소품 없음',ic:'∅'}].concat(accListFor(a.gender)).map(function(it,i){ return ['extra',i,it.name,it.ic]; });
    var cards=items.filter(function(it){
      if(!onlyOwned) return true;
      if(it[0]==='extra'&&!it[1]) return true;
      var sk0=keyOf(it[0],it[0]==='extra'?it[1]-1:it[1],a.gender);
      return owned(sk0);
    }).map(function(it){
      var key=it[0], idx=it[1], name=it[2], vis=it[3], on=false;
      if(key==='gender') on=(a.gender===CHAR_IDS[idx]);
      else if(key==='look') on=(a.look===idx);
      else if(key==='outfit') on=(a.outfit===idx);
      else on=(idx===0 ? (a.extra||[]).length===0 : (a.extra||[])[0]===idx-1);
      var icon = vis.indexOf('ch:')===0
        ? '<span class="kgav-mini" style="width:48px;height:56px" aria-hidden="true">'+art({version:2,gender:vis.slice(3),look:a.look,outfit:a.outfit,extra:[]},'glad')+'</span>'
        : vis.indexOf('sw:')===0
        ? '<i class="kgav-sw big kgav-sw-'+vis.slice(3)+'" aria-hidden="true"></i>'
        : '<span class="kgav-ic" aria-hidden="true">'+vis+'</span>';
      var free=(key==='extra'&&!idx)||(key==='gender'&&CHAR_LIST[idx].free);
      var sk=free?'':keyOf(key,key==='extra'?idx-1:idx,a.gender);
      var own=free||owned(sk), mv=key==='extra'&&idx>=7;
      return '<button type="button" role="option" aria-selected="'+on+'" class="kgav-card'+(on?' on':'')+(own?'':' lock')+'" data-av-act="avatar-'+key+'" data-choice="'+idx+'">'+
        (on?'<span class="kgav-chk" aria-hidden="true">✓</span>':'')+(mv?'<span class="kgav-dot" role="img" aria-label="움직임 있음"></span>':'')+
        '<span class="kgav-thumb">'+icon+'</span><span class="kgav-name">'+name+'</span><span class="kgav-own">'+(own?(on||!window.KGShop?'':KGShop.hanger+' ')+'보유중':'💎 '+KGShop.price(sk))+'</span></button>';
    }).join('');
    var tabs='<div class="kgav-tabs" role="tablist" aria-label="꾸미기 종류">'+TABS.map(function(t,i){
      return '<button type="button" role="tab" data-av-act="avatar-tab" data-choice="'+i+'" aria-selected="'+(i===tab)+'"><span class="kgav-tic" aria-hidden="true">'+t[1]+'</span><span class="kgav-ttx">'+t[0]+'</span></button>';
    }).join('')+'</div>';
    var filter = '<div class="kgav-filter"><span>보유한 아이템만 보기</span><button type="button" role="switch" aria-checked="'+onlyOwned+'" aria-label="보유한 아이템만 보기" class="kgav-tog'+(onlyOwned?' on':'')+'" data-av-act="avatar-only"><i></i></button></div>';
    var same = sameAsSaved(), miss = missing(), sum = miss.reduce(function(n,k){ return n+(window.KGShop?KGShop.price(k):0); },0), bal = window.KGShop ? KGShop.sync().dia : 0, short = sum>bal;
    var ctaTx = same?'현재 모습':sum?(short?'다이아 '+(sum-bal)+'개 더 필요해요':'💎 '+sum+'에 사서 적용하기'):'이 모습으로 적용하기';
    var lvl = Math.floor(totalXP()/100)+1;
    var noUndo = hi<=0, noRedo = hi>=hist.length-1;
    return '<dialog class="kgav-dialog kgav-studio" aria-labelledby="kgav-title">'+
      '<div class="kgav-top"><button type="button" class="kgav-back" data-av-act="avatar-close" aria-label="닫기">‹</button><h2 id="kgav-title">꾸미기</h2><span class="kgav-lv" aria-label="학습 수준">Lv.<b>'+lvl+'</b></span>'+(window.KGShop?'<button type="button" class="kgav-shop" data-av-act="avatar-shop" aria-label="상점과 컬렉션 열기, 다이아 '+bal+'개">🛍 상점 · 💎 '+bal.toLocaleString('ko-KR')+'</button>':'')+'</div>'+
      '<div class="kgav-stage"><span class="kgav-beam" aria-hidden="true"></span><span class="kgav-floor" aria-hidden="true"></span>'+
        '<div class="kgav-rail" role="group" aria-label="되돌리기·무작위">'+
          '<button type="button" data-av-act="avatar-undo" aria-label="되돌리기"'+(noUndo?' disabled':'')+'>↶</button>'+
          '<button type="button" data-av-act="avatar-redo" aria-label="다시 하기"'+(noRedo?' disabled':'')+'>↷</button>'+
          '<button type="button" data-av-act="avatar-rand" aria-label="무작위로 꾸미기">⤨</button>'+
        '</div>'+
        '<div class="kgav-preview" role="img" aria-label="선택한 캐릭터 미리 보기">'+art(a,'glad')+'</div>'+
      '</div>'+
      tabs +
      '<div class="kgav-scroll" tabindex="-1">'+ filter +'<div class="kgav-grid'+(onlyOwned?' only':'')+'" role="listbox" aria-label="'+TABS[tab][0]+' 아이템">'+cards+'</div></div>'+
      '<div class="kgav-footer"><button type="button" class="kgav-apply" data-av-act="avatar-save"'+(same||short?' disabled':'')+'>'+ctaTx+'</button></div>'+(asking&&miss.length?KGShop.ask(miss,'av'):'')+'</dialog>';
  }
  function close() {
    var dialog = host && host.querySelector('dialog');
    if(dialog && dialog.open) dialog.close();
    if(host) host.hidden=true;
    if(opener && opener.isConnected) opener.focus({preventScroll:true});
    opener=null; draft=null; onSave=null;
  }
  function refresh(t) {
    if(!host || host.hidden) return;
    var dialog = host.querySelector('dialog');
    var top = dialog && dialog.scrollTop;
    var act=t && t.getAttribute('data-av-act'), choice=t && t.getAttribute('data-choice');
    if(dialog && dialog.open) dialog.close();
    host.classList.toggle('again',!!dialog);
    var sc=dialog&&dialog.querySelector('.kgav-scroll'), st=sc&&act!=='avatar-tab'?sc.scrollTop:0;
    host.innerHTML=renderEditor();
    dialog=host.querySelector('dialog');
    if(typeof dialog.showModal==='function') dialog.showModal(); else dialog.setAttribute('open','');
    dialog.addEventListener('cancel',function(ev){ev.preventDefault(); if(asking){asking=false; refresh();} else close();});
    if(act){
      var b=Array.prototype.find.call(dialog.querySelectorAll('button'),function(n){return n.getAttribute('data-av-act')===act&&n.getAttribute('data-choice')===choice;});
      if(b) b.focus({preventScroll:true});
    }
    if(top) dialog.scrollTop=top;
    if(st) dialog.querySelector('.kgav-scroll').scrollTop=st;
    if(asking){ var yb=dialog.querySelector('[data-av="ask-yes"]'); if(yb) yb.focus({preventScroll:true}); }
  }
  function open(cb) {
    opener=document.activeElement;
    onSave=typeof cb==='function'?cb:null;
    draft=read()||{version:2,gender:'student',look:0,outfit:0,extra:[]};
    hist=[snapDraft()]; hi=0; onlyOwned=false;
    if(!host){
      host=document.createElement('div'); host.id='kgav-root'; document.body.appendChild(host);
      host.addEventListener('click',function(ev){
        var q=ev.target.closest('[data-av]');
        if(q){ ev.preventDefault(); asking=false; if(q.getAttribute('data-av')==='ask-yes'){ if(KGShop.buy(missing())){ var okd=clean(draft), cb0=onSave; session=okd; putRaw(JSON.stringify(okd)); refresh(); KGShop.say('사서 적용했어요!'); if(cb0) cb0(); else if(window.render) render(); return; } KGShop.say('다이아가 부족해요.'); } refresh(); return; }
        var b=ev.target.closest('[data-av-act]');
        if(b) {ev.preventDefault(); handleAction(b.getAttribute('data-av-act'),b);}
      });
    }
    host.classList.remove('again'); host.innerHTML=''; asking=false; host.hidden=false; refresh();
  }
  function handleAction(act,t) {
    if(act==='avatar-open'){open(); return true;}
    if(!draft || !/^avatar-(close|save|shop|gender|look|outfit|extra|tab|undo|redo|rand|only)$/.test(act||'')) return false;
    var n=t&&t.dataset?Number(t.dataset.choice):NaN;
    if(act==='avatar-tab'){ if(bounded(n,4,-1)!==-1) curTab=n; refresh(t); return true; }
    if(act==='avatar-undo'){ if(hi>0){ hi--; applyHist(); refresh(t); } return true; }
    if(act==='avatar-redo'){ if(hi<hist.length-1){ hi++; applyHist(); refresh(t); } return true; }
    if(act==='avatar-rand'){
      draft.look=Math.floor(Math.random()*4);
      draft.outfit=Math.floor(Math.random()*4);
      var rr=Math.floor(Math.random()*9);
      draft.extra=rr?[rr-1]:[];
      pushHist(); refresh(t); return true;
    }
    if(act==='avatar-only'){ onlyOwned=!onlyOwned; refresh(t); return true; }
    if(act==='avatar-close'){close();return true;}
    if(act==='avatar-shop'){KGShop.open('char');return true;}
    if(act==='avatar-save'&&missing().length){asking=true;refresh();return true;}
    if(act==='avatar-save') {
      session=clean(draft);
      putRaw(JSON.stringify(session));
      var cb=onSave; close(); if(cb)cb(); return true;
    }
    if(act==='avatar-gender'&&bounded(n,CHAR_LIST.length,-1)!==-1) {
      var cid = CHAR_IDS[n];
      if(draft.gender!==cid){ draft.gender=cid; }
    } else if(act==='avatar-look'&&bounded(n,4,-1)!==-1) draft.look=n;
    else if(act==='avatar-outfit'&&bounded(n,4,-1)!==-1) draft.outfit=n;
    else if(act==='avatar-extra'&&bounded(n,9,-1)!==-1) draft.extra=n?[n-1]:[];
    pushHist(); refresh(t);return true;
  }
  function artHTML(mood){ var a=read(); return a? art(a, mood||'glad') : ''; }
  function thumbHTML(w,mood,who,h){
    var a=clean(who)||read()||{version:2,gender:'student',look:0,outfit:0,extra:[]};
    return '<span class="kgav-mini"'+(w?' style="width:'+w+'px;height:'+(h||w)+'px"':'')+' aria-hidden="true">'+art(a,mood||'glad')+'</span>';
  }
  function wear(a){ var c=clean(a); if(!c) return false; session=c; putRaw(JSON.stringify(c)); if(draft){ draft=clean(c); pushHist(); } return true; }
  window.V2Avatar={
    CHARS:CHAR_LIST, GEOM:geom, HAIR_PAL:HAIR_PAL,
    thumbHTML:thumbHTML, wear:wear, isOpen:function(){return !!(host&&!host.hidden&&draft);},
    reload:function(){refresh();}, open:open, renderEditor:renderEditor, handleAction:handleAction,
    hasSaved:function(){return !!read();}, renderResult:renderResult, artHTML:artHTML, art:art
  };
}());
