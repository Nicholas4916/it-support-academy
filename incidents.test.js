import test from 'node:test';import assert from 'node:assert/strict';import {scenarios} from './extra.js';import {incidents} from './incidents.js';import {run} from './scenarios.js';
test('100 unique incidents',()=>{assert.equal(scenarios.length,100);assert.equal(new Set(scenarios.map(s=>s.id)).size,100)});
for(const [id] of incidents)test(id+' rejects unrelated command',()=>{const s=scenarios.find(x=>x.id===id),state=structuredClone(s.initial);run(s,state,'unrelated invalid command');assert.equal(s.fixed(state),false);run(s,state,s.diagnostic);assert.equal(s.fixed(state),false)});
