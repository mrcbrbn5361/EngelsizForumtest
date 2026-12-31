import {describe,it,expect} from 'vitest';
import {slugFromCategoryName,descendantIds,orderedCategoryTree} from '../../lib/admin-category-tree';
const rows=[{id:'child',name:'Child',parent_id:'root',sort_order:1},{id:'root',name:'Root',parent_id:null,sort_order:0},{id:'grand',name:'Grandchild',parent_id:'child',sort_order:2},{id:'orphan',name:'Orphan',parent_id:'missing',sort_order:3}];
describe('admin category hierarchy',()=>{
 it('suggests Turkish-compatible stable slugs',()=>expect(slugFromCategoryName('Çalışma & İş Dünyası')).toBe('calisma-is-dunyasi'));
 it('includes all descendants when moving a category',()=>expect([...descendantIds(rows,'root')].sort()).toEqual(['child','grand','root']));
 it('keeps hierarchy order and marks missing parent',()=>expect(orderedCategoryTree(rows).map(x=>[x.row.id,x.depth,x.invalidParent])).toEqual([['root',0,false],['child',1,false],['grand',2,false],['orphan',0,true]]));
 it('never loops on cyclic data',()=>{const result=orderedCategoryTree([{id:'a',name:'A',parent_id:'b'},{id:'b',name:'B',parent_id:'a'}]);expect(result).toHaveLength(2);expect(result.every(x=>x.invalidParent)).toBe(true)});
});
