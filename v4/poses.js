/* 4차 베타(12-25): Nam이 올린 서윤·하준 표정 그림(말하기·정답 기쁨·오답 아쉬움·만점 환호)으로 캐릭터 자리를 바꿈.
   그림은 img/poses/ 에 머리 위치를 맞춰 잘라 둠(_face: 얼굴 칸, _full: 결과 화면).
   채점·기록은 건드리지 않고, 보이는 그림 주소만 바꾼다. 새 디자인을 끄면 예전 그림 그대로. */
(function(){
  'use strict';
  function designOn(){ try{ return localStorage.getItem('kgchk_v4.v1.rd.off') !== '1'; }catch(e){ return true; } }
  var WHO = null;
  function who(src){
    var A = window.WINTER_ART; if(!A || !src) return null;
    if(!WHO){ WHO = {}; WHO[A.student] = 'seoyun'; WHO[A.hajun] = 'hajun'; if(A.result) WHO[A.result] = 'seoyun'; }
    if(WHO[src]) return WHO[src];
    var m = String(src).match(/img\/poses\/(seoyun|hajun)_/); return m ? m[1] : null;
  }
  function P(w, mood, kind){ return 'img/poses/' + w + '_' + mood + '_' + (kind || 'face') + '.webp'; }
  function set(el, attr, url){ if(el.getAttribute(attr) !== url) el.setAttribute(attr, url); }
  var busy = false;
  function apply(){
    busy = false;
    if(!designOn()) return;
    var qs = document.getElementById('quizScreen');
    var fb = qs && qs.querySelector('.fb');
    var mood = fb ? (fb.classList.contains('correct') ? 'joy' : 'sad') : 'talk';
    /* 문제 내는 캐릭터(말풍선 옆) */
    Array.prototype.forEach.call(document.querySelectorAll('img.fx-ask-face, img.lk-face'), function(img){
      var w = img.getAttribute('data-pw') || who(img.getAttribute('src')); if(!w) return;
      img.setAttribute('data-pw', w); img.classList.add('pz-face');
      set(img, 'src', P(w, img.classList.contains('fx-ask-face') ? mood : 'talk'));
    });
    /* 대화형의 서윤·하준 */
    Array.prototype.forEach.call(document.querySelectorAll('#quizScreen .dlg-thread img.winter-face, #quizScreen .dlg-row img'), function(img){
      var w = img.getAttribute('data-pw') || who(img.getAttribute('src')); if(!w) return;
      img.setAttribute('data-pw', w); img.classList.add('pz-face');
      set(img, 'src', P(w, 'talk'));
    });
    /* 결과 화면: 만점 환호, 80점 이상 기쁨, 50점 미만 아쉬움 */
    var rc = document.querySelector('#screen .resultcard');
    if(rc){
      var pe = rc.querySelector('.rpct'), pct = pe ? parseInt(pe.textContent, 10) || 0 : 0;
      var rm = pct === 100 ? 'cheer' : pct >= 80 ? 'joy' : pct < 50 ? 'sad' : 'talk';
      Array.prototype.forEach.call(rc.querySelectorAll('svg.pose-art'), function(svg){
        var im = svg.querySelector('image'); if(!im) return;
        var w = svg.getAttribute('data-pw') || who(im.getAttribute('href') || im.getAttribute('xlink:href')); if(!w) return;
        if(!svg.getAttribute('data-pw')){
          svg.setAttribute('data-pw', w);
          /* 예전 그림에 맞춰 그린 입·눈물 덧그림은 새 그림과 안 맞아서 뺀다 */
          Array.prototype.slice.call(svg.children).forEach(function(c){ if(c !== im) c.remove(); });
          var vb = (svg.getAttribute('viewBox') || '0 0 100 100').split(/\s+/).map(Number), s = Math.max(vb[2], vb[3]);
          svg.setAttribute('viewBox', ((vb[2] - s) / 2) + ' ' + ((vb[3] - s) / 2) + ' ' + s + ' ' + s);
          im.setAttribute('x', 0); im.setAttribute('y', 0); im.setAttribute('width', vb[2]); im.setAttribute('height', vb[3]);
          im.setAttribute('preserveAspectRatio', 'xMidYMid meet');
          svg.classList.add('pz-result');
        }
        set(im, 'href', P(w, rm, 'full'));
      });
      Array.prototype.forEach.call(rc.querySelectorAll('img.winter-result-art, img.score-portrait'), function(img){
        var w = img.getAttribute('data-pw') || who(img.getAttribute('src')); if(!w) return;
        img.setAttribute('data-pw', w); set(img, 'src', P(w, rm, 'full'));
      });
    }
  }
  function kick(){ if(busy) return; busy = true; (window.requestAnimationFrame || setTimeout)(apply); }
  function start(){
    var mo = new MutationObserver(kick);
    mo.observe(document.body, { childList: true, subtree: true });
    kick();
    /* 처음 볼 때 깜빡이지 않게 미리 불러 둠 */
    ['seoyun', 'hajun'].forEach(function(w){ ['talk', 'joy', 'sad'].forEach(function(m){ var i = new Image(); i.src = P(w, m); }); });
  }
  if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
