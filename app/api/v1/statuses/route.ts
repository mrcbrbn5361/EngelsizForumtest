import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';
import { verifyMastodonRequest } from '@/lib/mastodon-auth';
import { mapTopicToStatus, mapCommentToStatus } from '@/lib/mastodon-mappers';
import { generateUniqueSlug } from '@/lib/utils';
import { containsRecordedAudioAttachment } from '@/lib/recorded-audio-disabled';
import { publicCategoryIds } from '@/lib/public-category-boundary';

const topicAuthorizationFields = 'id,author_id,category_id,community_id,is_locked';
const topicResponseFields = 'id,author_id,category_id,community_id,title,content,created_at,updated_at,comments_count,likes_count';
const commentResponseFields = 'id,topic_id,parent_id,author_id,content,created_at,likes_count';
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const unavailable = () => NextResponse.json({ error: 'Resource verification unavailable' }, { status: 503 });
const notFound = () => NextResponse.json({ error: 'in_reply_to_id not found' }, { status: 404 });

/** Use the same explicit public ancestry contract as the Mastodon public read paths. */
async function publicCategories() {
  const { data, error } = await supabaseServer.from('categories').select('id,parent_id,is_private,sort_order')
    .order('sort_order', {ascending:true}).order('id', {ascending:true});
  if (error || !data) return null;
  const eligible=publicCategoryIds(data);
  return data.filter(row=>eligible.has(row.id));
}

/**
 * Mastodon writes are a public-forum integration, not an administrator or community
 * management interface. The service role is used only after explicit resource authorization.
 */
export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === 'preview') return NextResponse.json({error:'preview_read_only'},{status:403});
  const host = req.headers.get('host') || 'engelsizforum.com';
  const protocol = req.headers.get('x-forwarded-proto') || 'https';
  const baseUrl = `${protocol}://${host}`;

  try {
    const profile = await verifyMastodonRequest(req, 'write');
    if (!profile || !profile.id || (profile.account_status != null && profile.account_status !== 'active')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let statusText: unknown;
    let inReplyToId: unknown;
    let requestedVisibility: unknown;
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await req.json();
      statusText = body?.status;
      inReplyToId = body?.in_reply_to_id;
      requestedVisibility = body?.visibility;
    } else {
      const formData = await req.formData();
      statusText = formData.get('status');
      inReplyToId = formData.get('in_reply_to_id');
      requestedVisibility = formData.get('visibility');
    }
    if (typeof statusText !== 'string' || !statusText.trim()) {
      return NextResponse.json({ error: 'Validation failed: Status content is empty.' }, { status: 422 });
    }
    if (requestedVisibility != null && requestedVisibility !== '' && requestedVisibility !== 'public') {
      return NextResponse.json({error:'Only public statuses are supported.'},{status:422});
    }
    if (containsRecordedAudioAttachment(statusText)) return NextResponse.json({error:'Recorded audio attachments are disabled.'},{status:422});

    if (inReplyToId != null && inReplyToId !== '') {
      if (typeof inReplyToId !== 'string' || !uuidPattern.test(inReplyToId)) {
        return NextResponse.json({error:'Validation failed: Invalid reply ID.'},{status:422});
      }
      const direct = await supabaseServer.from('topics').select(topicAuthorizationFields).eq('id', inReplyToId).maybeSingle();
      if (direct.error) return unavailable();
      let topic = direct.data;
      let parentId: string | null = null;
      if (!topic) {
        const parent = await supabaseServer.from('comments').select('id,topic_id,visibility').eq('id', inReplyToId).maybeSingle();
        if (parent.error) return unavailable();
        if (!parent.data || parent.data.id !== inReplyToId || typeof parent.data.topic_id !== 'string' ||
            (parent.data.visibility != null && parent.data.visibility !== 'public')) return notFound();
        const parentTopic = await supabaseServer.from('topics').select(topicAuthorizationFields).eq('id',parent.data.topic_id).maybeSingle();
        if (parentTopic.error) return unavailable();
        if (!parentTopic.data || parentTopic.data.id !== parent.data.topic_id) return notFound();
        topic = parentTopic.data;
        parentId = inReplyToId;
      } else if (topic.id !== inReplyToId) return notFound();
      if (topic.community_id !== null || typeof topic.category_id !== 'string') return notFound();

      const categories = await publicCategories();
      if (!categories) return unavailable();
      if (!categories.some(category=>category.id===topic.category_id)) return notFound();
      const staff = profile.role === 'admin' || profile.role === 'moderator';
      if (topic.is_locked !== null && typeof topic.is_locked !== 'boolean') return unavailable();
      if (topic.is_locked === true && !staff) return NextResponse.json({error:'Replies are closed for this topic.'},{status:403});

      const { data: newComment, error: commentErr } = await supabaseServer.from('comments')
        .insert({topic_id:topic.id,author_id:profile.id,content:statusText,...(parentId?{parent_id:parentId}:{})})
        .select(commentResponseFields).single();
      if (commentErr || !newComment) return NextResponse.json({error:'Failed to create comment'},{status:500});
      await supabaseServer.rpc('increment_comments_count',{topic_id:topic.id});
      return new NextResponse(JSON.stringify(mapCommentToStatus(newComment,profile,topic,baseUrl)),{
        status:200,headers:{'Content-Type':'application/json; charset=utf-8'}
      });
    }

    // Deterministically select an existing eligible category. Posting permission
    // does not authorize creating categories or writing into hidden categories.
    const categories = await publicCategories();
    if (!categories) return unavailable();
    const categoryId = categories[0]?.id;
    if (!categoryId) return NextResponse.json({error:'No public category is available.'},{status:409});

    const firstLine = statusText.split('\n')[0].trim();
    const title = firstLine.length > 50 ? firstLine.substring(0, 47)+'...' : firstLine || 'Mobil Paylaşım';
    let newTopic = null;
    for (let attempt=0;attempt<3;attempt++) {
      const {data,error} = await supabaseServer.from('topics').insert({
        author_id:profile.id,category_id:categoryId,community_id:null,title,content:statusText,slug:generateUniqueSlug(title,6+attempt*2)
      }).select(topicResponseFields).single();
      if (!error && data) {newTopic=data;break;}
      const isSlugCollision=error?.message?.includes('topics_slug_key') || error?.message?.includes('duplicate key') || error?.code==='23505';
      if (!isSlugCollision) break;
    }
    if (!newTopic) return NextResponse.json({error:'Failed to create topic'},{status:500});

    try {await supabaseServer.rpc('increment_user_xp',{user_id:profile.id,xp_amount:15});} catch {}
    return new NextResponse(JSON.stringify(mapTopicToStatus(newTopic,profile,baseUrl)),{
      status:200,headers:{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*'}
    });
  } catch {
    return NextResponse.json({error:'Internal server error'},{status:500});
  }
}
