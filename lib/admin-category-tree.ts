export interface CategoryNode {id:string;name:string;parent_id?:string|null;sort_order?:number|null}
export function slugFromCategoryName(name:string){return name.toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120).replace(/-+$/,'')}
export function descendantIds(rows:CategoryNode[],root:string):Set<string>{const result=new Set<string>([root]);const stack=[root];while(stack.length){const id=stack.pop()!;for(const row of rows){if(row.parent_id===id&&!result.has(row.id)){result.add(row.id);stack.push(row.id)}}}return result}
export function orderedCategoryTree<T extends CategoryNode>(rows:T[]):{row:T;depth:number;invalidParent:boolean}[]{
 const ids=new Set(rows.map(r=>r.id)),children=new Map<string|null,T[]>(),result:{row:T;depth:number;invalidParent:boolean}[]=[],visited=new Set<string>();
 const list=[...rows].sort((a,b)=>(a.sort_order??0)-(b.sort_order??0)||a.name.localeCompare(b.name,'tr'));
 for(const row of list){const parent=row.parent_id&&ids.has(row.parent_id)?row.parent_id:null;const group=children.get(parent)||[];group.push(row);children.set(parent,group)}
 const walk=(item:T,depth:number,invalidParent:boolean)=>{if(visited.has(item.id))return;visited.add(item.id);result.push({row:item,depth,invalidParent});for(const child of children.get(item.id)||[])walk(child,depth+1,invalidParent)};
 for(const row of children.get(null)||[])walk(row,0,Boolean(row.parent_id&&!ids.has(row.parent_id)));
 for(const row of list)if(!visited.has(row.id))walk(row,0,true);
 return result;
}
