import test from 'node:test';import assert from 'node:assert/strict';import {technical} from './technical.js';
test('technical bank has 50 unique complete questions',()=>{assert.equal(technical.length,50);assert.equal(new Set(technical.map(x=>x[1])).size,50);for(const row of technical)assert.ok(row.every(x=>x.length>0))});
