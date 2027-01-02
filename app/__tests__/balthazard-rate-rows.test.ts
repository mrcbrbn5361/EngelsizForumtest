import {describe,it,expect} from 'vitest';
import {appendBalthazardRateRow,balthazardRateFieldId,defaultBalthazardRateRows,removeBalthazardRateRow,updateBalthazardRateRow} from '@/lib/balthazard-rate-rows';
describe('Balthazard presentation row identity',()=>{
 it('keeps existing example values separate from presentation identity',()=>expect(defaultBalthazardRateRows().map(x=>x.rate)).toEqual([40,20]));
 it('retains exact existing rows on add',()=>{
  const rows=defaultBalthazardRateRows(),added=appendBalthazardRateRow(rows,2,10);
  expect(added[0]).toBe(rows[0]);expect(added[1]).toBe(rows[1]);expect(added[2]).toEqual({id:2,rate:10});expect(rows.length).toBe(2);
 });
 it('removes by identity and focuses next surviving row',()=>{
  const rows=appendBalthazardRateRow(defaultBalthazardRateRows(),2,10),out=removeBalthazardRateRow(rows,0);
  expect(out.focusId).toBe(1);expect(out.rows[0]).toBe(rows[1]);expect(out.rows[1]).toBe(rows[2]);expect(balthazardRateFieldId(out.rows[0].id)).toBe(balthazardRateFieldId(rows[1].id));
 });
 it('focuses previous row when deleting last row',()=>expect(removeBalthazardRateRow(defaultBalthazardRateRows(),1)).toEqual({rows:[{id:0,rate:40}],focusId:0}));
 it('does not delete the sole row or a missing target',()=>{
  const one=[{id:2,rate:10}],rows=defaultBalthazardRateRows();expect(removeBalthazardRateRow(one,2)).toEqual({rows:one,focusId:null});expect(removeBalthazardRateRow(rows,99)).toEqual({rows,focusId:null});
 });
 it('preserves existing 12-row cap and avoids duplicate identity',()=>{
  const rows=Array.from({length:12},(_,id)=>({id,rate:10}));expect(appendBalthazardRateRow(rows,12,10)).toBe(rows);const defaults=defaultBalthazardRateRows();expect(appendBalthazardRateRow(defaults,1,10)).toBe(defaults);
 });
 it('updates only intended row value and leaves sibling identity intact',()=>{
  const rows=defaultBalthazardRateRows(),updated=updateBalthazardRateRow(rows,1,25);
  expect(updated[0]).toBe(rows[0]);expect(updated[1]).toEqual({id:1,rate:25});expect(rows[1].rate).toBe(20);
 });
});
