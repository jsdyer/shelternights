import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../web/model.mjs';
test('separate rooms, beds, sectors',()=>{const g={'ROOM|Shelter|Families|Emergency':[4,5,1],'BED|Shelter|Youth|Emergency':[3,9,1]};assert.deepEqual(m.combine(g,'ROOM|Shelter','',''),[4,5,1]);assert.equal(m.combine(g,'ROOM|Shelter','Youth',''),null)})
test('year end, missing and temperature',()=>{assert.equal(m.season('2027-01-01'),2026);assert.ok(!m.matches(null,'0'));assert.ok(m.matches(-3,'0'));assert.ok(!m.matches(0,'0'));assert.equal(m.full([['a',0,4,4],['b',1,3,4]]),1)})
