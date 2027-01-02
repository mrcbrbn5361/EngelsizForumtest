// Limited Node-only invariants for actual pure ownership helper.
// A synthetic CSSOM-like map models overflow shorthand/longhands;
// this is not native browser CSSOM, React, focus or dialog integration.
import assert from 'node:assert/strict';
import test from 'node:test';
import { acquireModalScrollLock } from '../lib/modal-scroll-lock.ts';

const AXES=['overflow-x','overflow-y'];
function bodyFixture(initial=[]){
 const declarations=new Map(initial.map(([k,v,p=''])=>[k,{v,p}]));
 const style={
  getPropertyValue(k){return declarations.get(k)?.v||''},
  getPropertyPriority(k){return declarations.get(k)?.p||''},
  setProperty(k,v,p=''){
   if(k==='overflow'){
    const [x,y=x]=v.split(' ');
    declarations.set(AXES[0],{v:x,p});declarations.set(AXES[1],{v:y,p});
   }else declarations.set(k,{v,p});
  },
  removeProperty(k){
   for(const key of k==='overflow'?AXES:[k])declarations.delete(key);
  }
 };
 return {style};
}
const snapshot=b=>AXES.map(k=>[b.style.getPropertyValue(k),b.style.getPropertyPriority(k)]);
const expectHidden=b=>assert.deepEqual(snapshot(b),[['hidden',''],['hidden','']]);

test('former independent snapshots get stuck on outer-before-inner cleanup (modeled baseline)',()=>{
 const b=bodyFixture([['overflow-x','auto'],['overflow-y','auto']]);
 const oldAcquire=()=>{
  const saved=snapshot(b);b.style.setProperty('overflow','hidden');
  return()=>{b.style.removeProperty('overflow');saved.forEach(([v,p],i)=>{if(v)b.style.setProperty(AXES[i],v,p)})};
 };
 const outer=oldAcquire(),inner=oldAcquire();outer();inner();expectHidden(b);
});
test('single lease restores initial empty declarations',()=>{
 const b=bodyFixture(),before=snapshot(b),release=acquireModalScrollLock(b);
 expectHidden(b);release();assert.deepEqual(snapshot(b),before);
});
test('LIFO nested release keeps underlying modal locked',()=>{
 const b=bodyFixture([['overflow-x','auto'],['overflow-y','scroll']]),before=snapshot(b);
 const outer=acquireModalScrollLock(b),inner=acquireModalScrollLock(b);
 inner();expectHidden(b);outer();assert.deepEqual(snapshot(b),before);
});
test('outer-first teardown keeps remaining owner locked and restores original',()=>{
 const b=bodyFixture([['overflow-x','auto'],['overflow-y','scroll']]),before=snapshot(b);
 const outer=acquireModalScrollLock(b),inner=acquireModalScrollLock(b);
 outer();expectHidden(b);inner();assert.deepEqual(snapshot(b),before);
});
test('three owners can release in arbitrary order; release is idempotent',()=>{
 const b=bodyFixture(),before=snapshot(b);
 const first=acquireModalScrollLock(b),second=acquireModalScrollLock(b),third=acquireModalScrollLock(b);
 second();second();expectHidden(b);first();expectHidden(b);third();third();assert.deepEqual(snapshot(b),before);
});
test('mixed axis priorities survive an ownership cycle',()=>{
 const b=bodyFixture([['overflow-x','scroll','important'],['overflow-y','auto']]),before=snapshot(b);
 const a=acquireModalScrollLock(b),c=acquireModalScrollLock(b);
 a();expectHidden(b);c();assert.deepEqual(snapshot(b),before);
});
test('prior hidden important style is preserved, no invented unlocked state',()=>{
 const b=bodyFixture([['overflow-x','hidden','important'],['overflow-y','hidden','important']]),before=snapshot(b);
 const release=acquireModalScrollLock(b);release();assert.deepEqual(snapshot(b),before);
});
test('partial inline axis declaration and unrelated style are preserved',()=>{
 const b=bodyFixture([['overflow-y','scroll'],['color','red']]),before=snapshot(b);
 const release=acquireModalScrollLock(b);b.style.setProperty('color','blue');release();
 assert.deepEqual(snapshot(b),before);assert.equal(b.style.getPropertyValue('color'),'blue');
});
test('ownership is independent for distinct body objects',()=>{
 const a=bodyFixture([['overflow-x','auto']]),b=bodyFixture([['overflow-y','scroll']]),beforeA=snapshot(a),beforeB=snapshot(b);
 const aa=acquireModalScrollLock(a),bb=acquireModalScrollLock(b);
 aa();assert.deepEqual(snapshot(a),beforeA);expectHidden(b);bb();assert.deepEqual(snapshot(b),beforeB);
});
test('old release cannot change a new ownership cycle',()=>{
 const b=bodyFixture(),old=acquireModalScrollLock(b);
 old();b.style.setProperty('overflow','auto');const before=snapshot(b),current=acquireModalScrollLock(b);
 old();expectHidden(b);current();assert.deepEqual(snapshot(b),before);
});
