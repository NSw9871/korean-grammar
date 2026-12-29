/* 첫 글자 힌트 키: Q → 1 (한글 자판에서 Q가 ㅂ이라 ㅂ으로 시작하는 낱말에 걸림, 남님 12-23 요청)
   점검용: 지피티 어휘 시안(인수인계 1223)의 화면·채점을 앱의 어휘형 단계에 붙인다.
   채점 규칙은 vocab-pilot.js(지피티 원본 그대로), 화면은 vocab-integration.js 원본에서 단계 번호만 일반화.
   1194는 지피티 60문항의 초급·중급·고급 묶음, 나머지는 data/vocab-bank.js. 회차마다 15문항 중 무작위 10. */
var VP_STAGES={1194:{pools:[0,1,2]}};
/* 새로 쓴 어휘 묶음(data/vocab-bank.js): 단계 번호 → [1회차 15, 2회차 15, 3회차 15] */
if(window.KGV2_VOCAB_BANK)Object.keys(KGV2_VOCAB_BANK).forEach(function(id){VP_STAGES[id]={pools:KGV2_VOCAB_BANK[id]};});
/* 어휘형 단계는 회차 3개 × 10문항으로 보이게(지도·단계 시트) */
Object.keys(VP_STAGES).forEach(function(id){var m=STAGE_BY_ID[id];if(m)m.counts={items:10,silver:10,gold:10};});
var vpCount=roundCount;roundCount=function(m,r){return m&&VP_STAGES[m.id]?(r>=1&&r<=3?10:0):vpCount(m,r);};
function vpPool(id,r){var p=VP_STAGES[id].pools[r-1];return typeof p==='number'?(window.KGV2_VOCAB_PILOT||[])[p]:p;}
var VP_LEVELS=['초급','중급','고급','최고급'];
function isVocabPilot(){return !!(run&&VP_STAGES[run.stageId]&&run.vocabPilot);}
function vpLevelName(){return run.round+'회차';}
var vpStart=startRun;
startRun=function(id,r){
  var cfg=VP_STAGES[id];
  if(!cfg||!window.VocabPilot)return vpStart(id,r);
  var m=STAGE_BY_ID[id];
  if(!isStageOpen(m)){toast('아직 잠긴 단계예요');return;}
  if(!isRoundOpen(m,r)){toast('앞 회차를 80점 이상으로 통과해 주세요');return;}
  var pool=vpPool(id,r);
  if(!pool||!pool.length){toast('이 회차는 아직 준비 중이에요');return;}
  if(heartsSync().hearts<=0){toast('하트가 모두 떨어졌어요. '+fmtMMSS(heartRemainMs())+' 뒤에 1개가 채워져요');return;}
  var key='kgchk_v4.v1.vocabPilot.prior.'+id+'.'+r,prior=[];try{prior=JSON.parse(store.get(key,'[]'))||[];}catch(_){}
  var selected=VocabPilot.sample(pool,Array.isArray(prior)?prior:[]);
  var items={};selected.forEach(function(i){items[i.id]=i;});
  store.set(key,JSON.stringify(selected.map(function(i){return i.id;})));
  run={stageId:id,round:r,ids:selected.map(function(i){return i.id;}),items:items,startedAt:Date.now(),len:selected.length,i:0,hits:[],picks:{},correct:0,streak:0,gain:0,draft:{text:'',hintUsed:false},reason:null,vocabPilot:true,redo:kgRoundPassed(id,r)}; /* QA 1차 2-1: 어휘 스페셜도 통과한 회차 재도전은 XP 20% */
  last=null;state.sheet=null;state.view='quiz';state.resultCtx={level:m.level,topic:m.topic};radioStopAudio();render();
};
var vpDraft=newDraft;newDraft=function(it){return it&&it.id&&/v\d+q\d+$/.test(it.id)?{text:'',hintUsed:false}:vpDraft(it);};
function vpEl(id){return document.getElementById(id);}
const VP_WIDTH_KEY='kgchk_v4.v1.vocabWidth';
function vpWidthOn(){return store.get(VP_WIDTH_KEY,'1')==='1';}
function vpWidthButton(id){
  const on=vpWidthOn();
  return '<button type="button" class="vp-opt" '+(id?'id="'+id+'" ':'')+'data-act="vp-toggle-width" aria-pressed="'+on+'" title="어휘 퀴즈 옵션: 글자 수에 맞춰 빈칸 크기를 표시">'+(on?'빈칸 글자수 ON':'빈칸 글자수 OFF')+'</button>';
}
function vpExampleHTML(example){
  if(!example)return '';
  return String(example).split('___').map(rich).join('<span class="vp-example-blank" aria-label="빈칸"></span>');
}
function vpApplyWidth(){
  const card=vpEl('vpCard'),input=vpEl('vpInput'),button=vpEl('vpWidthButton');
  if(!card||!input)return;
  const on=vpWidthOn();
  card.classList.toggle('vp-size-on',on);
  input.placeholder='';
  if(button){button.textContent=on?'빈칸 글자수 ON':'빈칸 글자수 OFF';button.setAttribute('aria-pressed',String(on));}
}
// Coalesce only explicit input/render/viewport transitions; no scroll event feedback loop.
let vpTall=0,vpFitTimer=0,vpViewportW=0,vpFitToken=0,vpLastViewport='';
function vpScheduleFit(){
  clearTimeout(vpFitTimer);
  const token=++vpFitToken,expected=run,idx=run&&run.i;
  vpFitTimer=setTimeout(()=>{if(token===vpFitToken&&run===expected&&run&&idx===run.i)vpFitViewport();},160);
}
function vpFitViewport(){
  const form=vpEl('vpForm'),input=vpEl('vpInput'),wrap=vpEl('quizScreen');
  if(!form||!input||!wrap||!isVocabPilot()||state.view!=='quiz')return;
  const vv=window.visualViewport,viewH=vv?vv.height:window.innerHeight,viewW=vv?vv.width:window.innerWidth;
  if(!vpViewportW||Math.abs(viewW-vpViewportW)>65){vpTall=viewH;}
  vpViewportW=viewW;vpTall=Math.max(vpTall,viewH,window.innerHeight);
  const keyboard=viewW<650&&document.activeElement===input&&(vpTall-viewH>98||window.innerHeight-viewH>98);
  wrap.classList.toggle('vp-keyboard',keyboard);
  if(!keyboard&&!last)return;
  // Do not scroll toward dictionary links/help. Show the question and answer row, and after grading the correct answer.
  const off=vv?vv.offsetTop:0,margin=6;
  const top=vpEl('vpPrompt').getBoundingClientRect().top;
  const correct=vpEl('vpCorrect'), feedback=vpEl('vpFeedback').firstElementChild;
  const target=last?(feedback||(!correct.hidden?correct:form)):(!vpEl('vpEnding').hidden?vpEl('vpEnding'):form);
  const bottom=target.getBoundingClientRect().bottom;
  const low=bottom-(off+viewH-margin),high=top-(off+margin);
  let delta=0;
  if(low<=high){delta=Math.max(low,Math.min(0,high));}
  else if(low>0){delta=low;} // If physically impossible to fit, expose the answer with least movement.
  if(Math.abs(delta)>3)window.scrollBy({top:delta,left:0,behavior:'instant'});
}
function vpResizeFit(){
  const v=window.visualViewport,k=(v?v.width:innerWidth)+':'+(v?v.height:innerHeight);
  if(k!==vpLastViewport){vpLastViewport=k;vpScheduleFit();}
}
window.addEventListener('resize',vpResizeFit,{passive:true});
if(window.visualViewport)window.visualViewport.addEventListener('resize',vpResizeFit,{passive:true});
window.addEventListener('touchstart',()=>{clearTimeout(vpFitTimer);++vpFitToken;},{passive:true});
let vpRenderedRun=null,vpRenderedIndex=-1,vpAdvLock=0,vpComposing=false;
function vpFocus(){const i=vpEl('vpInput');if(i&&document.activeElement!==i)i.focus({preventScroll:true});}
function vpAct(action){
  if(!isVocabPilot()||state.view!=='quiz')return;
  if(last){
    if(action==='hint')return;
    const now=Date.now();
    if(now-vpAdvLock<220)return;
    vpAdvLock=now;
    vpComposing=false;
    if(run&&run.i+1>=run.len){finishRun('done');}
    else{advance();if(state.view==='quiz')vpFocus();}
    return;
  }
  const input=vpEl('vpInput'),it=currentItem(),d=run.draft;
  if(!input||!it)return;
  if(action==='confirm'&&!VocabPilot.norm(input.value)){
    const notice=vpEl('vpEnding');
    if(notice){notice.hidden=false;notice.textContent='답을 입력하거나 첫 글자 힌트(1)를 눌러 보세요.';}
    vpFocus();
    return;
  }
  const out=VocabPilot.decide(it,d,input.value,action);
  d.text=out.given;
  if(out.kind==='hint'){d.hintUsed=true;var cur=input.value.replace(/\s+/g,'');if(cur.indexOf(out.letter)!==0){input.value=out.letter;}d.text=input.value;vpEl('vpHint').setAttribute('aria-expanded','true');vpEl('vpHint').disabled=true;input.classList.add('vp-hinted');vpFocus();try{var L=input.value.length;input.setSelectionRange(L,L);}catch(_){}return;} /* 첫 글자는 정답 칸 안에 넣고, 이어서 다음 글자를 쓸 수 있게(남님 12-23) */
  if(out.kind==='ending'||out.kind==='typo'){
    d.endingRetry=true;
    const notice=vpEl('vpEnding');notice.hidden=false;notice.replaceChildren();
    const mark=document.createElement('strong');
    const raw=input.value,chars=[...raw],normalized=VocabPilot.norm(raw);
    let start=raw.length,end=raw.length;
    if(out.kind==='typo'){
      const pieces=[...normalized],idx=out.typoIndex;
      notice.append(document.createTextNode(pieces.slice(0,idx).join('')));
      mark.textContent=pieces[idx];notice.append(mark,document.createTextNode(pieces.slice(idx+1).join('')+' · 색칠된 글자를 다시 확인해 보세요.'));
      let cursor=0,nonSpace=0;
      for(const c of chars){if(!/\s/.test(c)){if(nonSpace===idx){start=cursor;end=cursor+c.length;break;}nonSpace++;}cursor+=c.length;}
    }else{
      notice.append(document.createTextNode('끝 글자 '));mark.textContent=out.ending||'다';notice.append(mark,document.createTextNode(' 부분을 한 번 더 확인해 보세요.'));
      start=Math.max(0,raw.length-(out.ending?1:0));
    }
    input.classList.add('vp-ending-retry');vpFocus();
    input.setSelectionRange(start,end);vpScheduleFit();return;
  }
  vpEl('vpEnding').hidden=true;input.classList.remove('vp-ending-retry');
  d.judgement=out;run.picks[run.i]=out.given;
  gradeItem(it,out.correct,out.given,out.given);if(state.view==='quiz')vpFocus();
}
function vpQuiz(){
  const i=currentItem(),screen=vpEl('screen'),newRun=vpRenderedRun!==run||!vpEl('vpInput');
  let prev=lastView;
  if(prev==='map'&&typeof mapScrollY!=='undefined')mapScrollY=window.scrollY||0;
  lastView='quiz';
  const app=vpEl('app'),vm=STAGE_BY_ID[run.stageId]||{};app.setAttribute('data-level',String(vm.level||1));app.setAttribute('data-topic','special');
  if(newRun){
    screen.innerHTML='<div class="wrap" id="quizScreen" data-stage="'+run.stageId+'"><div class="qhead" id="vpHead"></div><div class="bar" id="vpBar"></div><div class="qcard vp-card" id="vpCard" data-itype="write"><div class="qtop" id="vpTags"></div><p class="qtext" id="vpPrompt"></p><p class="vp-example" id="vpExample"></p><div class="vp-hint"><button type="button" class="btn ghost" id="vpHint" aria-controls="vpFirst" aria-expanded="false">첫 글자 힌트(1) - 오답 처리</button><strong id="vpFirst" class="vp-first" aria-live="polite"></strong></div><form class="vp-form" id="vpForm"><label class="vp-field">내 답<input id="vpInput" type="text" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-describedby="vpPrompt vpExample vpHelp vpCorrect" placeholder="정답을 쓰세요"></label><button type="submit" class="btn primary" id="vpCheck">확인</button></form><p id="vpEnding" class="vp-ending" role="status" hidden></p><p class="vp-canonical" id="vpCorrect" aria-live="polite" aria-atomic="true" hidden></p><p class="vp-help" id="vpHelp">1 / 빈칸 엔터: 첫 글자 힌트 · 확인: 정답 보기</p><div id="vpFeedback" class="vp-feedback" aria-live="polite" aria-atomic="true"></div></div></div>';
    let input=vpEl('vpInput');vpComposing=false;
    input.addEventListener('focus',vpScheduleFit);
    input.addEventListener('blur',()=>{vpComposing=false;});
    input.oncompositionstart=()=>{vpComposing=true;};input.oncompositionend=()=>{vpComposing=false;};
    input.oninput=()=>{if(last){input.value=run.draft.text;return;}if(/[1１]/.test(input.value)){input.value=input.value.replace(/[1１]/g,'');run.draft.text=input.value;vpAct('hint');return;}run.draft.text=input.value;}; /* 휴대폰 키보드처럼 키 이름이 안 오는 경우에도 1을 힌트로 */
    input.onbeforeinput=e=>{if(last)e.preventDefault();};
    input.onkeydown=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(last){
        if(e.key==='Enter'){e.preventDefault();e.stopPropagation();vpComposing=false;if(!e.repeat)vpAct('confirm');}
        return;
      }
      if(vpComposing||e.isComposing||e.keyCode===229)return;
      if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)vpAct('enter');}
      else if(e.key==='1'){e.preventDefault();e.stopPropagation();if(!e.repeat)vpAct('hint');}
    };
    vpEl('vpForm').onsubmit=e=>{e.preventDefault();vpComposing=false;vpAct('confirm');};
    vpEl('vpCheck').onclick=e=>{vpComposing=false;if(last){e.preventDefault();vpAct('confirm');}};
    vpEl('vpHint').onclick=()=>{vpComposing=false;vpAct('hint');};
    vpEl('vpHint').onpointerdown=e=>{if(document.activeElement===input)e.preventDefault();};
    vpEl('vpHint').onmousedown=e=>{if(document.activeElement===input)e.preventDefault();};
    vpRenderedRun=run;vpRenderedIndex=-1;vpTall=window.innerHeight;vpViewportW=window.innerWidth;
    vpEl('sheetroot').innerHTML='';
    if(prev!=='quiz')window.scrollTo(0,0);
  }
  if(vpRenderedIndex!==run.i){
    if(!i||!i.answer||!i.answer.length)return;
    vpRenderedIndex=run.i;
    const _card=vpEl('vpCard');if(_card){_card.classList.remove('lk-out','lk-down');_card.style.opacity='';_card.style.transform='';}
    const len=[...VocabPilot.norm(i.answer[0])].length;
    vpEl('vpCard').style.setProperty('--vp-count',String(len));
    var _posMap={'명사':'명','동사':'동','형용사':'형','부사':'부','관형사':'관','대명사':'대','수사':'수','조사':'조','감탄사':'감','의존명사':'의존명','보조용언':'보조','접사':'접','어미':'어미'};
    var _vk=String(i.vocabKind||'').trim(),_pTag=_vk?(_posMap[_vk]||_vk):'';
    vpEl('vpPrompt').innerHTML=(_pTag?'<span class="vp-pos-tag" aria-label="'+esc(_vk)+'">['+esc(_pTag)+']</span> ':'')+rich(i.q);
    vpEl('vpExample').innerHTML=vpExampleHTML(i.example);vpEl('vpExample').hidden=!i.example;
    vpEl('vpTags').innerHTML='<span class="tag num">✍️ 어휘</span><span class="tag plain vp-tag">'+esc(vpLevelName())+'</span>'+vpWidthButton('vpWidthButton');
    const opt=vpEl('vpWidthButton'),holdFocus=e=>{if(document.activeElement===vpEl('vpInput'))e.preventDefault();};
    opt.onpointerdown=holdFocus;opt.onmousedown=holdFocus;
    vpApplyWidth();
    vpEl('vpInput').disabled=false;vpEl('vpInput').readOnly=false;vpEl('vpInput').value=run.draft.text||'';vpEl('vpInput').removeAttribute('aria-invalid');vpEl('vpInput').classList.remove('vp-ending-retry');vpEl('vpEnding').hidden=true;vpEl('vpEnding').textContent='';
    vpEl('vpFirst').textContent='';vpEl('vpHint').setAttribute('aria-expanded','false');vpEl('vpHint').disabled=false;vpEl('vpInput').classList.remove('vp-hinted');
    vpEl('vpCorrect').hidden=true;vpEl('vpCorrect').textContent='';vpEl('vpFeedback').textContent='';
    vpComposing=false;vpEl('vpHelp').hidden=false;vpEl('vpCheck').type='submit';vpEl('vpCheck').className='btn primary';vpEl('vpCheck').textContent='확인';
  }
  vpEl('vpHead').innerHTML='<button class="iconbtn" data-act="quit" aria-label="그만두기">←</button><div class="meta"><b>어휘 · '+esc(vpLevelName())+'</b><span>'+ (run.i+1)+' / '+run.len+' 문항</span></div><span class="chip plain">🔥 '+run.streak+'</span>'+heartsChipHTML();
  vpEl('vpBar').innerHTML=run.ids.map((_,x)=>'<i class="'+(x<=run.i&&run.hits[x]!==undefined?(run.hits[x]?'on':'bad'):x===run.i?'cur':'')+'"></i>').join('');
  if(last){
    const j=run.draft.judgement;const answer=i.answer[0];
    vpEl('vpHint').disabled=true;
    vpEl('vpInput').setAttribute('aria-invalid',j.correct?'false':'true');
    // Always retain the original typed answer; show the canonical spelling separately.
    vpEl('vpCorrect').textContent=!j.correct?'정답: '+answer:'';
    vpEl('vpCorrect').hidden=!!j.correct;
    /* 채점 뒤에는 예문 빈칸에 정답을 채워 보여 줘요(남님 12-23: 맞혀도 빈칸이 다시 보이던 문제) */
    if(i.example)vpEl('vpExample').innerHTML=String(i.example).split('___').map(rich).join('<b class="vp-example-fill">'+esc(answer)+'</b>');
    vpEl('vpHelp').hidden=true;
    const label=run.i+1>=run.len||heartsSync().hearts<=0?'결과 보기':'다음';
    vpComposing=false;vpEl('vpCheck').type='button';vpEl('vpCheck').textContent=label;vpEl('vpCheck').className='btn '+(j.correct?'vp-good':'vp-bad');
    vpEl('vpFeedback').innerHTML='<p>'+(j.correct?(j.similar?'유사 정답 인정 · 표준 답: '+esc(answer):'정답이에요.'):j.hintUsed?'힌트 사용 · 오답(0점)':'오답(0점)')+' · 엔터 또는 ‘'+label+'’</p><p><a href="https://ko.dict.naver.com/#/search?query='+encodeURIComponent(answer)+'" target="_blank" rel="noopener noreferrer">네이버 국어사전</a> · <a href="https://stdict.korean.go.kr/search/searchResult.do?pageSize=10&amp;searchKeyword='+encodeURIComponent(answer)+'" target="_blank" rel="noopener noreferrer">표준국어대사전</a></p>';
  }
  keepScroll=false;vpScheduleFit();
}
var vpBaseRender=render;render=function(){if(state.view==='quiz'&&isVocabPilot())return vpQuiz();vpRenderedRun=null;vpRenderedIndex=-1;return vpBaseRender();};
var vpOriginalAction=doAction;
doAction=function(act,t){
  if(act==='vp-toggle-width'){store.set(VP_WIDTH_KEY,vpWidthOn()?'0':'1');if(state.view==='quiz'&&isVocabPilot()){vpApplyWidth();vpScheduleFit();}else{keepScroll=true;render();}return;}
  return vpOriginalAction(act,t);
};
document.addEventListener('keydown',function(e){
  if(!isVocabPilot()||state.view!=='quiz'||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  if(last&&e.key==='Enter'&&!e.defaultPrevented){e.preventDefault();vpComposing=false;vpAct('confirm');return;}
  if(last||e.defaultPrevented||e.isComposing||e.keyCode===229||e.key!=='1')return;
  if(e.target&&/^(TEXTAREA|INPUT)$/.test(e.target.tagName))return;
  e.preventDefault();vpAct('hint');
});
