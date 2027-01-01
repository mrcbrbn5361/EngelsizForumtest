/** Verify locale key parity, ICU syntax, placeholder and rich-text tag parity. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{parse,TYPE}=require('@formatjs/icu-messageformat-parser');
const flatten=(value,prefix='')=>Object.fromEntries(Object.entries(value).flatMap(([k,v])=>typeof v==='string'?[[prefix+k,v]]:v&&typeof v==='object'?Object.entries(flatten(v,prefix+k+'.')):[]));
function signature(value){
 const values=new Set(),tags=new Set();
 function walk(ast){for(const node of ast){if(node.type===TYPE.tag){tags.add(node.value);walk(node.children);}else if(node.type===TYPE.plural||node.type===TYPE.select){values.add(node.value);for(const child of Object.values(node.options))walk(child.value);}else if(node.type!==TYPE.literal&&node.type!==TYPE.pound)values.add(node.value);}}
 walk(parse(value));return {values:[...values].sort(),tags:[...tags].sort()};
}
const list=locale=>fs.readdirSync('messages/'+locale).filter(f=>f.endsWith('.json')).sort();
assert.deepEqual(list('tr'),list('en'));let count=0;
for(const file of list('tr')){const tr=flatten(JSON.parse(fs.readFileSync('messages/tr/'+file))),en=flatten(JSON.parse(fs.readFileSync('messages/en/'+file)));assert.deepEqual(Object.keys(tr).sort(),Object.keys(en).sort(),file+' translation keys');for(const k of Object.keys(tr)){assert.deepEqual(signature(tr[k]),signature(en[k]),file+': '+k);count++;}}
console.log(JSON.stringify({files:list('tr').length,pairedMessages:count,issues:[]}));
