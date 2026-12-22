/* v2 quiz order: keep story-based modes contiguous; randomize independent questions. */
(function(G){
"use strict";
var TYPES={mc:1,dialog:1,radio:1,book:1};
var SEQ={dialog:1,radio:1,book:1,write:1};
var C="①②③④⑤⑥⑦⑧⑨⑩";
function norm(x){
  x=String(x||"").normalize("NFC").trim().replace(/\s+/g," ");
  return x.length<=22 && x.split(" ").length<=3 && /[가-힣]/.test(x) ? x : "";
}
function keys(it,stage){
  if(Array.isArray(it.targetKeys))return Array.from(new Set(it.targetKeys.map(norm).filter(Boolean)));
  var h=[], q=it.q||"";
  var src=[q].concat(it.sent||[],(it.lines||[]).map(function(x){return x.text;}),it.script||[],(it.pairs||[]).map(function(x){return x[0];}));
  if(/밑줄/.test(q)&&Array.isArray(it.options))src=src.concat(it.options);
  src.forEach(function(t){ for(var m of String(t).matchAll(/\[\[(.*?)\]\]/g)) h.push(norm(m[1])); });
  var scope=q.includes("밑줄")||q.includes("품사")||q.includes("형태소")||q.includes("문장 성분")||q.includes("문장성분")||q.includes("조사")||q.includes("활용")||q.includes("붙");
  if(scope) for(var x of q.matchAll(/[‘'“]([^‘’'“”\r\n]+)[’'”]/g)){
    var k=norm(x[1]);
    // The designated article is the curriculum topic, not a repeated sample in these dedicated stages.
    if((stage===4101||stage===4102)&&k==="이다")continue;
    if(k&&!/^(명사|대명사|수사|동사|형용사|관형사|부사|감탄사|조사|보조사|서술격 조사|접사|접미사|접두사|어미|어간|형태소|주어|목적어|서술어|부사어|관형어)$/.test(k))h.push(k);
  }
  return Array.from(new Set(h.filter(Boolean)));
}
function shuffle(xs){
  var p=xs.slice();for(var i=p.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=p[i];p[i]=p[j];p[j]=t;}return p;
}
function permutation(n,prev){
  var base=Array.from({length:n},function(_,i){return i;}),p=shuffle(base);
  if(n>1&&JSON.stringify(p)===JSON.stringify(prev||base))p.push(p.shift());
  return p;
}
function scores(arr,by){
  var local=Object.create(null),cost=0,gap=99;
  arr.forEach(function(it,i){by[it.id].forEach(function(k){
    if(local[k]!==undefined){var d=i-local[k];gap=Math.min(d,gap);cost+=d===1?12:d===2?5:d===3?2:1/d;}local[k]=i;
  });});
  return [cost,gap];
}
function plan(arr,by,previous){
  var prev=(previous||[]).join(","),best=null,bc=Infinity,bg=0;
  for(var a=0;a<90;a++){
    var pool=shuffle(arr),r=[],last=Object.create(null);
    while(pool.length){
      var now=r.length;
      var minimum=Infinity,ix=0;
      pool.forEach(function(it,i){
        var c=(now===0&&previous&&it.id===previous[0])?0.6:0;
        by[it.id].forEach(function(k){if(last[k]!==undefined){var d=now-last[k];c+=d===1?12:d===2?5:d===3?2:0;}});
        c+=Math.random()*2;
        if(c<minimum){minimum=c;ix=i;}
      });
      var choice=pool.splice(ix,1)[0];r.push(choice);by[choice.id].forEach(function(k){last[k]=now;});
    }
    if(r.map(function(x){return x.id;}).join(",")===prev&&arr.length>1)continue;
    var sg=scores(r,by);
    if(sg[0]<bc||(sg[0]===bc&&sg[1]>bg)){best=r;bc=sg[0];bg=sg[1];}
    if(best&&bc===0)break;
  }
  return best||arr.slice(1).concat(arr.slice(0,1));
}
function renumber(exp,order){
  function n(i){var p=order.indexOf(Number(i)-1);return p<0?String(i):String(p+1);}
  return String(exp||"").replace(/[①②③④⑤⑥⑦⑧⑨⑩]/g,function(m){var p=order.indexOf(C.indexOf(m));return p<0?m:C[p];})
    .replace(/([1-9](?:\s*[,·와과]\s*[1-9])*)번/g,function(_,series){return series.replace(/[1-9]/g,n)+"번";});
}
function display(it,prev){
  var p,it2=it,f;
  if(TYPES[it.type]&&Array.isArray(it.options)&&it.options.length>1){
    it2=Object.assign({},it);
    p=permutation(it.options.length,prev);
    var numbered=it.options.every(function(o,i){return o.trim()===C[i];})&&it.sent&&it.sent.length===it.options.length&&it.sent.every(function(s,i){return s.trimStart().startsWith(C[i]);});
    var sourceLabels=!numbered&&it.options.some(function(o){return /^[①②③④⑤⑥]/.test(o.trim());});
    it2.a=p.indexOf(it.a);
    if(numbered){
      it2.sent=p.map(function(i,j){return it.sent[i].replace(/^\s*[①②③④⑤⑥⑦⑧⑨⑩]/,C[j]);});
    }else{
      it2.options=p.map(function(i){return it.options[i];});
      if(sourceLabels)it2._quizSourceLabels=true;
    }
    if(!sourceLabels)it2.exp=renumber(it.exp,p);
  }else if(it.type==="stack"&&it.options?.length>1){
    it2=Object.assign({},it);p=permutation(it.options.length,prev);it2.options=p.map(function(i){return it.options[i];});
  }else if((f={match:"pairs",blank:"chips",order:"cards"}[it.type])&&it[f]?.length>1){
    it2=Object.assign({},it);p=permutation(it[f].length,prev);it2._quizOrder=p;
  }
  return [it2,p];
}
function prepare(arr,stage,prior){
  prior=prior||{};var by={}, counts=Object.create(null),skipped=0;
  arr.forEach(function(it){by[it.id]=keys(it,stage);});
  // Story questions share a continuous passage and must not lose or reorder scenes.
  var grouped=arr.length>0&&arr.every(function(it){return SEQ[it.type];});
  var pool=grouped?arr.slice():shuffle(arr).filter(function(it){
    var k=by[it.id];
    if(k.some(function(t){return (counts[t]||0)>=3;})){skipped++;return false;}
    k.forEach(function(t){counts[t]=(counts[t]||0)+1;});return true;
  });
  var order=grouped?pool:plan(pool,by,prior.ids), items={}, opts={};
  order.forEach(function(it){
    var d=display(it,prior.opts&&prior.opts[it.id]);items[it.id]=d[0];if(d[1])opts[it.id]=d[1];
  });
  return {rows:order.map(function(it){return items[it.id];}),items:items,history:{ids:order.map(function(it){return it.id;}),opts:opts},skipped:skipped};
}
G.KGV2_QUIZ_ORDER={prepare:prepare,keys:keys};
})(window);
