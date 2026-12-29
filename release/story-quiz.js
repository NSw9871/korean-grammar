/* M111: 대화 스토리 (시범 프로토타입) — 무료·무서버 국어 어휘·문법 대화형 스토리
 * - 플러그형 StoryVoicePlayer: audio/story/<key>.mp3 우선 재생 → 미존재 시 SpeechSynthesis(ko-KR) 자동 폴백
 * - 네임스페이스 주입: window.KGStoryConfig = { ns, storageKey } (하드코딩 기본값 없음)
 */
(function(global){
  'use strict';

  var CFG = global.KGStoryConfig || { ns: '', storageKey: '', enabled: false };
  var ENABLED = CFG.enabled === true;

  var GLOSSARY = {
    '한적하다': { tag: '형용사', def: '사람의 왕래가 적고 조용하며 쓸쓸하다.' },
    '곧': { tag: '부사', def: '시간적으로 지체 없이 바로 이어서.' },
    '빛바래다': { tag: '동사', def: '오래되어 색이 옅어지거나 흐려지다.' },
    '가리키다': { tag: '동사', def: '손가락이나 물건 등으로 어떤 방향이나 대상을 집어 보이다. (지식·기술을 전하는 것은 "가르치다")' },
    '새': { tag: '관형사', def: '이미 있던 것이 아니라 처음 마련하거나 생겨난. 뒤에 오는 체언(정류장)을 꾸밈.' },
    '거': { tag: '의존 명사', def: '"것"의 구어형. 앞의 관형어의 꾸밈을 받아야만 쓰일 수 있음.' }
  };

  var STORY = {
    id: 'wrong_bus_stop',
    title: '잘못된 버스 정류장',
    subtitle: '어휘·품사·맞춤법 핵심 개념 대화 스토리',
    steps: [
      { id: 's1', type: 'narr', key: 'st_01', text: '화창한 일요일 아침이다. 지민과 민수는 박물관에 가려고 [[한적하다|한적한]] 버스 정류장에서 기다린다.' },
      { id: 's2', type: 'dlg', speaker: 'jimin', who: '지민', key: 'st_02', text: '박물관 전시 진짜 기대돼요!' },
      { id: 's3', type: 'dlg', speaker: 'minsu', who: '민수', key: 'st_03', text: '네! 다음 버스는 열 시에 와요.' },
      {
        id: 'q1', type: 'blank_card', key: 'st_04',
        who: '지민', speaker: 'jimin',
        prompt: '문맥에 알맞은 부사를 탭해 빈칸을 채워 보세요.',
        before: '지금 아홉 시 오십 분이니까',
        after: '오겠네요.',
        cards: ['곧', '어제', '천천히'],
        answer: '곧',
        exp: '‘곧’은 지체 없이 바로 이어서라는 뜻의 시간 부사입니다.'
      },
      { id: 's5', type: 'narr', key: 'st_05', text: '열 시가 지났지만 버스는 오지 않는다. 민수는 가방에서 [[빛바래다|빛바랜]] 종이 시간표를 꺼내 본다.' },
      { id: 's6', type: 'dlg', speaker: 'jimin', who: '지민', key: 'st_06', text: '민수야, 그 시간표는 언제 [[거|거]]야?' },
      {
        id: 'q2', type: 'next_choice', key: 'st_07',
        prompt: '다음에 이어질 민수의 대사로 가장 자연스러운 것은?',
        choices: [
          '삼 년 전에 인쇄된 거예요.',
          '오늘 아침에 먹은 빵이에요.',
          '도서관은 왼쪽에 있어요.'
        ],
        answerIdx: 0,
        exp: '‘언제 거야?’라고 물었으므로 시간표를 만든 시기를 답하는 ①번이 자연스럽습니다.'
      },
      { id: 's8', type: 'dlg', speaker: 'minsu', who: '민수', key: 'st_08', text: '사실 이 종이 시간표가 너무 소중해서 계속 들고 다녔어요.' },
      {
        id: 'q3', type: 'ox', key: 'st_09',
        prompt: '민수는 오래된 시간표를 버리려고 들고 다녔다.',
        answer: false,
        exp: '소중해서 계속 들고 다녔다고 말했으므로 틀립니다.'
      },
      { id: 's10', type: 'narr', key: 'st_10', text: '지민이 휴대폰 지도를 확인하고 길 건너편 [[새|새]] 정류장을 [[가리키다|가리킨다]].' },
      {
        id: 'q4', type: 'ox', key: 'st_11',
        prompt: '지민이 가리킨 곳은 길 건너편의 새 버스 정류장이다.',
        answer: true,
        exp: '지민은 지도를 확인한 뒤 길 건너편 새 정류장을 가리켰으므로 맞습니다.'
      },
      { id: 's12', type: 'dlg', speaker: 'jimin', who: '지민', key: 'st_12', text: '민수야, 저기야! 버스가 벌써 도착했어!' },
      { id: 's13', type: 'dlg', speaker: 'minsu', who: '민수', key: 'st_13', text: '다행이다! 이제부터는 휴대폰 지도도 함께 볼게.' },
      {
        id: 'q5', type: 'match', key: 'st_14',
        prompt: '스토리에 나온 어휘·개념과 알맞은 뜻을 짝지어 보세요.',
        pairs: [
          ['한적하다', '왕래가 적고 조용하다'],
          ['빛바래다', '오래되어 색이 옅어지다'],
          ['가리키다', '방향이나 대상을 집어 보이다'],
          ['새 (관형사)', '뒤의 체언을 꾸미는 말']
        ],
        exp: '스토리 속 핵심 어휘와 품사 개념을 정확히 연결했습니다!'
      }
    ]
  };

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c];
    });
  }

  function stripMarkup(text){
    return String(text || '').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
  }

  function formatMarkup(text){
    var out = '';
    var re = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;
    var last = 0, m;
    while((m = re.exec(text)) !== null){
      out += esc(text.slice(last, m.index));
      var term = m[1], label = m[2];
      out += '<button type="button" class="kgst-term" data-st-term="' + esc(term) + '">' + esc(label) + '</button>';
      last = m.index + m[0].length;
    }
    out += esc(text.slice(last));
    return out;
  }

  function avatarSVG(who){
    if(who === 'jimin'){
      return '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">' +
        '<rect width="40" height="40" fill="#EDE9FE"/>' +
        '<circle cx="20" cy="19" r="11" fill="#4C1D95"/>' +
        '<circle cx="20" cy="21" r="8.5" fill="#FDE4CF"/>' +
        '<path d="M11 19c1-6 17-6 18 0-3-2-6-3-9-3s-6 1-9 3z" fill="#4C1D95"/>' +
        '<circle cx="17" cy="21" r="1.2" fill="#1E293B"/>' +
        '<circle cx="23" cy="21" r="1.2" fill="#1E293B"/>' +
        '<path d="M17.5 25c1.5 1.4 3.5 1.4 5 0" stroke="#B45309" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
        '<path d="M11 36c1-6 17-6 18 0" fill="#7C3AED"/>' +
        '</svg>';
    }
    return '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">' +
      '<rect width="40" height="40" fill="#E0F2FE"/>' +
      '<circle cx="20" cy="19" r="10.5" fill="#1E3A8A"/>' +
      '<circle cx="20" cy="21" r="8.5" fill="#FDE4CF"/>' +
      '<path d="M12 18c2-5 14-5 16 0-3-2-13-2-16 0z" fill="#1E3A8A"/>' +
      '<circle cx="17" cy="21" r="1.2" fill="#1E293B"/>' +
      '<circle cx="23" cy="21" r="1.2" fill="#1E293B"/>' +
      '<path d="M17.5 25c1.5 1.4 3.5 1.4 5 0" stroke="#B45309" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
      '<path d="M11 36c1-6 17-6 18 0" fill="#0284C7"/>' +
      '</svg>';
  }

  /* 플러그형 StoryVoicePlayer: 사전 생성 audio/story/<key>.mp3 우선 → SpeechSynthesis(ko-KR) 자동 폴백 */
  var StoryVoicePlayer = {
    _audio: null,
    _activeKey: null,
    stop: function(){
      this._activeKey = null;
      if(this._audio){
        try{ this._audio.pause(); this._audio.src = ''; }catch(e){}
        this._audio = null;
      }
      if(global.speechSynthesis && typeof global.speechSynthesis.cancel === 'function'){
        try{ global.speechSynthesis.cancel(); }catch(e){}
      }
    },
    play: function(key, text, onStart, onEnd){
      var self = this;
      self.stop();
      self._activeKey = key;
      var doneCalled = false;
      function finish(){
        if(doneCalled) return;
        doneCalled = true;
        if(self._activeKey === key) self._activeKey = null;
        if(onEnd) onEnd();
      }
      var mp3Url = 'audio/story/' + encodeURIComponent(key) + '.mp3';
      function fallbackTTS(){
        if(self._activeKey !== key) return;
        if(global.speechSynthesis && typeof global.SpeechSynthesisUtterance === 'function'){
          try{
            var u = new global.SpeechSynthesisUtterance(stripMarkup(text));
            u.lang = 'ko-KR';
            u.rate = 0.96;
            u.onstart = function(){ if(onStart) onStart(); };
            u.onend = finish;
            u.onerror = finish;
            global.speechSynthesis.speak(u);
            return;
          }catch(e){}
        }
        finish();
      }
      if(typeof global.Audio === 'function'){
        try{
          var a = new global.Audio(mp3Url);
          self._audio = a;
          a.onplaying = function(){ if(onStart) onStart(); };
          a.onended = finish;
          a.onerror = function(){ self._audio = null; fallbackTTS(); };
          var pr = a.play();
          if(pr && typeof pr.catch === 'function'){
            pr.catch(function(){ self._audio = null; fallbackTTS(); });
          }
          return;
        }catch(e){}
      }
      fallbackTTS();
    }
  };

  /* 순수 채점 함수 (Node VM 테스트용으로도 export) */
  function evaluateQuiz(step, input){
    if(!step) return { ok: false, xp: 0, message: '문항을 찾을 수 없습니다.' };
    if(step.type === 'blank_card'){
      var ok = String(input || '').trim() === step.answer;
      return { ok: ok, xp: ok ? 10 : 0, message: ok ? '정답입니다! ' + step.exp : '다시 생각해 보세요. ' + step.exp };
    }
    if(step.type === 'next_choice'){
      var okChoice = Number(input) === Number(step.answerIdx);
      return { ok: okChoice, xp: okChoice ? 10 : 0, message: okChoice ? '정답입니다! ' + step.exp : '아쉬워요. ' + step.exp };
    }
    if(step.type === 'ox'){
      var okOx = Boolean(input) === Boolean(step.answer);
      return { ok: okOx, xp: okOx ? 10 : 0, message: okOx ? '정답입니다! ' + step.exp : '틀렸어요. ' + step.exp };
    }
    if(step.type === 'match'){
      var okMatch = Boolean(input && input.completed);
      return { ok: okMatch, xp: okMatch ? 20 : 0, message: step.exp };
    }
    return { ok: true, xp: 0, message: '' };
  }

  var S = {
    open: false,
    stepIdx: 0,
    shown: [],
    answered: {},
    xp: 0,
    correct: 0,
    totalQuiz: STORY.steps.filter(function(x){ return ['blank_card','next_choice','ox','match'].indexOf(x.type) >= 0; }).length,
    startedAt: 0,
    finished: false,
    showTranscript: false,
    matchSelL: null,
    matchSelR: null,
    matchDone: {},
    matchRightOrder: [],
    timers: []
  };

  function clearTimers(){
    while(S.timers.length){
      clearTimeout(S.timers.pop());
    }
  }

  function shuffle(arr){
    var a = arr.slice();
    for(var i = a.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function saveBest(){
    if(!CFG.storageKey || !global.localStorage) return;
    try{
      var prev = JSON.parse(global.localStorage.getItem(CFG.storageKey) || '{}') || {};
      var pct = S.totalQuiz ? Math.round((S.correct / S.totalQuiz) * 100) : 100;
      prev.lastDone = Date.now();
      prev.bestPct = Math.max(Number(prev.bestPct || 0), pct);
      prev.bestXp = Math.max(Number(prev.bestXp || 0), S.xp);
      global.localStorage.setItem(CFG.storageKey, JSON.stringify(prev));
    }catch(e){}
  }

  function cleanup(){
    clearTimers();
    StoryVoicePlayer.stop();
    removePopover();
  }

  function close(){
    cleanup();
    S.open = false;
    var ov = document.getElementById('kgstOv');
    if(ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function removePopover(){
    var p = document.getElementById('kgstPop');
    if(p && p.parentNode) p.parentNode.removeChild(p);
  }

  function showTermPopover(term){
    removePopover();
    var info = GLOSSARY[term];
    if(!info) return;
    var p = document.createElement('div');
    p.id = 'kgstPop';
    p.className = 'kgst-pop';
    p.setAttribute('role', 'dialog');
    p.innerHTML =
      '<div class="kgst-pop-head">' +
        '<div><span class="kgst-pop-word">' + esc(term) + '</span> <span class="kgst-pop-tag">' + esc(info.tag) + '</span></div>' +
        '<button type="button" class="kgst-pop-close" aria-label="뜻풀이 닫기">×</button>' +
      '</div>' +
      '<div class="kgst-pop-def">' + esc(info.def) + '</div>';
    p.querySelector('.kgst-pop-close').onclick = removePopover;
    document.body.appendChild(p);
  }

  function isQuizStep(step){
    return step && ['blank_card','next_choice','ox','match'].indexOf(step.type) >= 0;
  }

  function canAdvance(){
    if(S.finished) return false;
    var cur = STORY.steps[S.stepIdx];
    if(!cur) return false;
    if(isQuizStep(cur)) return Boolean(S.answered[cur.id]);
    return true;
  }

  function formatElapsed(ms){
    var s = Math.max(1, Math.round(ms / 1000));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function render(){
    var ov = document.getElementById('kgstOv');
    if(!ov) return;
    var pct = S.finished ? 100 : Math.round(((S.stepIdx + 1) / STORY.steps.length) * 100);
    var html =
      '<div class="kgst-top">' +
        '<button type="button" class="kgst-ib" data-st="close" aria-label="대화 스토리 닫기">×</button>' +
        '<div class="kgst-prog"><i style="width:' + pct + '%"></i></div>' +
        '<span class="kgst-badge">+' + S.xp + ' XP</span>' +
      '</div>';

    if(S.finished){
      var acc = S.totalQuiz ? Math.round((S.correct / S.totalQuiz) * 100) : 100;
      var elapsed = formatElapsed(Date.now() - S.startedAt);
      html += '<div class="kgst-scroll"><div class="kgst-done">' +
        '<div style="font-size:44px" aria-hidden="true">🎉</div>' +
        '<h2 class="kgst-title">스토리 완료!</h2>' +
        '<div class="kgst-sub">' + esc(STORY.title) + ' — ' + esc(STORY.subtitle) + '</div>' +
        '<div class="kgst-stats">' +
          '<div class="kgst-stat"><b>' + S.xp + '</b><span>총 XP</span></div>' +
          '<div class="kgst-stat"><b>' + acc + '%</b><span>정답률</span></div>' +
          '<div class="kgst-stat"><b>' + elapsed + '</b><span>소요 시간</span></div>' +
        '</div>' +
        '<div class="kgst-done-btns">' +
          '<button type="button" class="kgst-cta sec" data-st="transcript">' + (S.showTranscript ? '대화 대본 닫기' : '전체 대화 대본 보기') + '</button>' +
          '<button type="button" class="kgst-cta" data-st="restart">다시 풀기</button>' +
          '<button type="button" class="kgst-cta sec" data-st="home">홈으로</button>' +
        '</div>';
      if(S.showTranscript){
        html += '<div class="kgst-transcript">';
        STORY.steps.forEach(function(st){
          if(st.type === 'narr' || st.type === 'dlg'){
            var cls = st.type === 'narr' ? 'narr' : (st.speaker === 'minsu' ? 'minsu' : '');
            var who = st.type === 'narr' ? '해설' : st.who;
            html += '<div class="kgst-tr-row">' +
              '<span class="kgst-tr-who ' + cls + '">' + esc(who) + '</span>' +
              '<span style="flex:1">' + esc(stripMarkup(st.text)) + '</span>' +
              '<button type="button" class="kgst-spk" data-st-play="' + esc(st.id) + '" aria-label="다시 듣기">🔊</button>' +
            '</div>';
          }
        });
        html += '</div>';
      }
      html += '</div></div>';
      ov.innerHTML = html;
      bindEvents(ov);
      return;
    }

    html += '<div class="kgst-scroll" id="kgstScroll">' +
      '<div class="kgst-header">' +
        '<h2 class="kgst-title">📖 ' + esc(STORY.title) + '</h2>' +
        '<div class="kgst-sub">' + esc(STORY.subtitle) + ' · 점선 어휘를 탭하면 뜻풀이가 열려요</div>' +
      '</div>';

    S.shown.forEach(function(st){
      if(st.type === 'narr'){
        html += '<div class="kgst-line narr">' +
          '<button type="button" class="kgst-spk" data-st-play="' + esc(st.id) + '" aria-label="나레이션 다시 듣기">🔊</button>' +
          '<div style="flex:1">' + formatMarkup(st.text) + '</div>' +
        '</div>';
      } else if(st.type === 'dlg'){
        html += '<div class="kgst-line">' +
          '<div class="kgst-avatar">' + avatarSVG(st.speaker) + '</div>' +
          '<div class="kgst-bubble">' +
            '<div class="kgst-who ' + (st.speaker === 'minsu' ? 'minsu' : '') + '">' +
              '<span>' + esc(st.who) + '</span>' +
              '<button type="button" class="kgst-spk" data-st-play="' + esc(st.id) + '" aria-label="대사 다시 듣기">🔊</button>' +
            '</div>' +
            '<div class="kgst-text">' + formatMarkup(st.text) + '</div>' +
          '</div>' +
        '</div>';
      } else if(isQuizStep(st)){
        var ans = S.answered[st.id];
        html += '<div class="kgst-quiz">';
        if(st.type === 'blank_card'){
          html += '<span class="kgst-qtag">빈칸 낱말 채우기</span>' +
            '<p class="kgst-qprompt">' + esc(st.prompt) + '</p>' +
            '<div class="kgst-qsent">' + esc(st.before) + ' <span class="kgst-blank' + (ans ? ' filled' : '') + '">' + (ans ? esc(st.answer) : '____') + '</span> ' + esc(st.after) + '</div>' +
            '<div class="kgst-cards">' +
              st.cards.map(function(c){
                var cls = 'kgst-card';
                if(ans){
                  if(c === st.answer) cls += ' ok';
                  else if(ans.picked === c && !ans.ok) cls += ' no';
                }
                return '<button type="button" class="' + cls + '" data-st-blank="' + esc(st.id) + '" data-val="' + esc(c) + '"' + (ans ? ' disabled' : '') + '>' + esc(c) + '</button>';
              }).join('') +
            '</div>';
        } else if(st.type === 'next_choice'){
          html += '<span class="kgst-qtag">다음에 이어질 말</span>' +
            '<p class="kgst-qprompt">' + esc(st.prompt) + '</p>' +
            '<div class="kgst-opts">' +
              st.choices.map(function(c, i){
                var cls = 'kgst-opt';
                if(ans){
                  if(i === st.answerIdx) cls += ' ok';
                  else if(ans.picked === i && !ans.ok) cls += ' no';
                }
                return '<button type="button" class="' + cls + '" data-st-choice="' + esc(st.id) + '" data-idx="' + i + '"' + (ans ? ' disabled' : '') + '>' + esc(c) + '</button>';
              }).join('') +
            '</div>';
        } else if(st.type === 'ox'){
          /* OX 원칙 준수: 왼쪽 = 맞아요, 오른쪽 = 틀려요 */
          var clsO = 'kgst-ox' + (ans ? (st.answer === true ? ' ok' : (ans.picked === true ? ' no' : '')) : '');
          var clsX = 'kgst-ox' + (ans ? (st.answer === false ? ' ok' : (ans.picked === false ? ' no' : '')) : '');
          html += '<span class="kgst-qtag">내용 일치 OX</span>' +
            '<p class="kgst-qprompt">' + esc(st.prompt) + '</p>' +
            '<div class="kgst-ox-row">' +
              '<button type="button" class="' + clsO + '" data-st-ox="' + esc(st.id) + '" data-val="true"' + (ans ? ' disabled' : '') + '>O 맞아요</button>' +
              '<button type="button" class="' + clsX + '" data-st-ox="' + esc(st.id) + '" data-val="false"' + (ans ? ' disabled' : '') + '>X 틀려요</button>' +
            '</div>';
        } else if(st.type === 'match'){
          html += '<span class="kgst-qtag">어휘·개념 짝 맞추기</span>' +
            '<p class="kgst-qprompt">' + esc(st.prompt) + '</p>' +
            '<div class="kgst-match-grid">';
          st.pairs.forEach(function(pair, i){
            var rIdx = S.matchRightOrder[i];
            var rightPair = st.pairs[rIdx];
            var lDone = Boolean(S.matchDone[i]);
            var rDone = Boolean(S.matchDone[rIdx]);
            var lCls = 'kgst-mbtn' + (lDone ? ' done' : (S.matchSelL === i ? ' sel' : ''));
            var rCls = 'kgst-mbtn' + (rDone ? ' done' : (S.matchSelR === rIdx ? ' sel' : ''));
            html += '<button type="button" class="' + lCls + '" data-st-ml="' + i + '"' + (lDone ? ' disabled' : '') + '>' + esc(pair[0]) + '</button>';
            html += '<button type="button" class="' + rCls + '" data-st-mr="' + rIdx + '"' + (rDone ? ' disabled' : '') + '>' + esc(rightPair[1]) + '</button>';
          });
          html += '</div>';
        }
        if(ans){
          html += '<div class="kgst-fb ' + (ans.ok ? 'ok' : 'no') + '">' + esc(ans.message) + '</div>';
        }
        html += '</div>';
      }
    });

    html += '</div>' +
      '<div class="kgst-foot">' +
        '<button type="button" class="kgst-cta" data-st="next"' + (canAdvance() ? '' : ' disabled') + '>' +
          (S.stepIdx >= STORY.steps.length - 1 ? '결과 보기' : '계속하기') +
        '</button>' +
      '</div>';

    ov.innerHTML = html;
    bindEvents(ov);
    var sc = document.getElementById('kgstScroll');
    if(sc) sc.scrollTop = sc.scrollHeight;
  }

  function playStepById(id){
    var st = STORY.steps.filter(function(x){ return x.id === id; })[0];
    if(!st || !st.text) return;
    StoryVoicePlayer.play(st.key || st.id, st.text);
  }

  function handleMatchTap(side, idx){
    var cur = STORY.steps[S.stepIdx];
    if(!cur || cur.type !== 'match' || S.answered[cur.id]) return;
    if(side === 'L') S.matchSelL = (S.matchSelL === idx ? null : idx);
    else S.matchSelR = (S.matchSelR === idx ? null : idx);

    if(S.matchSelL !== null && S.matchSelR !== null){
      if(S.matchSelL === S.matchSelR){
        S.matchDone[S.matchSelL] = true;
        S.matchSelL = null;
        S.matchSelR = null;
        var doneCount = Object.keys(S.matchDone).length;
        if(doneCount === cur.pairs.length){
          var res = evaluateQuiz(cur, { completed: true });
          S.answered[cur.id] = { ok: res.ok, message: res.message };
          S.xp += res.xp;
          S.correct += 1;
        }
        render();
      } else {
        var wrongL = S.matchSelL, wrongR = S.matchSelR;
        S.matchSelL = null;
        S.matchSelR = null;
        render();
        var ov = document.getElementById('kgstOv');
        if(ov){
          var bl = ov.querySelector('[data-st-ml="' + wrongL + '"]');
          var br = ov.querySelector('[data-st-mr="' + wrongR + '"]');
          if(bl) bl.classList.add('no');
          if(br) br.classList.add('no');
          S.timers.push(setTimeout(function(){
            if(bl) bl.classList.remove('no');
            if(br) br.classList.remove('no');
          }, 360));
        }
        return;
      }
    } else {
      render();
    }
  }

  function bindEvents(ov){
    ov.onclick = function(e){
      var el = e.target && e.target.closest ? e.target.closest('button') : null;
      if(!el) return;
      var act = el.getAttribute('data-st');
      if(act === 'close' || act === 'home'){ close(); return; }
      if(act === 'restart'){ startStory(); return; }
      if(act === 'transcript'){ S.showTranscript = !S.showTranscript; render(); return; }
      if(act === 'next'){
        if(!canAdvance()) return;
        removePopover();
        if(S.stepIdx >= STORY.steps.length - 1){
          S.finished = true;
          saveBest();
          render();
          return;
        }
        S.stepIdx += 1;
        var nxt = STORY.steps[S.stepIdx];
        S.shown.push(nxt);
        render();
        if(nxt.type === 'narr' || nxt.type === 'dlg'){
          StoryVoicePlayer.play(nxt.key || nxt.id, nxt.text);
        }
        return;
      }
      var term = el.getAttribute('data-st-term');
      if(term){ showTermPopover(term); return; }

      var playId = el.getAttribute('data-st-play');
      if(playId){ playStepById(playId); return; }

      var bId = el.getAttribute('data-st-blank');
      if(bId && !S.answered[bId]){
        var stB = STORY.steps.filter(function(x){ return x.id === bId; })[0];
        var val = el.getAttribute('data-val');
        var resB = evaluateQuiz(stB, val);
        S.answered[bId] = { ok: resB.ok, picked: val, message: resB.message };
        if(resB.ok){ S.xp += resB.xp; S.correct += 1; }
        render();
        return;
      }
      var cId = el.getAttribute('data-st-choice');
      if(cId && !S.answered[cId]){
        var stC = STORY.steps.filter(function(x){ return x.id === cId; })[0];
        var idx = Number(el.getAttribute('data-idx'));
        var resC = evaluateQuiz(stC, idx);
        S.answered[cId] = { ok: resC.ok, picked: idx, message: resC.message };
        if(resC.ok){ S.xp += resC.xp; S.correct += 1; }
        render();
        return;
      }
      var oId = el.getAttribute('data-st-ox');
      if(oId && !S.answered[oId]){
        var stO = STORY.steps.filter(function(x){ return x.id === oId; })[0];
        var bVal = el.getAttribute('data-val') === 'true';
        var resO = evaluateQuiz(stO, bVal);
        S.answered[oId] = { ok: resO.ok, picked: bVal, message: resO.message };
        if(resO.ok){ S.xp += resO.xp; S.correct += 1; }
        render();
        return;
      }
      var ml = el.getAttribute('data-st-ml');
      if(ml !== null){ handleMatchTap('L', Number(ml)); return; }
      var mr = el.getAttribute('data-st-mr');
      if(mr !== null){ handleMatchTap('R', Number(mr)); return; }
    };
  }

  function startStory(){
    cleanup();
    S.stepIdx = 0;
    S.shown = [STORY.steps[0]];
    S.answered = {};
    S.xp = 0;
    S.correct = 0;
    S.startedAt = Date.now();
    S.finished = false;
    S.showTranscript = false;
    S.matchSelL = null;
    S.matchSelR = null;
    S.matchDone = {};
    S.matchRightOrder = shuffle([0, 1, 2, 3]);
    render();
    var first = STORY.steps[0];
    if(first && first.text) StoryVoicePlayer.play(first.key || first.id, first.text);
  }

  function open(){
    if(!ENABLED) return;
    if(S.open) return;
    S.open = true;
    var ov = document.createElement('div');
    ov.id = 'kgstOv';
    ov.className = 'kgst-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', '대화 스토리');
    document.body.appendChild(ov);
    startStory();
  }

  function mountFab(){
    if(!ENABLED) return;
    if(document.getElementById('kgstFab')) return;
    var b = document.createElement('button');
    b.id = 'kgstFab';
    b.type = 'button';
    b.className = 'kgst-fab';
    b.setAttribute('aria-label', '대화 스토리 열기');
    b.innerHTML = '<span aria-hidden="true">📖</span><span>대화 스토리(시범)</span>';
    b.onclick = open;
    document.body.appendChild(b);
  }

  if(typeof document !== 'undefined'){
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountFab);
    else mountFab();
    document.addEventListener('click', function(e){
      var t = e.target && e.target.closest ? e.target.closest('[data-act="quit-home"],[data-act="go-home"],[data-sk="tab"]') : null;
      if(t && S.open) close();
    }, true);
  }
  if(global.addEventListener){
    global.addEventListener('pagehide', cleanup);
    global.addEventListener('hashchange', function(){ if(S.open) close(); });
  }

  global.KGStoryQuiz = {
    open: open,
    close: close,
    cleanup: cleanup,
    evaluateQuiz: evaluateQuiz,
    VoicePlayer: StoryVoicePlayer,
    STORY: STORY,
    GLOSSARY: GLOSSARY
  };
})(window);
