(function () {
  'use strict';

  var KEY = 'kgchk_v4.v1.avatar.v1';
  var looks = Array(2).fill(['기본', '밤색 · 호박빛 눈', '차콜 · 잿빛 눈', '애쉬 · 올리브빛 눈']);
  var hairFilters = [
    ['', 'sepia(.46) saturate(1.22) brightness(.96)', 'saturate(.14) brightness(.78)', 'saturate(.59) hue-rotate(27deg) brightness(1.25)'],
    ['', 'saturate(1.2) brightness(1.2)', 'saturate(.20) brightness(.74)', 'sepia(.4) saturate(.72) brightness(1.26)']
  ];
  var outfits = ['기본색', '네이비', '세이지', '따뜻한 베이지'];
  var accessories = ['둥근 안경','사각 안경','둥근 반투명 선글라스','사각 반투명 선글라스','둥근 검정 선글라스','사각 검정 선글라스','반짝이 안경','별가루']; /* 6·7은 움직이는 소품(초록 점) */
  // Keep the original artwork and restrict color changes to the hair and clothes.
  var geom = {
    student: {
      w:251, h:300, cx:145, lx:109, rx:171, ey:138, earY:158, ex1:71, ex2:196, hatX:123, iris:[[109,143],[171,137]],
      hair:'M0 0H251V203H181L175 191Q203 172 204 143Q208 110 166 62Q164 106 122 123L87 118L80 145Q63 140 61 151Q56 172 92 179L100 198L78 211H0Z M54 84L83 84V115H54Z',
      cloth:'M0 216L77 205L111 207L125 222L140 226L158 222L165 211L190 207L251 222V300H0Z',
      clothing:['','hue-rotate(203deg) saturate(.66) brightness(.82)','hue-rotate(100deg) saturate(.55) brightness(1.12)','sepia(.50) saturate(.78) brightness(1.30)']
    },
    hajun: {
      w:229,h:300,cx:117,lx:83,rx:151,ey:135,earY:155,ex1:50,ex2:184,hatX:111,iris:[[83,139],[152,136]],
      hair:'M0 0H229V137H178Q177 120 170 109L150 85L130 69L121 78L122 109L110 104L91 82Q75 109 59 123L52 144H0Z',
      cloth:'M0 205L81 194L93 201L91 214L98 221L119 229L144 216L148 200L169 202L229 224V300H0Z',
      clothing:['','hue-rotate(43deg) saturate(.73) brightness(.82)','hue-rotate(250deg) saturate(.72) brightness(1.07)','sepia(.50) saturate(.66) brightness(1.35)']
    }
  };
  var draft = null, session = null, host = null, opener = null, onSave = null, serial = 0;
  var curTab = 1, TABS = [['캐릭터','🙋'],['외모','🎨'],['옷','👕'],['안경','🕶']]; /* v4.1: 말해보카식 꾸미기 스튜디오 — 카테고리 탭(첫 화면은 외모) */
  var hist = [], hi = -1, onlyOwned = false; /* 되돌리기·다시 하기 기록, 보유한 아이템만 보기 */

  function bounded(n, max, fallback) {
    return Number.isInteger(n) && n >= 0 && n < max ? n : fallback;
  }
  function clean(a) {
    if (!a || typeof a !== 'object' || (a.version !== 1 && a.version !== 2) || (a.gender !== 'student' && a.gender !== 'hajun')) return null;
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
      if(profile && raw.version===1){
        putRaw(JSON.stringify(profile));
      }
   return profile||session;
    } catch (_) { return session; }
  }
  function artLayer(a, g, id, base) {
    var hairFilter = hairFilters[a.gender === 'student' ? 0 : 1][a.look];
    var c = g.cx;
    var colors=[['#638477','#769386','#4c6d64'],['#445976','#5e7190','#344963'],['#77937d','#8ea792','#5b7867'],['#a3866e','#b69a80','#866a55']];
    var c=colors[a.outfit], hoodie='';
    if(a.gender==='hajun'){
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
    return '<defs><g id="'+id+'b">'+base+'</g><clipPath id="'+id+'h"><path clip-rule="evenodd" d="'+g.hair+'"/></clipPath><clipPath id="'+id+'c"><path d="'+g.cloth+'"/></clipPath>'+headOnly+'</defs><use href="#'+id+'b"'+(headOnly?' clip-path="url(#'+id+'head)"':'')+'/>'+
      (hairFilter?'<g clip-path="url(#'+id+'h)"><use href="#'+id+'b" style="filter:'+hairFilter+'"/></g>':'')+
      irises+(a.gender==='hajun'?hoodie:a.outfit?'<g clip-path="url(#'+id+'c)"><use href="#'+id+'b" style="filter:'+g.clothing[a.outfit]+'"/></g>':'');
  }
  function star(x,y,s){ var q=s*.22; return 'M'+x+' '+(y-s)+'L'+(x+q)+' '+(y-q)+'L'+(x+s)+' '+y+'L'+(x+q)+' '+(y+q)+'L'+x+' '+(y+s)+'L'+(x-q)+' '+(y+q)+'L'+(x-s)+' '+y+'L'+(x-q)+' '+(y-q)+'Z'; }
  function stardust(a,g){
    var hx=g.hatX; return '<g fill="#FFC53D" stroke="#E0A100" stroke-width="1.2">'+[[hx-86,44,13],[hx+72,30,15],[hx-52,18,9],[hx+94,74,9],[hx-100,92,8]].map(function(p){return '<path class="kgav-st" d="'+star(Math.max(16,Math.min(g.w-16,p[0])),p[1],p[2])+'"/>';}).join('')+'</g>';
  }
  function eyewear(a,g,id) {
    if(!a.extra.length)return '';
    var n=a.extra[0],glint=n===6; if(n===7) return stardust(a,g); if(glint) n=0;
    var square=n%2===1,tint=Math.floor(n/2),girl=a.gender==='student';
    var l=g.lx,r=g.rx,y=g.ey+(girl?2:1),w=girl?21:22,h=square?16:18;
    var color=tint===0?'#52444c':'#34303e';
    function lens(x,y) {
      return square?'<rect x="'+(x-w)+'" y="'+(y-h)+'" width="'+2*w+'" height="'+2*h+'" rx="8"/>':
        '<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'"/>';
    }
    var shine=tint===2?'<defs><linearGradient id="'+id+'lens" x1="0%" y1="0%" x2="25%" y2="100%"><stop stop-color="#32313b"/><stop offset=".52" stop-color="#16151c"/><stop offset="1" stop-color="#08080d"/></linearGradient></defs>':'';
    return '<g class="kgav-eyewear" data-lens="'+tint+'" stroke-linecap="round" stroke-linejoin="round">'+shine+
      '<g fill="none" stroke="'+color+'" stroke-width="3.6"><path d="M'+(l+w)+' '+(y-4)+'Q'+((l+r)/2)+' '+(y-8)+' '+(r-w)+' '+(y-4)+' M'+(l-w)+' '+(y-4)+'l-9-3 M'+(r+w)+' '+(y-4)+'l8-3"/></g>'+
      '<g fill="'+(tint===2?'url(#'+id+'lens)':tint===1?'#423c55':'#fff')+'" fill-opacity="'+(tint===2?'1':tint===1?'.31':'.04')+'" stroke="'+color+'" stroke-width="3.6">'+lens(l,y)+lens(r,y)+'</g>'+
      (glint?'<g class="kgav-gl" fill="none" stroke="#fff" stroke-width="4"><path d="M'+(l-7)+' '+(y+8)+'l12-17M'+(r-7)+' '+(y+8)+'l12-17"/></g><path fill="#FFC53D" class="kgav-st" d="'+star(r+w-1,y-h+1,9)+'"/>':'')+
      (tint?'<path class="kgav-right-glint" d="M'+(l+7)+' '+(y-10)+'q5 1 8 5 M'+(r+7)+' '+(y-10)+'q5 1 8 5" fill="none" stroke="#e3e1ee" opacity="'+(tint===2?'.55':'.37')+'" stroke-width="2.3"/>':'')+'</g>';
  }
  function art(a,p) {
    var g=geom[a.gender], id='kgav'+(++serial);
    if (typeof poseSVG !== 'function') return '';
    return poseSVG(a.gender,p,id).replace(/<image\b[^>]*\/>/,function(base){return artLayer(a,g,id,base);})
      .replace('</svg>',eyewear(a,g,id)+(p==='plain'?
        '<g transform="translate('+(a.gender==='student'?197:174)+' '+(a.gender==='student'?128:128)+')"><g class="score-drop score-sweat"><path d="M0 1c2 5 5 8 5 12a5 5 0 0 1-10 0c0-4 3-7 5-12Z" fill="#72bdea" stroke="#4e91c7" stroke-width="1"/></g></g>':'')+'</svg>');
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
  /* 상점(shop.js) 연동: 아직 없는 것 */
  function keyOf(k,i,gender){ return k==='look'?'look:'+gender+':'+i:k+':'+i; }
  function owned(k){ return !window.KGShop || KGShop.owns(k); }
  function missing(){
    var out=[]; if(!draft) return out;
    [['look',draft.look],['outfit',draft.outfit],['extra',(draft.extra||[])[0]]].forEach(function(p){ if(p[1]===undefined) return; var k=keyOf(p[0],p[1],draft.gender); if(!owned(k)) out.push(k); });
    return out;
  }
  var asking=false;
  function totalXP(){ try{ return parseInt(localStorage.getItem('kgchk_v4.v1.xp')||'0', 10)||0; }catch(e){ return 0; } }
  function renderEditor() {
    var a=draft||read()||{version:2,gender:'student',look:0,outfit:0,extra:[]};
    var g=a.gender==='student'?0:1;
    var tab=Math.max(0, Math.min(3, curTab));
    var items;
    if(tab===0) items=[['gender',0,'여학생','🙋‍♀️'],['gender',1,'남학생','🙋‍♂️']];
    else if(tab===1) items=looks[g].map(function(n,i){ return ['look',i,n,'sw:g'+g+'-'+i]; });
    else if(tab===2) items=outfits.map(function(n,i){ return ['outfit',i,n,'sw:o-'+i]; });
    else items=['안경 없음'].concat(accessories).map(function(n,i){ return ['extra',i,n,(i?'👓':'∅')]; });
    var cards=items.filter(function(it){ return !onlyOwned || it[0]==='gender' || (it[0]==='extra'&&!it[1]) || owned(keyOf(it[0],it[0]==='extra'?it[1]-1:it[1],a.gender)); }).map(function(it){
      var key=it[0], idx=it[1], name=it[2], vis=it[3], on=false;
      if(key==='gender') on=(g===idx);
      else if(key==='look') on=(a.look===idx);
      else if(key==='outfit') on=(a.outfit===idx);
      else on=(idx===0 ? (a.extra||[]).length===0 : (a.extra||[])[0]===idx-1);
      var icon = vis.indexOf('sw:')===0 ? '<i class="kgav-sw big kgav-sw-'+vis.slice(3)+'" aria-hidden="true"></i>' : '<span class="kgav-ic" aria-hidden="true">'+vis+'</span>';
      var free=key==='gender'||(key==='extra'&&!idx), sk=free?'':keyOf(key,key==='extra'?idx-1:idx,a.gender), own=free||owned(sk), mv=key==='extra'&&idx>=7;
      return '<button type="button" role="option" aria-selected="'+on+'" class="kgav-card'+(on?' on':'')+(own?'':' lock')+'" data-av-act="avatar-'+key+'" data-choice="'+idx+'">'+
        (on?'<span class="kgav-chk" aria-hidden="true">✓</span>':'')+(mv?'<span class="kgav-dot" role="img" aria-label="움직임 있음"></span>':'')+
        '<span class="kgav-thumb">'+icon+'</span><span class="kgav-name">'+name+'</span><span class="kgav-own">'+(own?(on||!window.KGShop?'':KGShop.hanger+' ')+'보유중':'💎 '+KGShop.price(sk))+'</span></button>';
    }).join('');
    var tabs='<div class="kgav-tabs" role="tablist" aria-label="꾸미기 종류">'+TABS.map(function(t,i){
      return '<button type="button" role="tab" data-av-act="avatar-tab" data-choice="'+i+'" aria-selected="'+(i===tab)+'"><span class="kgav-tic" aria-hidden="true">'+t[1]+'</span><span class="kgav-ttx">'+t[0]+'</span></button>';
    }).join('')+'</div>';
    var filter = tab===0 ? '' : '<div class="kgav-filter"><span>보유한 아이템만 보기</span><button type="button" role="switch" aria-checked="'+onlyOwned+'" aria-label="보유한 아이템만 보기" class="kgav-tog'+(onlyOwned?' on':'')+'" data-av-act="avatar-only"><i></i></button></div>';
    var same = sameAsSaved(), miss = missing(), sum = miss.reduce(function(n,k){ return n+KGShop.price(k); },0), bal = window.KGShop ? KGShop.sync().dia : 0, short = sum>bal;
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
    if(act==='avatar-rand'){ draft.look=Math.floor(Math.random()*4); draft.outfit=Math.floor(Math.random()*4); var rr=Math.floor(Math.random()*9); draft.extra=rr?[rr-1]:[]; pushHist(); refresh(t); return true; }
    if(act==='avatar-only'){ onlyOwned=!onlyOwned; refresh(t); return true; }
    if(act==='avatar-close'){close();return true;}
    if(act==='avatar-shop'){KGShop.open('char');return true;}
    if(act==='avatar-save'&&missing().length){asking=true;refresh();return true;}
    if(act==='avatar-save') {
      session=clean(draft);
      putRaw(JSON.stringify(session));
      var cb=onSave; close(); if(cb)cb(); return true;
    }
    if(act==='avatar-gender'&&bounded(n,2,-1)!==-1) {
      var gender = n?'hajun':'student';
      if(draft.gender!==gender){ draft.gender=gender; draft.look=0; }
    } else if(act==='avatar-look'&&bounded(n,4,-1)!==-1) draft.look=n;
    else if(act==='avatar-outfit'&&bounded(n,4,-1)!==-1) draft.outfit=n;
    else if(act==='avatar-extra'&&bounded(n,9,-1)!==-1) draft.extra=n?[n-1]:[];
    pushHist(); refresh(t);return true;
  }
  function artHTML(mood){ var a=read(); return a? art(a, mood||'glad') : ''; }
  /* 내 캐릭터를 그리는 단 하나의 함수 — 홈·지도·기록·순위표·대결·상점이 모두 이것을 쓴다.
     w: 크기(px, 0이면 부모에 맞춤), mood: joy·glad·plain, who: 다른 모습(상점 카드), h: 높이 */
  function thumbHTML(w,mood,who,h){
    var a=clean(who)||read()||{version:2,gender:'student',look:0,outfit:0,extra:[]};
    return '<span class="kgav-mini"'+(w?' style="width:'+w+'px;height:'+(h||w)+'px"':'')+' aria-hidden="true">'+art(a,mood||'glad')+'</span>';
  }
  function wear(a){ var c=clean(a); if(!c) return false; session=c; putRaw(JSON.stringify(c)); if(draft){ draft=clean(c); pushHist(); } return true; }
  window.V2Avatar={thumbHTML:thumbHTML,wear:wear,isOpen:function(){return !!(host&&!host.hidden&&draft);},reload:function(){refresh();},open:open,renderEditor:renderEditor,handleAction:handleAction, hasSaved:function(){return !!read();},renderResult:renderResult,artHTML:artHTML};
}());
