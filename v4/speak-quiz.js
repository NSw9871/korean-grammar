/* M110: 무료·무서버 말하기 퀴즈 (음성 대화형 어휘·핵심개념 퀴즈)
 * - 플러그형 VoicePlayer: 사전 생성 audio/voice/<key>.mp3 우선 재생 → 파일 없으면 기기 내장 SpeechSynthesis(ko-KR) 자동 폴백
 * - SpeechRecognition(ko-KR) + 미지원/거부 시 직접 입력/선택지 폴백
 * - 판정 규칙: 정답("정답입니다") / 1회 오답("다시 한 번 말해주세요") / 2회 오답("정답은 [정답]입니다")
 * - 종료 후 대화 내용 검토 대본 + 다시 듣기
 */
(function(global){
  'use strict';

  var CFG = global.KGSpeakQuizConfig || { ns: '', storageKey: '', enabled: false };
  var ENABLED = CFG.enabled === true;

  var QUESTIONS = [
    { id: 'sq1', tag: '품사 핵심', prompt: '사람이나 사물의 이름을 나타내는 품사는 무엇인가요?', answer: '명사', accepts: ['명사', '명사입니다', '명사요'], choices: ['명사', '동사', '형용사', '부사'] },
    { id: 'sq2', tag: '품사 핵심', prompt: '움직임이나 작용을 나타내는 품사는 무엇인가요?', answer: '동사', accepts: ['동사', '동사입니다', '동사요'], choices: ['명사', '동사', '형용사', '조사'] },
    { id: 'sq3', tag: '품사 핵심', prompt: '성질이나 상태를 나타내는 품사는 무엇인가요?', answer: '형용사', accepts: ['형용사', '형용사입니다', '형용사요'], choices: ['동사', '형용사', '관형사', '감탄사'] },
    { id: 'sq4', tag: '문장 성분', prompt: '문장에서 동작이나 상태의 주체가 되는 성분은 무엇인가요?', answer: '주어', accepts: ['주어', '주어입니다', '주어요'], choices: ['주어', '목적어', '서술어', '부사어'] },
    { id: 'sq5', tag: '어휘 핵심', prompt: '한 가지 일로 두 가지 이익을 얻는다는 뜻의 사자성어는 무엇인가요?', answer: '일석이조', accepts: ['일석이조', '일석이조입니다', '일석이조요'], choices: ['일석이조', '작심삼일', '동문서답', '이구동성'] },
    { id: 'sq6', tag: '어휘 핵심', prompt: '단단히 먹은 마음이 사흘을 가지 못한다는 뜻의 사자성어는 무엇인가요?', answer: '작심삼일', accepts: ['작심삼일', '작심삼일입니다', '작심삼일요'], choices: ['일석이조', '작심삼일', '우왕좌왕', '대기만성'] }
  ];

  function norm(s){
    return String(s || '').replace(/\s+/g, '').replace(/[.?!,~…'"]/g, '').toLowerCase();
  }

  /* 순수 판정 함수 (Node VM 단위 테스트 가능) */
  function evaluate(q, userText, attempt){
    var u = norm(userText);
    var list = (q.accepts && q.accepts.length) ? q.accepts : [q.answer];
    var hit = list.some(function(a){
      var na = norm(a);
      return na && (u === na || (u.length >= na.length && u.indexOf(na) >= 0));
    });
    if(hit){
      return { ok: true, done: true, retry: false, message: '정답입니다', voiceKey: 'correct', xp: attempt === 0 ? 10 : 5 };
    }
    if(attempt < 1){
      return { ok: false, done: false, retry: true, message: '다시 한 번 말해주세요', voiceKey: 'retry', xp: 0 };
    }
    return { ok: false, done: true, retry: false, message: '정답은 ' + q.answer + '입니다', voiceKey: 'answer_' + q.id, xp: 0 };
  }

  /* 플러그형 VoicePlayer: 사전 생성 MP3/WebM 우선 → 없으면 SpeechSynthesis(ko-KR) 자동 폴백 */
  var currentAudio = null;
  function pickKoVoice(){
    try{
      if(!global.speechSynthesis || !global.speechSynthesis.getVoices) return null;
      var vs = global.speechSynthesis.getVoices() || [];
      var ko = vs.filter(function(v){ return /^ko/i.test(v.lang || ''); });
      if(!ko.length) return null;
      var pref = ko.filter(function(v){ return /google|natural|neural|yuna|sunhi|injoon/i.test(v.name || ''); });
      return pref[0] || ko[0];
    }catch(e){ return null; }
  }

  var VoicePlayer = {
    stop: function(){
      try{ if(currentAudio){ currentAudio.pause(); currentAudio.currentTime = 0; currentAudio = null; } }catch(e){}
      try{ if(global.speechSynthesis && global.speechSynthesis.cancel) global.speechSynthesis.cancel(); }catch(e){}
    },
    speakTTS: function(text, onEnd){
      try{
        if(!global.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined'){
          if(onEnd) setTimeout(onEnd, 400);
          return;
        }
        global.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(String(text || ''));
        u.lang = 'ko-KR';
        u.rate = 0.96;
        var v = pickKoVoice();
        if(v) u.voice = v;
        var finished = false;
        function done(){ if(finished) return; finished = true; if(onEnd) onEnd(); }
        u.onend = done; u.onerror = done;
        global.speechSynthesis.speak(u);
      }catch(e){ if(onEnd) onEnd(); }
    },
    play: function(key, fallbackText, onStart, onEnd){
      this.stop();
      if(onStart) onStart();
      if(typeof Audio === 'undefined' || !key){
        this.speakTTS(fallbackText, onEnd);
        return;
      }
      var self = this, fellBack = false;
      function fb(){
        if(fellBack) return; fellBack = true;
        self.speakTTS(fallbackText, onEnd);
      }
      try{
        var a = new Audio('audio/voice/' + key + '.mp3');
        currentAudio = a;
        a.onended = function(){ currentAudio = null; if(onEnd) onEnd(); };
        a.onerror = function(){ currentAudio = null; fb(); };
        var p = a.play();
        if(p && typeof p.catch === 'function') p.catch(function(){ currentAudio = null; fb(); });
      }catch(e){ fb(); }
    }
  };

  /* 상태 및 정리 */
  var S = {
    open: false, idx: 0, attempt: 0, cc: true, rec: null, listening: false,
    transcript: [], xp: 0, timers: [], root: null, phase: 'question', locked: false
  };

  function addTimer(fn, ms){
    var id = setTimeout(function(){
      S.timers = S.timers.filter(function(x){ return x !== id; });
      fn();
    }, ms);
    S.timers.push(id);
    return id;
  }

  function clearAllTimers(){
    while(S.timers.length){ clearTimeout(S.timers.pop()); }
  }

  function stopRec(){
    if(S.rec){
      try{ S.rec.onresult = null; S.rec.onerror = null; S.rec.onend = null; S.rec.abort(); }catch(e){}
      S.rec = null;
    }
    S.listening = false;
  }

  function cleanup(){
    clearAllTimers();
    stopRec();
    VoicePlayer.stop();
    S.locked = false;
  }

  function esc(s){
    return String(s || '').replace(/[&<>"']/g, function(c){
      return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c];
    });
  }

  function charSVG(){
    return '<svg class="kgsq-char-svg" viewBox="0 0 160 160" aria-hidden="true">' +
      '<g class="kgsq-char-body">' +
      '<circle cx="80" cy="84" r="56" fill="#6B5BEF"/>' +
      '<circle cx="80" cy="80" r="50" fill="#8273FF"/>' +
      '<path d="M40 68c8-24 28-36 40-36s32 12 40 36c-12-8-26-12-40-12s-28 4-40 12z" fill="#FDE68A" opacity=".28"/>' +
      '<g class="kgsq-eye"><ellipse cx="61" cy="78" rx="7" ry="8.5" fill="#fff"/><circle class="kgsq-pupil" cx="62" cy="78" r="4" fill="#1E2030"/></g>' +
      '<g class="kgsq-eye"><ellipse cx="99" cy="78" rx="7" ry="8.5" fill="#fff"/><circle class="kgsq-pupil" cx="100" cy="78" r="4" fill="#1E2030"/></g>' +
      '<ellipse cx="48" cy="92" rx="7" ry="4" fill="#FFA8C5" opacity=".65"/>' +
      '<ellipse cx="112" cy="92" rx="7" ry="4" fill="#FFA8C5" opacity=".65"/>' +
      '<path class="kgsq-mouth" d="M68 98 Q80 110 92 98" fill="#fff" stroke="#1E2030" stroke-width="3" stroke-linecap="round"/>' +
      '</g></svg>';
  }

  function setVisualState(st){
    if(S.root) S.root.setAttribute('data-state', st || 'idle');
  }

  function showXP(n){
    if(!S.root || !n) return;
    var el = S.root.querySelector('.kgsq-xp-pop');
    if(!el) return;
    el.textContent = '+' + n + ' XP';
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  function render(){
    if(!S.root) return;
    if(S.phase === 'review'){
      var rHtml = '<div class="kgsq-top"><button type="button" class="kgsq-ib" data-sq="close" aria-label="말하기 퀴즈 닫기">×</button>' +
        '<div style="flex:1;font-weight:900;font-size:16px">대화 내용 검토</div>' +
        '<span style="font-size:13px;font-weight:900;color:#18B47B">+' + S.xp + ' XP</span></div>' +
        '<div class="kgsq-stage"><div class="kgsq-review">';
      S.transcript.forEach(function(t, i){
        rHtml += '<div class="kgsq-r-card">' +
          '<div class="kgsq-r-head"><span>' + (i + 1) + '번 · ' + esc(t.tag) + (t.retried ? ' · 재시도' : '') + '</span>' +
          '<span>' + (t.ok ? '정답' : '정답: ' + esc(t.answer)) + '</span></div>' +
          '<div class="kgsq-r-msg bot">' + esc(t.prompt) + '</div>' +
          '<div class="kgsq-r-msg me' + (t.ok ? '' : ' no') + '">나: ' + esc(t.userText || '(응답 없음)') + (t.feedback ? ' → ' + esc(t.feedback) : '') + '</div>' +
          '<button type="button" class="kgsq-r-replay" data-sq="replay" data-i="' + i + '">🔊 다시 듣기</button>' +
          '</div>';
      });
      rHtml += '</div><div style="display:flex;gap:10px;width:100%;margin-top:14px">' +
        '<button type="button" class="kgsq-mic-btn" data-sq="restart" style="flex:1;height:48px;font-size:15px">다시 풀기</button>' +
        '<button type="button" class="kgsq-send" data-sq="close" style="height:48px;padding:0 18px">닫기</button></div></div>';
      S.root.innerHTML = rHtml;
      return;
    }

    var q = QUESTIONS[S.idx];
    var pct = Math.round((S.idx / QUESTIONS.length) * 100);
    var recSupported = !!(global.SpeechRecognition || global.webkitSpeechRecognition);
    var h = '<div class="kgsq-top">' +
      '<button type="button" class="kgsq-ib" data-sq="close" aria-label="말하기 퀴즈 닫기">×</button>' +
      '<div class="kgsq-prog" aria-label="진행률"><i style="width:' + pct + '%"></i></div>' +
      '<button type="button" class="kgsq-cc" data-sq="cc" aria-pressed="' + (S.cc ? 'true' : 'false') + '">CC</button>' +
      '</div>' +
      '<div class="kgsq-stage">' +
      '<div class="kgsq-char-wrap"><div class="kgsq-wave"></div><div class="kgsq-wave w2"></div>' + charSVG() + '<span class="kgsq-xp-pop">+10 XP</span></div>' +
      '<div class="kgsq-bub' + (S.cc ? '' : ' is-cc-off') + '"><span class="kgsq-tag">' + esc(q.tag) + ' · ' + (S.idx + 1) + '/' + QUESTIONS.length + '</span><span class="kgsq-sub-text">' + esc(q.prompt) + '</span></div>' +
      '<div class="kgsq-fb" id="kgsq-fb" role="status"></div>' +
      '<div class="kgsq-mic-area">' +
      '<div class="kgsq-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<button type="button" class="kgsq-mic-btn" data-sq="mic" id="kgsq-mic">' + (S.listening ? '⏹ 탭하여 보내기' : '🎤 탭하여 말하기') + '</button>' +
      '<div class="kgsq-mic-note">' + (recSupported ? '마이크로 답하거나 아래 입력/선택지로 바로 답할 수 있어요.' : '이 브라우저는 음성 인식을 지원하지 않아 아래 입력/선택지를 이용해 주세요.') + '</div>' +
      '</div>' +
      '<div class="kgsq-fallback">' +
      '<div class="kgsq-input-row"><input class="kgsq-input" id="kgsq-input" type="text" placeholder="직접 입력해서 보내기" autocomplete="off"><button type="button" class="kgsq-send" data-sq="send">보내기</button></div>' +
      '<div class="kgsq-chips">' + q.choices.map(function(c){ return '<button type="button" class="kgsq-chip" data-sq="chip" data-v="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
      '</div></div>';
    S.root.innerHTML = h;
  }

  function askCurrent(){
    var q = QUESTIONS[S.idx];
    if(!q) return;
    VoicePlayer.play('q_' + q.id, q.prompt, function(){ setVisualState('speaking'); }, function(){ if(!S.listening) setVisualState('idle'); });
  }

  function handleAnswer(rawText){
    if(S.locked || S.phase !== 'question') return;
    var text = String(rawText || '').trim();
    if(!text) return;
    stopRec();
    S.locked = true;
    var q = QUESTIONS[S.idx];
    var res = evaluate(q, text, S.attempt);
    var fb = S.root && S.root.querySelector('#kgsq-fb');
    if(fb){
      fb.className = 'kgsq-fb ' + (res.ok ? 'ok' : (res.retry ? 'retry' : 'no'));
      fb.textContent = res.message;
    }
    if(res.ok){
      S.xp += res.xp;
      setVisualState('correct');
      showXP(res.xp);
      S.transcript.push({ id: q.id, tag: q.tag, prompt: q.prompt, answer: q.answer, userText: text, ok: true, retried: S.attempt > 0, feedback: res.message });
    } else if(res.retry){
      setVisualState('wrong');
    } else {
      setVisualState('wrong');
      S.transcript.push({ id: q.id, tag: q.tag, prompt: q.prompt, answer: q.answer, userText: text, ok: false, retried: true, feedback: res.message });
    }
    VoicePlayer.play(res.voiceKey, res.message, null, function(){
      addTimer(function(){
        S.locked = false;
        if(res.done){
          S.attempt = 0;
          if(S.idx + 1 >= QUESTIONS.length){
            S.phase = 'review';
            saveLastXP();
            render();
            setVisualState('idle');
          } else {
            S.idx++;
            render();
            askCurrent();
          }
        } else {
          S.attempt++;
          setVisualState('idle');
          var inp = S.root && S.root.querySelector('#kgsq-input');
          if(inp){ inp.value = ''; }
        }
      }, 420);
    });
  }

  function saveLastXP(){
    try{
      if(global.localStorage){
        global.localStorage.setItem(CFG.storageKey, JSON.stringify({ lastXP: S.xp, lastAt: Date.now(), count: S.transcript.length }));
      }
    }catch(e){}
  }

  function toggleMic(){
    if(S.locked) return;
    if(S.listening){
      stopRec();
      var inp = S.root && S.root.querySelector('#kgsq-input');
      var v = inp ? inp.value.trim() : '';
      if(v) handleAnswer(v);
      else { render(); }
      return;
    }
    var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    if(!SR){
      var fb = S.root && S.root.querySelector('#kgsq-fb');
      if(fb){ fb.className = 'kgsq-fb retry'; fb.textContent = '마이크 음성 인식을 지원하지 않아 아래 입력/선택지로 답해 주세요.'; }
      return;
    }
    VoicePlayer.stop();
    try{
      var rec = new SR();
      rec.lang = 'ko-KR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      S.rec = rec;
      S.listening = true;
      setVisualState('listening');
      var mb = S.root && S.root.querySelector('#kgsq-mic');
      if(mb){ mb.classList.add('is-rec'); mb.textContent = '⏹ 탭하여 보내기'; }
      rec.onresult = function(e){
        var txt = '';
        try{ txt = e.results[0][0].transcript; }catch(err){}
        S.listening = false; S.rec = null;
        if(txt){ handleAnswer(txt); }
        else { setVisualState('idle'); }
      };
      rec.onerror = function(){
        stopRec();
        setVisualState('idle');
        var fb2 = S.root && S.root.querySelector('#kgsq-fb');
        if(fb2){ fb2.className = 'kgsq-fb retry'; fb2.textContent = '마이크 권한이 없거나 인식이 중단됐어요. 아래 입력/선택지로 답해 주세요.'; }
        var mb2 = S.root && S.root.querySelector('#kgsq-mic');
        if(mb2){ mb2.classList.remove('is-rec'); mb2.textContent = '🎤 탭하여 말하기'; }
      };
      rec.onend = function(){
        if(S.listening){
          S.listening = false; S.rec = null; setVisualState('idle');
          var mb3 = S.root && S.root.querySelector('#kgsq-mic');
          if(mb3){ mb3.classList.remove('is-rec'); mb3.textContent = '🎤 탭하여 말하기'; }
        }
      };
      rec.start();
    }catch(e){
      stopRec();
      setVisualState('idle');
    }
  }

  function open(){
    if(!ENABLED) return;
    if(typeof document === 'undefined') return;
    close();
    S.open = true; S.idx = 0; S.attempt = 0; S.xp = 0; S.transcript = []; S.phase = 'question'; S.locked = false;
    var ov = document.createElement('div');
    ov.className = 'kgsq-ov';
    ov.id = 'kgsq-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', '말하기 퀴즈');
    ov.addEventListener('click', function(e){
      var el = e.target && e.target.closest ? e.target.closest('[data-sq]') : null;
      if(!el) return;
      var act = el.getAttribute('data-sq');
      if(act === 'close'){ close(); }
      else if(act === 'cc'){
        S.cc = !S.cc;
        el.setAttribute('aria-pressed', S.cc ? 'true' : 'false');
        var b = S.root && S.root.querySelector('.kgsq-bub');
        if(b) b.classList.toggle('is-cc-off', !S.cc);
      }
      else if(act === 'mic'){ toggleMic(); }
      else if(act === 'send'){
        var inp = S.root && S.root.querySelector('#kgsq-input');
        if(inp && inp.value.trim()) handleAnswer(inp.value.trim());
      }
      else if(act === 'chip'){ handleAnswer(el.getAttribute('data-v')); }
      else if(act === 'restart'){ open(); }
      else if(act === 'replay'){
        var ti = +el.getAttribute('data-i');
        var t = S.transcript[ti];
        if(t) VoicePlayer.play('q_' + t.id, t.prompt + '. 정답은 ' + t.answer + '입니다.');
      }
    });
    ov.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ close(); return; }
      if(e.key === 'Enter' && e.target && e.target.id === 'kgsq-input'){
        e.preventDefault();
        if(e.target.value.trim()) handleAnswer(e.target.value.trim());
      }
    });
    document.body.appendChild(ov);
    S.root = ov;
    render();
    askCurrent();
  }

  function close(){
    cleanup();
    if(S.root && S.root.parentNode) S.root.parentNode.removeChild(S.root);
    S.root = null;
    S.open = false;
  }

  function mountFab(){
    if(!ENABLED) return;
    if(typeof document === 'undefined' || document.getElementById('kgsq-fab')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'kgsq-fab';
    b.className = 'kgsq-fab';
    b.setAttribute('data-sq-open', '1');
    b.setAttribute('aria-label', '말하기 퀴즈 열기');
    b.textContent = '🎤 말하기';
    b.addEventListener('click', open);
    document.body.appendChild(b);
    function syncVis(){
      var hide = false;
      try{
        if(typeof state !== 'undefined' && state && state.view === 'quiz') hide = true;
      }catch(e){}
      b.style.display = hide ? 'none' : 'flex';
    }
    syncVis();
    setInterval(syncVis, 600);
  }

  if(typeof document !== 'undefined'){
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountFab);
    else mountFab();
    document.addEventListener('click', function(e){
      var t = e.target && e.target.closest ? e.target.closest('[data-act="quit-home"],[data-act="go-home"],[data-sk="tab"]') : null;
      if(t && S.open) close();
    }, true);
  }
  if(typeof window !== 'undefined'){
    window.addEventListener('pagehide', cleanup);
    window.addEventListener('hashchange', function(){ if(S.open) close(); });
  }

  global.KGSpeakQuiz = {
    open: open,
    close: close,
    cleanup: cleanup,
    evaluate: evaluate,
    VoicePlayer: VoicePlayer,
    QUESTIONS: QUESTIONS
  };
})(typeof window !== 'undefined' ? window : globalThis);
