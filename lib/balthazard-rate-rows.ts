/** Stable presentation identities only; this does not calculate a rating. */
export type BalthazardRateRow={id:number;rate:number};
export const balthazardRateFieldId=(id:number)=>'calc-balthazard-rate-'+id;
export const defaultBalthazardRateRows=():BalthazardRateRow[]=>[{id:0,rate:40},{id:1,rate:20}];
export function appendBalthazardRateRow(rows:BalthazardRateRow[],id:number,rate:number){
 if(rows.length>=12||rows.some(row=>row.id===id))return rows;
 return [...rows,{id,rate}];
}
export function updateBalthazardRateRow(rows:BalthazardRateRow[],id:number,rate:number){
 return rows.map(row=>row.id===id?{...row,rate}:row);
}
export function removeBalthazardRateRow(rows:BalthazardRateRow[],id:number):{rows:BalthazardRateRow[];focusId:number|null}{
 const index=rows.findIndex(row=>row.id===id);
 if(index<0||rows.length<=1)return {rows,focusId:null};
 const remaining=rows.filter(row=>row.id!==id);
 return {rows:remaining,focusId:remaining[Math.min(index,remaining.length-1)].id};
}
