type OverflowAxis='overflow-x'|'overflow-y';
type SavedOverflow={property:OverflowAxis;value:string;priority:string};
type Lock={owners:number;saved:SavedOverflow[]};

const bodyLocks=new WeakMap<HTMLElement,Lock>();

/** Each native modal owns one lease; only the last release restores the body. */
export function acquireModalScrollLock(body:HTMLElement):()=>void {
 let lock=bodyLocks.get(body);
 if(!lock){
  const axes:OverflowAxis[]=['overflow-x','overflow-y'];
  lock={owners:0,saved:axes.map(property=>({
   property,value:body.style.getPropertyValue(property),priority:body.style.getPropertyPriority(property)
  }))};
  body.style.setProperty('overflow','hidden');
  bodyLocks.set(body,lock);
 }
 lock.owners++;
 const owner=lock;
 let released=false;
 return()=>{
  if(released)return;
  released=true;
  if(bodyLocks.get(body)!==owner)return;
  if(--owner.owners!==0)return;
  bodyLocks.delete(body);
  body.style.removeProperty('overflow');
  for(const {property,value,priority} of owner.saved){
   if(value)body.style.setProperty(property,value,priority);
  }
 };
}
