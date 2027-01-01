import { createClient } from '@/lib/supabase/server';
import { supabaseServer } from '@/lib/supabase-server';
import { CommunityDirectory } from '@/components/communities/community-directory';

export default async function CommunitiesPage(){
 const client=await createClient();
 const [categories,groups]=await Promise.all([
  client.from('categories').select('id,slug,name,description').or('is_private.eq.false,is_private.is.null').order('name'),
  process.env.SUPABASE_SERVICE_ROLE_KEY ? supabaseServer.from('communities').select('id,slug,name,description,category_id,members_count,topics_count').or('is_private.eq.false,is_private.is.null').order('name') : Promise.resolve({data:[],error:null}),
 ]);
 return <CommunityDirectory categories={categories.data||[]} groups={groups.data||[]} preview={process.env.VERCEL_ENV==='preview'} categoriesFailed={Boolean(categories.error)} groupsFailed={Boolean(groups.error)} groupsUnavailable={!process.env.SUPABASE_SERVICE_ROLE_KEY}/>;
}
