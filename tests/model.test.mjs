import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../web/model.mjs';
test('separate rooms, beds, sectors',()=>{const g={'ROOM|Shelter|Families|Emergency':[4,5,1],'BED|Shelter|Youth|Emergency':[3,9,1]};assert.deepEqual(m.combine(g,'ROOM|Shelter','',''),[4,5,1]);assert.equal(m.combine(g,'ROOM|Shelter','Youth',''),null)})
test('year end, missing and temperature',()=>{assert.equal(m.season('2027-01-01'),2026);assert.ok(!m.matches(null,'0'));assert.ok(m.matches(-3,'0'));assert.ok(!m.matches(0,'0'));assert.equal(m.full([['a',0,4,4],['b',1,3,4]]),1)})

test('the two capacity measures stay separate in tables and season counts',()=>{
 const group={'BED|Warming Centre|Mixed Adult|Emergency':[66,121,2],'BED|Warming Centre|Men|Emergency':[17,22,1]};
 const date='2026-12-22', program=[date,1.3,...m.combine(group,m.warming,'','')];
 const rows=[program],summary={[date]:[83,83]};
 const compared=m.withSummary(rows,summary,m.warming,'','');
 assert.deepEqual(compared,[[date,1.3,83,143,3,83,83]]);
 assert.equal(m.occupancyRate(...program.slice(2)),'58.0%');
 assert.equal(m.occupancyRate(...summary[date]),'100.0%');
 assert.equal(m.full(compared),0);
 assert.equal(program.length,5);
 assert.deepEqual(m.combine(group,m.warming,'Men',''),[17,22,1]);
 for(const scope of [[m.warming,'Men',''],[m.warming,'','Emergency'],['ROOM|Shelter','','']]){
  assert.deepEqual(m.withSummary(rows,summary,...scope),rows);
 }
})
test('missing, zero and differing summary values do not change program counts',()=>{
 const rows=[['one',null,5,8,1],['two',1,8,8,2],['three',null,2,4,1]];
 const out=m.withSummary(rows,{one:[7,10],two:[0,0]},m.warming,'','');
 assert.deepEqual(out.map(row=>row.slice(-2)),[[7,10],[0,0],[null,null]]);
 assert.equal(m.full(out),1);
 assert.equal(m.occupancyRate(0,0),null);
})
