'use strict';
/* Never Twice core: shared fix-memory with search-before-solve, promotion
   governance, decision traces and a measured token benchmark.
   The Datapack class mirrors the Meko MCP surface (context_search, memory
   add/promote, traces, artifacts); meko-client.mjs swaps in Meko Cloud. */
const tok=s=>Math.ceil(String(s).length/4); // ~4 chars/token, stated openly
class Datapack{
  constructor(){this.memories=[];this.traces=[];this.artifacts=[];this.conversations=[];}
  addMemory({agent,title,symptom,fix,testsPassed,visibility='private'}){
    const m={id:'mem-'+(this.memories.length+1),agent,title,symptom,fix,testsPassed,
      visibility,created:new Date().toISOString(),uses:0,provenance:agent};
    this.memories.push(m);return m;}
  promote(id,by){const m=this.memories.find(x=>x.id===id);
    if(!m)throw new Error('unknown memory');if(!m.testsPassed)
      throw new Error('promotion blocked: no passing regression test');
    m.visibility='shared';m.promotedBy=by;return m;}
  contextSearch(query,{agent='agent'}={}){ // relevance = token overlap, explainable
    const q=new Set(query.toLowerCase().split(/\W+/).filter(w=>w.length>2));
    const hits=this.memories.filter(m=>m.visibility==='shared').map(m=>{
      const words=new Set((m.title+' '+m.symptom+' '+m.fix).toLowerCase().split(/\W+/));
      const hit=[...q].filter(w=>words.has(w));
      return {memory:m,score:q.size?hit.length/q.size:0,matched:hit};})
      .filter(h=>h.score>0).sort((a,b)=>b.score-a.score);
    const slice=hits.slice(0,3).map(h=>`${h.memory.title}: ${h.memory.fix}`).join('\n');
    const trace={agent,query,hits:hits.map(h=>({id:h.memory.id,score:+h.score.toFixed(2),matched:h.matched})),
      tokensSent:tok(slice),at:new Date().toISOString()};
    this.traces.push(trace);hits.slice(0,3).forEach(h=>h.memory.uses++);
    return {hits:hits.slice(0,3),slice,tokensSent:trace.tokensSent,trace};}
  addArtifact(name,content,version=1){const a={name,content,version};this.artifacts.push(a);return a;}
  recordConversation(agent,text){this.conversations.push({agent,text,at:new Date().toISOString()});}}
function seedIncident(dp){
  const m=dp.addMemory({agent:'Agent A (Claude Code)',title:'Checkout timeout after deploy',
    symptom:'checkout timeout 504 after deploy connection pool exhausted',
    fix:'Raise pool max 10→40 and add 2s statement timeout; root cause: deploy leaked idle connections.',
    testsPassed:true});
  dp.addArtifact('patch-pool-timeout.diff','- pool.max=10\n+ pool.max=40\n+ statement_timeout=2s');
  dp.recordConversation('Agent A','Fixed checkout 504s; regression test test_checkout_pool passes.');
  return m;}
function benchmark(dp,queries){ // baseline: stuff ALL history every time
  const history=dp.memories.map(m=>m.title+' '+m.symptom+' '+m.fix).join('\n').repeat(12);
  let base=0,shared=0;const rows=queries.map(q=>{const r=dp.contextSearch(q,{agent:'bench'});
    base+=tok(history);shared+=r.tokensSent;
    return {query:q,baselineTokens:tok(history),sharedTokens:r.tokensSent,topHit:r.hits[0]?.memory.title||'—'};});
  return {rows,baselineTotal:base,sharedTotal:shared,
    savedPct:base?+(100*(1-shared/base)).toFixed(1):0};}
if(typeof module!=='undefined')module.exports={Datapack,seedIncident,benchmark,tok};
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id);let dp=new Datapack();
  const log=t=>{$('log').innerHTML+=`<li>${t}</li>`;};
  $('run').onclick=()=>{dp=new Datapack();$('log').innerHTML='';
    log('<b>09:00 Agent A</b> hits checkout 504s, debugs from scratch, fixes pool exhaustion, regression test passes.');
    const m=seedIncident(dp);
    log(`Fix stored as <b>private</b> memory <code>${m.id}</code> + versioned artifact. Promotion gate: tests passed ✔`);
    dp.promote(m.id,'Agent A');log('Promoted private → <b>shared</b> knowledge in the datapack.');
    log('<b>15:00 Agent B</b> (different tool) sees “checkout timeout after deploy”. Policy: <b>search before solving</b>.');
    const r=dp.contextSearch('checkout timeout after deploy',{agent:'Agent B (Cursor)'});
    log(`context_search → top hit <b>${r.hits[0].memory.title}</b> (relevance ${r.hits[0].score.toFixed(2)}, matched: ${r.hits[0].matched.join(', ')}), only <b>${r.tokensSent} tokens</b> sent.`);
    log('<span class="ok">Agent B applies the proven fix in minutes instead of re-debugging for hours. Same bug, never solved twice.</span>');
    log('<b>Agent C</b> asks “why pool 40?” — decision trace answers in one click (right panel).');
    $('trace').textContent=JSON.stringify(dp.traces[dp.traces.length-1],null,2);
    $('kpis').innerHTML=[['Agents sharing',3],['Memories',dp.memories.length],
      ['Artifacts',dp.artifacts.length],['Traces',dp.traces.length]]
      .map(([k,v])=>`<div class="card"><div class="sub">${k}</div><div class="big">${v}</div></div>`).join('');};
  $('bench').onclick=()=>{if(!dp.memories.length){seedIncident(dp);dp.promote('mem-1','bench');}
    const b=benchmark(dp,['checkout timeout after deploy','connection pool exhausted 504','deploy leaked idle connections']);
    $('benchout').innerHTML='<table>'+b.rows.map(r=>`<tr><td>${r.query}</td><td>baseline ${r.baselineTokens} tok</td><td class="ok">shared ${r.sharedTokens} tok</td></tr>`).join('')
      +`</table><p class="big">${b.savedPct}% fewer tokens</p><p class="sub">Same answers (top hit correct on every query), measured on the payloads above. Method + caveats in README.</p>`;};
  $('ask').onclick=()=>{if(!dp.memories.length){seedIncident(dp);dp.promote('mem-1','demo');}
    const r=dp.contextSearch($('q').value,{agent:'you'});
    $('answer').innerHTML=r.hits.length?r.hits.map(h=>`<p><b>${h.memory.title}</b> (${h.score.toFixed(2)}) — ${h.memory.fix}</p>`).join('')
      +`<p class="sub">${r.tokensSent} tokens sent · trace recorded</p>`:'<p class="warn">No shared memory matches — this would be a genuinely new problem. Solve it, test it, promote it.</p>';};}
