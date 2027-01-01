import {NextRequest,NextResponse} from 'next/server';
import {localSummary,readSummaryBody} from '@/lib/local-summary';
import {checkLimits,createRateLimiter,getClientKey,tooManyRequests} from '@/lib/rate-limit';
const headers={'Cache-Control':'private, no-store'};
const minute=createRateLimiter({limit:10,windowMs:60_000}),hour=createRateLimiter({limit:60,windowMs:60*60_000});
/** Legacy compatibility API: deterministic local extraction only. External
 * processing is available exclusively via the explicitly authorized topic flow. */
export async function POST(req:NextRequest){
 const refused=checkLimits(getClientKey(req),[minute,hour]);
 if(refused){const res=tooManyRequests(refused.retryAfterSeconds);res.headers.set('Cache-Control','private, no-store');return res;}
 const body=await readSummaryBody(req);
 if(!body||typeof body.text!=='string'||!body.text.trim())return NextResponse.json({error:'text alanı zorunludur'},{status:400,headers});
 const result=localSummary(body.text,'',body.locale==='en'||body.language==='en');
 return NextResponse.json({project_id:'engelsizforum',summary:result.text,model:'local-extractor',source:result.source,estimated_input_chars:body.text.length},{headers});
}
