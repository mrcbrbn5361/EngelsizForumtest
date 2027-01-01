import {publicCategoryIds} from './public-category-boundary';

/** The ordinary category editor does not grant permission to publish inherited-private content. */
export type CategoryVisibilitySnapshot={parent_id:string|null;is_private:boolean|null};
export const categoryId=(value:unknown):value is string=>typeof value==='string'&&/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(value);
export function categoryVisibilitySnapshot(row:unknown):CategoryVisibilitySnapshot|null{
 if(!row||typeof row!=='object'||Array.isArray(row))return null;
 const value=row as Record<string,unknown>;
 if(!Object.prototype.hasOwnProperty.call(value,'parent_id')||!Object.prototype.hasOwnProperty.call(value,'is_private'))return null;
 if(value.parent_id!==null&&!categoryId(value.parent_id))return null;
 if(value.is_private!==null&&typeof value.is_private!=='boolean')return null;
 return {parent_id:value.parent_id,is_private:value.is_private};
}
export function sameCategoryVisibility(a:CategoryVisibilitySnapshot,b:CategoryVisibilitySnapshot){
 return a.parent_id===b.parent_id&&a.is_private===b.is_private;
}

/** Match the public discussion category scope's explicit legacy NULL normalization. */
export function publicAdminCategoryIds(rows:readonly {id?:unknown;parent_id?:unknown;is_private?:unknown}[]){
 return publicCategoryIds(rows.map(row=>({...row,id:categoryId(row.id)?row.id:undefined,parent_id:row.parent_id===null||categoryId(row.parent_id)?row.parent_id:undefined,is_private:row.is_private===null?false:row.is_private})));
}
