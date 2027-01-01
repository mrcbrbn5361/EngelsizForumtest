import {discussionPlainText} from './discussion-preview';

export type QuoteNode =
 | {kind:'text';value:string}
 | {kind:'quote';author:string;children:QuoteNode[]}
 | {kind:'begin';author:string}
 | {kind:'end'};
export const MAX_QUOTE_DEPTH=4;
const tags=/\[QUOTE="([^"\r\n]*)"\]|\[\/QUOTE\]/gi;

/**
 * Balanced quote tags are parsed without recursion over the input. Unknown or
 * unmatched tags stay text. Deeper nesting is represented as explicit byline
 * and end markers, not additional indented boxes.
 */
export function parseForumQuoteTree(value:string):QuoteNode[]{
 const tokens=[...value.matchAll(tags)],waiting:number[]=[],paired=new Set<number>();
 for(let i=0;i<tokens.length;i++){
  if(tokens[i][1]!==undefined)waiting.push(i);
  else if(waiting.length){paired.add(waiting.pop()!);paired.add(i)}
 }
 const root:QuoteNode[]=[],stack:{nodes:QuoteNode[];flattened:boolean}[]=[{nodes:root,flattened:false}];let from=0;
 const text=(nodes:QuoteNode[],s:string)=>{if(s)nodes.push({kind:'text',value:s})};
 for(let i=0;i<tokens.length;i++){
  if(!paired.has(i))continue;
  const token=tokens[i],offset=token.index!,frame=stack[stack.length-1];
  text(frame.nodes,value.slice(from,offset));
  if(token[1]!==undefined){
   const author=token[1].trim().slice(0,160);
   if(stack.length<=MAX_QUOTE_DEPTH){
    const children:QuoteNode[]=[];frame.nodes.push({kind:'quote',author,children});stack.push({nodes:children,flattened:false});
   }else {frame.nodes.push({kind:'begin',author});stack.push({nodes:frame.nodes,flattened:true})}
  }else{
   if(frame.flattened)frame.nodes.push({kind:'end'});
   stack.pop();
  }
  from=offset+token[0].length;
 }
 text(root,value.slice(from));
 return root;
}

/** Replace voice payloads before creating a draft or spoken representation. */
function withoutVoiceBytes(value:string,voiceLabel:string){
 const replacement=' '+voiceLabel+' ';
 return value.replace(/\[AUDIO\][\s\S]*?\[\/AUDIO\]/gi,replacement)
  .replace(/<audio\b[^>]*>(?:[\s\S]*?<\/audio>)?/gi,replacement)
  .replace(/data:audio\/[^\s\]"']+/gi,replacement);
}
const safeAuthor=(author:string)=>author.replace(/["\[\]\r\n]/g,'').trim().slice(0,160);
const escapeStray=(value:string)=>value.replace(/\[\/?QUOTE[^\]\r\n]*\]/gi,part=>'［'+part.slice(1,-1)+'］');
/**
 * Serialize a bounded draft with complete pairs, conserving nested authors.
 * Reserve space for each closing tag so truncation cannot invent or break a
 * quote boundary. The caller adds the new outer quote.
 */
export function makeNestedQuoteDraft(author:string,value:string,labels:{voice:string;by:(a:string)=>string;end:string},maxBody=5000){
 const root=parseForumQuoteTree(withoutVoiceBytes(value,labels.voice));let body='';
 const plain=(s:string)=>escapeStray(s);
 const emit=(s:string,remaining:number)=>{let part=s.slice(0,Math.max(0,remaining));if(/[\uD800-\uDBFF]$/.test(part))part=part.slice(0,-1);body+=part;return part.length};
 function encode(nodes:QuoteNode[],budget:number,depth:number):number{
  let used=0;
  for(const n of nodes){
   const left=budget-used;if(left<=0)break;
   if(n.kind==='text'){used+=emit(plain(n.value),left);continue}
   if(n.kind==='begin'){used+=emit(plain('\n'+labels.by(n.author)+'\n'),left);continue}
   if(n.kind==='end'){used+=emit(plain('\n'+labels.end+'\n'),left);continue}
   const start='[QUOTE="'+safeAuthor(n.author)+'"]',end='[/QUOTE]';
   // Leave room for the new outer quote, and flatten deeper bylines safely.
   if(depth>=MAX_QUOTE_DEPTH-1||start.length+end.length>=left){
    used+=emit(plain('\n'+labels.by(n.author)+'\n'),left);
    if(budget-used>0)used+=encode(n.children,budget-used,depth+1);
    if(budget-used>0)used+=emit(plain('\n'+labels.end+'\n'),budget-used);
   }else{
    body+=start;used+=start.length;
    used+=encode(n.children,budget-used-end.length,depth+1);
    body+=end;used+=end.length;
   }
  }return used;
 }
 encode(root,Math.max(0,maxBody),0);
 return '[QUOTE="'+safeAuthor(author)+'"]'+body+'[/QUOTE]\n';
}

export function readForumQuoteSpeech(value:string,labels:{voice:string;by:(a:string)=>string;end:string}){
 const words:string[]=[];
 const add=(value:string)=>{const clean=value.trim();if(clean)words.push(clean)};
 function visit(nodes:QuoteNode[]){
  for(const n of nodes){
   if(n.kind==='text')add(discussionPlainText(n.value));
   else if(n.kind==='begin')add(labels.by(n.author));
   else if(n.kind==='end')add(labels.end);
   else {add(labels.by(n.author));visit(n.children);add(labels.end);}
  }
 }
 visit(parseForumQuoteTree(withoutVoiceBytes(value,labels.voice)));
 return words.join(' ').replace(/\s+/g,' ').trim();
}
