/* 점검용 시안: 정면 얼굴 캐릭터 만들기 (SVG 겹그림). 앱 기록·순위표와 연결되지 않음. */
(function(){
  var INK = "#3a2b2b";
  var SKIN = [["#fde3cf","#f2c4a6"],["#f7d2b0","#e7b48d"],["#eebd92","#d79b6c"],["#c98e62","#a8704a"]];
  var HAIRC = ["#2b2220","#5a3a2a","#8a5a3c","#c48a52","#6b3f6e","#2f4a7a","#b8b8c4","#d85a5a"];
  var CLOTHC = ["#e5484d","#f08a24","#f5c518","#58c322","#1ca7ec","#3f51c8","#9b5de5","#ec6fa8","#5b6770","#f4efe6"];
  function darker(hex, k){ var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; k = k || .78; return "#" + [r, g, b].map(function(v){ return ("0" + Math.round(v * k).toString(16)).slice(-2); }).join(""); }

  var OPTS = {
    body: ["여학생","남학생"],
    skin: ["밝은","보통","따뜻한","갈색"],
    hair: ["단발","긴 생머리","양갈래","똥머리","짧은 머리","덮은 머리","곱슬","투블럭"],
    hairColor: ["검정","진갈색","갈색","밝은 갈색","자주","남색","은회색","분홍빨강"],
    bangs: ["옆 가르마","일자 앞머리","가운데 가르마"],
    eyes: ["동글","반짝","웃는 눈","졸린 눈"],
    brows: ["보통","올라간","내려간"],
    mouth: ["웃음","활짝","고양이 입","작은 입"],
    cheek: ["볼터치","없음","주근깨"],
    hat: ["없음","털모자","야구 모자","베레모","리본 머리띠","고양이 귀 머리띠","헤드폰"],
    hatColor: CLOTHC.map(function(_, i){ return "색 " + (i + 1); }),
    glasses: ["없음","동그란 안경","네모 안경","반테 안경","선글라스","하트 안경"],
    outfit: ["후드티","니트","교복 셔츠","패딩","맨투맨"],
    outfitColor: CLOTHC.map(function(_, i){ return "색 " + (i + 1); }),
    extra: ["없음","별 핀","꽃 핀","목도리","볼 반창고"]
  };
  var LABEL = { body:"캐릭터", skin:"피부", hair:"머리 모양", hairColor:"머리 색", bangs:"앞머리", eyes:"눈", brows:"눈썹", mouth:"입", cheek:"볼", hat:"모자·머리띠", hatColor:"모자 색", glasses:"안경", outfit:"옷", outfitColor:"옷 색", extra:"장식" };
  var COLOR_KEYS = { hairColor: HAIRC, hatColor: CLOTHC, outfitColor: CLOTHC };

  /* ---------- 부품 ---------- */
  function hairBack(a, c){
    var d = darker(c, .8), s = 'fill="' + c + '" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"';
    switch(a.hair){
      case 0: return '<path ' + s + ' d="M44 108 Q40 48 100 42 Q160 48 156 108 L158 152 Q146 162 130 154 L70 154 Q54 162 42 152 Z"/>';
      case 1: return '<path ' + s + ' d="M44 108 Q40 48 100 42 Q160 48 156 108 L164 200 Q140 212 118 204 L82 204 Q60 212 36 200 Z"/>';
      case 2: return '<g ' + s + '><path d="M46 104 Q42 48 100 42 Q158 48 154 104 Z"/><path d="M48 96 Q22 118 26 160 Q30 196 46 206 Q58 188 56 154 Q56 124 62 104 Z"/><path d="M152 96 Q178 118 174 160 Q170 196 154 206 Q142 188 144 154 Q144 124 138 104 Z"/></g>' +
        '<g fill="' + d + '" stroke="' + INK + '" stroke-width="2"><circle cx="52" cy="104" r="6"/><circle cx="148" cy="104" r="6"/></g>';
      case 3: return '<g ' + s + '><circle cx="100" cy="34" r="20"/><path d="M46 104 Q42 48 100 44 Q158 48 154 104 Z"/></g><path d="M86 48 Q100 40 114 48" fill="none" stroke="' + d + '" stroke-width="5" stroke-linecap="round"/>';
      case 4: return '<path ' + s + ' d="M48 104 Q44 50 100 44 Q156 50 152 104 Q148 84 140 78 L60 78 Q52 84 48 104 Z"/>';
      case 5: return '<path ' + s + ' d="M44 116 Q38 46 100 40 Q162 46 156 116 Q152 92 140 84 L60 84 Q48 92 44 116 Z"/>';
      case 6: return '<path ' + s + ' d="M50 110 Q36 100 42 84 Q34 64 52 56 Q56 38 76 40 Q86 26 104 32 Q122 24 134 38 Q154 38 156 58 Q170 70 160 86 Q166 102 150 110 Z"/>';
      case 7: return '<path ' + s + ' d="M50 102 Q46 52 100 44 Q154 52 150 102 Q146 86 138 80 L62 80 Q54 86 50 102 Z"/>';
    }
    return "";
  }
  function bangs(a, c){
    var s = 'fill="' + c + '" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"';
    if(a.hair === 6) return '<path ' + s + ' d="M50 96 Q48 76 60 70 Q62 58 78 60 Q86 50 100 56 Q114 50 124 60 Q140 58 142 72 Q154 78 150 96 Q140 84 126 86 Q116 76 100 80 Q84 76 74 86 Q60 84 50 96 Z"/>';
    if(a.hair === 7) return '<path ' + s + ' d="M54 88 Q60 56 100 52 Q140 56 146 88 Q132 70 112 66 Q120 74 116 80 Q100 66 80 70 Q66 74 54 88 Z"/>' +
      '<path d="M52 92 L52 110 M148 92 L148 110" stroke="' + darker(c, .6) + '" stroke-width="3" opacity=".5"/>';
    if(a.hair === 5) return '<path ' + s + ' d="M48 104 Q50 56 100 52 Q150 56 152 104 L142 94 L132 100 L120 92 L108 98 L96 92 L84 98 L72 92 L60 100 Z"/>';
    switch(a.bangs){
      case 0: return '<path ' + s + ' d="M50 100 Q54 56 100 52 Q142 54 150 96 Q134 72 114 76 Q118 84 112 90 Q98 70 78 78 Q62 84 50 100 Z"/>';
      case 1: return '<path ' + s + ' d="M50 100 Q52 54 100 50 Q148 54 150 100 L142 88 L130 94 L118 86 L106 94 L94 86 L82 94 L70 86 L58 94 Z"/>';
      default: return '<path ' + s + ' d="M50 104 Q54 54 100 50 Q146 54 150 104 Q140 76 106 66 L100 74 L94 66 Q60 76 50 104 Z"/>';
    }
  }
  function face(a){
    var sk = SKIN[a.skin];
    return '<g stroke="' + INK + '" stroke-width="2.2">' +
      '<rect x="88" y="146" width="24" height="24" rx="6" fill="' + sk[1] + '"/>' +
      '<ellipse cx="50" cy="114" rx="8" ry="11" fill="' + sk[0] + '"/><ellipse cx="150" cy="114" rx="8" ry="11" fill="' + sk[0] + '"/>' +
      '<path d="M50 104 Q50 58 100 56 Q150 58 150 104 Q150 156 100 160 Q50 156 50 104 Z" fill="' + sk[0] + '"/></g>' +
      '<path d="M52 118 Q100 128 148 118" fill="none" stroke="' + sk[1] + '" stroke-width="0" />';
  }
  function eyes(a, pose){
    var e = a.eyes, L = 79, R = 121, y = 112, out = "";
    var closed = pose === "joy" || e === 2;
    function one(x){
      if(closed) return '<path d="M' + (x - 8) + ' ' + (y + 1) + ' Q' + x + ' ' + (y - 8) + ' ' + (x + 8) + ' ' + (y + 1) + '" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>';
      if(e === 3) return '<path d="M' + (x - 8) + ' ' + y + ' Q' + x + ' ' + (y + 5) + ' ' + (x + 8) + ' ' + y + '" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/><path d="M' + (x - 8) + ' ' + (y - 1) + ' L' + (x + 8) + ' ' + (y - 1) + '" stroke="' + INK + '" stroke-width="2" opacity=".5"/>';
      var big = e === 1 ? 1.15 : 1;
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (7 * big) + '" ry="' + (9 * big) + '" fill="#2a1d1d"/>' +
        '<ellipse cx="' + x + '" cy="' + (y + 3) + '" rx="' + (5 * big) + '" ry="' + (4 * big) + '" fill="#6a4a3a" opacity=".55"/>' +
        '<circle cx="' + (x + 2.5) + '" cy="' + (y - 3.5) + '" r="' + (2.8 * big) + '" fill="#fff"/>' +
        (e === 1 ? '<circle cx="' + (x - 2.5) + '" cy="' + (y + 3) + '" r="1.5" fill="#fff"/>' : '');
    }
    out += one(L) + one(R);
    if(a.body === 0 && !closed && e !== 3) out += '<g stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"><path d="M' + (L - 7) + ' ' + (y - 5) + ' L' + (L - 11) + ' ' + (y - 8) + '"/><path d="M' + (R + 7) + ' ' + (y - 5) + ' L' + (R + 11) + ' ' + (y - 8) + '"/></g>';
    return out;
  }
  function brows(a, pose){
    var t = pose === "sad" || pose === "down" ? 2 : a.brows, y = 96, out = "";
    [[79, -1], [121, 1]].forEach(function(p){
      var x = p[0], s = p[1], d;
      if(t === 1) d = 'M' + (x - 8) + ' ' + (y + 3 * s * -1 + 2) + ' Q' + x + ' ' + (y - 4) + ' ' + (x + 8) + ' ' + (y + 2 - 3 * s);
      else if(t === 2) d = 'M' + (x - 8) + ' ' + (y + (s < 0 ? -2 : 3)) + ' Q' + x + ' ' + (y - 2) + ' ' + (x + 8) + ' ' + (y + (s < 0 ? 3 : -2));
      else d = 'M' + (x - 8) + ' ' + (y + 1) + ' Q' + x + ' ' + (y - 4) + ' ' + (x + 8) + ' ' + (y + 1);
      out += '<path d="' + d + '" fill="none" stroke="' + darker(HAIRC[a.hairColor], .7) + '" stroke-width="3" stroke-linecap="round"/>';
    });
    return out;
  }
  function mouth(a, pose){
    var m = a.mouth;
    if(pose === "joy" || (m === 1 && pose !== "sad" && pose !== "down")) return '<path d="M88 132 Q100 133 112 132 Q110 146 100 147 Q90 146 88 132 Z" fill="#a3463c" stroke="' + INK + '" stroke-width="2"/><path d="M93 141 Q100 137 107 141" fill="#f08a8a"/>';
    if(pose === "sad") return '<path d="M91 140 Q100 132 109 140" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>';
    if(pose === "down") return '<path d="M92 138 Q100 135 108 138" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>';
    if(pose === "plain" || m === 3) return '<path d="M94 136 Q100 139 106 136" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>';
    if(m === 2) return '<path d="M90 133 Q95 139 100 134 Q105 139 110 133" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>';
    return '<path d="M90 133 Q100 143 110 133" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/>';
  }
  function cheek(a){
    if(a.cheek === 1) return "";
    if(a.cheek === 2) return '<g fill="#b9774f" opacity=".6"><circle cx="70" cy="124" r="1.4"/><circle cx="75" cy="127" r="1.4"/><circle cx="68" cy="129" r="1.4"/><circle cx="130" cy="124" r="1.4"/><circle cx="125" cy="127" r="1.4"/><circle cx="132" cy="129" r="1.4"/></g>';
    return '<g fill="#ff8f8f" opacity=".45"><ellipse cx="68" cy="128" rx="9" ry="5"/><ellipse cx="132" cy="128" rx="9" ry="5"/></g>';
  }
  function drops(pose){
    var drop = 'M0 0c2.5 5 6 9 6 13a6 6 0 0 1-12 0c0-4 3.5-8 6-13Z';
    if(pose === "sad") return '<g fill="#72bdea" stroke="#4e91c7" stroke-width="1.2"><path class="lab-tear" transform="translate(73 120)" d="' + drop + '"/><path class="lab-tear lab-late" transform="translate(127 120)" d="' + drop + '"/></g>';
    if(pose === "down") return '<path class="lab-sweat" transform="translate(60 98)" d="' + drop + '" fill="#72bdea" stroke="#4e91c7" stroke-width="1.2"/>';
    return "";
  }
  function outfit(a){
    var c = CLOTHC[a.outfitColor], d = darker(c, .78), s = 'stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"';
    var base = '<path ' + s + ' fill="' + c + '" d="M34 222 Q36 180 70 168 Q100 180 130 168 Q164 180 166 222 Z"/>';
    switch(a.outfit){
      case 0: return '<path ' + s + ' fill="' + d + '" d="M62 172 Q66 150 100 152 Q134 150 138 172 Q118 186 100 184 Q82 186 62 172 Z"/>' + base +
        '<path d="M92 180 L90 204 M108 180 L110 204" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="90" cy="206" r="2.6" fill="#fff"/><circle cx="110" cy="206" r="2.6" fill="#fff"/>';
      case 1: return base + '<path ' + s + ' fill="' + d + '" d="M78 170 Q100 182 122 170 L126 176 Q100 192 74 176 Z"/>' +
        '<g stroke="' + d + '" stroke-width="2" opacity=".7"><path d="M60 196 L60 220 M70 192 L70 220 M130 192 L130 220 M140 196 L140 220"/></g>';
      case 2: return base + '<path ' + s + ' fill="#fff" d="M84 168 L100 186 L116 168 L122 176 L100 198 L78 176 Z"/>' +
        '<path ' + s + ' fill="' + d + '" d="M96 188 L104 188 L108 216 L100 222 L92 216 Z"/>';
      case 3: return '<path ' + s + ' fill="' + c + '" d="M30 222 Q30 176 68 164 Q100 176 132 164 Q170 176 170 222 Z"/>' +
        '<path ' + s + ' fill="' + d + '" d="M74 166 Q100 178 126 166 L128 152 Q100 164 72 152 Z"/>' +
        '<g fill="none" stroke="' + d + '" stroke-width="2"><path d="M36 200 Q100 210 164 200"/><path d="M42 184 Q100 194 158 184"/></g><path d="M100 178 L100 222" stroke="' + INK + '" stroke-width="2"/>';
      default: return base + '<path ' + s + ' fill="' + d + '" d="M80 170 Q100 180 120 170 L122 175 Q100 188 78 175 Z"/>' +
        '<path d="M100 196 l3 7 7 .5 -5.5 4.5 2 7 -6.5 -4 -6.5 4 2 -7 -5.5 -4.5 7 -.5z" fill="#fff" opacity=".9"/>';
    }
  }
  function hat(a){
    var c = CLOTHC[a.hatColor], d = darker(c, .75), s = 'stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"';
    switch(a.hat){
      case 1: return '<path ' + s + ' fill="' + c + '" d="M44 92 Q44 40 100 36 Q156 40 156 92 Z"/><path ' + s + ' fill="' + d + '" d="M40 88 Q100 78 160 88 L160 104 Q100 94 40 104 Z"/>' +
        '<g stroke="' + d + '" stroke-width="2" opacity=".6"><path d="M70 50 L68 84 M100 40 L100 80 M130 50 L132 84"/></g><circle ' + s + ' fill="#fff" cx="100" cy="30" r="12"/>';
      case 2: return '<path ' + s + ' fill="' + c + '" d="M48 88 Q48 42 100 40 Q152 42 152 88 Z"/><path ' + s + ' fill="' + d + '" d="M50 86 Q100 74 150 86 Q150 100 100 98 Q50 100 50 86 Z"/><circle cx="100" cy="42" r="4" fill="' + d + '" stroke="' + INK + '" stroke-width="1.6"/>';
      case 3: return '<path ' + s + ' fill="' + c + '" d="M42 84 Q36 54 76 44 Q120 34 156 58 Q166 74 150 84 Q100 74 42 84 Z"/><path d="M98 40 L102 30" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>';
      case 4: return '<path d="M50 84 Q100 52 150 84" fill="none" stroke="' + c + '" stroke-width="8" stroke-linecap="round"/><path d="M50 84 Q100 52 150 84" fill="none" stroke="' + INK + '" stroke-width="1.4" opacity=".4"/>' +
        '<g ' + s + ' fill="' + c + '"><path d="M128 62 Q150 44 152 66 Q140 70 130 66 Z"/><path d="M128 66 Q144 80 132 86 Q126 78 128 66 Z"/><circle cx="128" cy="64" r="5" fill="' + d + '"/></g>';
      case 5: return '<path d="M50 84 Q100 52 150 84" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
        '<g ' + s + ' fill="' + c + '"><path d="M56 78 L52 44 L82 64 Z"/><path d="M144 78 L148 44 L118 64 Z"/></g><g fill="#ffb3c7"><path d="M60 70 L58 54 L72 64 Z"/><path d="M140 70 L142 54 L128 64 Z"/></g>';
      case 6: return '<path d="M46 108 Q46 40 100 40 Q154 40 154 108" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/><path d="M46 108 Q46 40 100 40 Q154 40 154 108" fill="none" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/>' +
        '<g ' + s + ' fill="' + c + '"><rect x="34" y="98" width="20" height="30" rx="9"/><rect x="146" y="98" width="20" height="30" rx="9"/></g>';
    }
    return "";
  }
  function glasses(a){
    var s = 'fill="none" stroke="' + INK + '" stroke-width="2.6"';
    switch(a.glasses){
      case 1: return '<g ' + s + '><circle cx="79" cy="112" r="13"/><circle cx="121" cy="112" r="13"/><path d="M92 111 Q100 106 108 111 M66 110 L52 106 M134 110 L148 106"/></g>';
      case 2: return '<g ' + s + '><rect x="64" y="102" width="30" height="21" rx="5"/><rect x="106" y="102" width="30" height="21" rx="5"/><path d="M94 110 L106 110 M64 108 L52 106 M136 108 L148 106"/></g>';
      case 3: return '<g ' + s + '><path d="M64 104 L94 104 M106 104 L136 104" stroke-width="4"/><path d="M64 104 Q64 124 79 124 Q94 124 94 104 M106 104 Q106 124 121 124 Q136 124 136 104" stroke-width="1.6"/><path d="M94 106 L106 106"/></g>';
      case 4: return '<g stroke="' + INK + '" stroke-width="2.6"><path fill="#2a2a35" d="M62 104 L96 104 L94 118 Q90 126 78 126 Q64 124 62 112 Z"/><path fill="#2a2a35" d="M104 104 L138 104 L138 112 Q136 124 122 126 Q110 126 106 118 Z"/><path d="M96 107 L104 107" fill="none"/></g><path d="M68 108 L76 108" stroke="#fff" stroke-width="2" opacity=".6"/>';
      case 5: return '<g stroke="' + INK + '" stroke-width="2.4" fill="#ff6b9a" fill-opacity=".35"><path d="M79 124 L66 110 Q62 100 71 100 Q77 100 79 106 Q81 100 87 100 Q96 100 92 110 Z"/><path d="M121 124 L108 110 Q104 100 113 100 Q119 100 121 106 Q123 100 129 100 Q138 100 134 110 Z"/><path d="M92 108 L108 108" fill="none"/></g>';
    }
    return "";
  }
  function extra(a, c){
    var s = 'stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"';
    switch(a.extra){
      case 1: return '<path ' + s + ' fill="#f5c518" d="M66 70 l3.5 7 7.6 1 -5.6 5.2 1.4 7.6 -6.9 -3.8 -6.9 3.8 1.4 -7.6 -5.6 -5.2 7.6 -1z"/>';
      case 2: return '<g ' + s + ' fill="#ff8fb1"><circle cx="60" cy="72" r="5"/><circle cx="68" cy="68" r="5"/><circle cx="72" cy="76" r="5"/><circle cx="64" cy="81" r="5"/><circle cx="57" cy="79" r="5"/></g><circle cx="65" cy="75" r="3.5" fill="#f5c518" stroke="' + INK + '" stroke-width="1.4"/>';
      case 3: var sc = CLOTHC[(a.outfitColor + 3) % CLOTHC.length]; return '<path ' + s + ' fill="' + sc + '" d="M62 162 Q100 178 138 162 L142 176 Q100 194 58 176 Z"/><path ' + s + ' fill="' + sc + '" d="M118 178 L124 210 L136 206 L130 174 Z"/>';
      case 4: return '<g transform="rotate(-20 134 128)"><rect x="124" y="123" width="22" height="9" rx="4" fill="#f3d3a8" stroke="' + INK + '" stroke-width="1.6"/><path d="M131 125 L131 130 M135 125 L135 130 M139 125 L139 130" stroke="#c9a77c" stroke-width="1.2"/></g>';
    }
    return "";
  }
  function avatarSVG(a, pose, size){
    var hc = HAIRC[a.hairColor];
    var hairUnderHat = a.hat === 1 || a.hat === 2 || a.hat === 3;
    return '<svg viewBox="0 0 200 222" width="' + (size || 200) + '" height="' + Math.round((size || 200) * 1.11) + '" class="lab-svg" aria-hidden="true">' +
      hairBack(a, hc) + outfit(a) + face(a) + cheek(a) + brows(a, pose) + eyes(a, pose) +
      '<path d="M98 124 Q100 126 102 124" fill="none" stroke="' + darker(SKIN[a.skin][1], .8) + '" stroke-width="2" stroke-linecap="round"/>' +
      mouth(a, pose) + drops(pose) + (hairUnderHat ? "" : bangs(a, hc)) + extra(a) + hat(a) + glasses(a) +
    '</svg>';
  }
  window.LabAvatar = { svg: avatarSVG, OPTS: OPTS, LABEL: LABEL, COLOR_KEYS: COLOR_KEYS };
})();
