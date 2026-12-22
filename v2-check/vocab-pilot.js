/* Pure vocabulary submission rules. Used identically in all four rounds. */
(function(g){
'use strict';
const norm=v=>String(v??'').normalize('NFC').replace(/\s+/g,'');
// Compare precisely one Hangul initial/medial/final jamo, including a missing or added final consonant.
// Only one composed syllable may differ; never award a correct grade for a typo.
function oneJamoTypo(key,target){
  const a=[...key],b=[...target];
  if(a.length!==b.length)return -1;
  const differences=a.map((ch,n)=>ch===b[n]?-1:n).filter(n=>n>=0);
  if(differences.length!==1)return -1;
  const n=differences[0];
  if(!/^[가-힣]$/.test(a[n])||! /^[가-힣]$/.test(b[n]))return -1;
  const x=[...a[n].normalize('NFD')],y=[...b[n].normalize('NFD')];
  // In Unicode decomposition, the third jamo is the optional final consonant.
  const delta=Math.abs(x.length-y.length);
  if(delta>1)return -1;
  let count=delta;
  for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])count++;
  return count===1?n:-1;
}
function decide(it,draft,raw,action){
  const value=String(raw??''),key=norm(value),answer=it.answer[0],matched=!!key&&it.answer.some(a=>norm(a)===key);
  if(action==='hint'||(action==='enter'&&!key))return {kind:'hint',hintUsed:true,letter:[...norm(answer)][0],given:value};
  // One correction opportunity shared by final-ending mistakes and one-jamo typos.
  if(!matched&&key&&!draft.endingRetry&&/^(동사|형용사)$/.test(it.vocabKind)){
    const candidate=it.answer.map(norm).find(a=>a.endsWith('다')&&(key===a.slice(0,-1)||(key.length===a.length&&key.slice(0,-1)===a.slice(0,-1))));
    if(candidate)return {kind:'ending',given:value,ending:key.length===candidate.length?key.slice(-1):'',hintUsed:!!draft.hintUsed};
  }
  if(!matched&&key&&!draft.endingRetry){
    // Answers are ordered: canonical first, then validated synonyms. If more than
    // one target differs by one jamo at different positions, prefer the first
    // eligible answer rather than incorrectly treating the collision as wrong.
    const index=it.answer.map(a=>oneJamoTypo(key,norm(a))).find(n=>n>=0);
    if(index!==undefined)return {kind:'typo',given:value,typoIndex:index,hintUsed:!!draft.hintUsed};
  }
  return {kind:'grade',correct:matched&&!draft.hintUsed,matched,similar:matched&&key!==norm(answer),hintUsed:!!draft.hintUsed,given:value,answer};
}
function sample(items,prior=[]){
  const copy=items.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
  const result=copy.slice(0,10),key=r=>r.map(x=>x.id).sort().join('|');
  if(copy.length>10&&key(result)===prior.slice().sort().join('|'))result[9]=copy[10];
  return result;
}
g.VocabPilot={norm,decide,sample,oneJamoTypo};
})(typeof window==='undefined'?globalThis:window);
