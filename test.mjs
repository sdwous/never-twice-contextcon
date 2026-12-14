
import assert from 'node:assert';import {createRequire} from 'node:module';
const {Datapack,seedIncident,benchmark}=createRequire(import.meta.url)('./app.js');
const dp=new Datapack();const m=seedIncident(dp);
assert.equal(dp.contextSearch('checkout timeout').hits.length,0,'private must not leak');
dp.promote(m.id,'A');
const r=dp.contextSearch('checkout timeout after deploy');
assert.equal(r.hits[0].memory.id,m.id);assert.ok(r.tokensSent<60);
const bad=dp.addMemory({agent:'B',title:'x',symptom:'y',fix:'z',testsPassed:false});
assert.throws(()=>dp.promote(bad.id,'B'),/regression/);
const b=benchmark(dp,['checkout timeout after deploy','connection pool 504']);
assert.ok(b.savedPct>80,b.savedPct);console.log('contextcon tests OK saved%',b.savedPct);
