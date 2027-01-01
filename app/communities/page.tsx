import { createClient } from '@/lib/supabase/server';
import { supabaseServer } from '@/lib/supabase-server';
import {publicCategoryIds} from '@/lib/public-category-boundary';
import { CommunityDirectory } from '@/components/communities/community-directory';

export default async function CommunitiesPage(){
 const client=await createClient();
 const [categories,ancestry,groups]=await Promise.all([
  client.from('categories').select('id,slug,name,description').or('is_private.eq.false,is_private.is.null').order('name'),
  client.from('categories').select('id,parent_id,is_private'),
  process.env.SUPABASE_SERVICE_ROLE_KEY ? supabaseServer.from('communities').select('id,slug,name,description,category_id,members_count,topics_count').or('is_private.eq.false,is_private.is.null').order('name') : Promise.resolve({data:[],error:null}),
 ]);
 const eligible=publicCategoryIds((ancestry.data||[]).map(row=>({...row,is_private:row.is_private===null?false:row.is_private})));
 const categoryFailure=Boolean(categories.error||ancestry.error||!categories.data||!ancestry.data);
 return <CommunityDirectory categories={categoryFailure?[]:(categories.data||[]).filter(c=>eligible.has(c.id))} groups={groups.data||[]} preview={process.env.VERCEL_ENV==='preview'} categoriesFailed={categoryFailure} groupsFailed={Boolean(groups.error)} groupsUnavailable={!process.env.SUPABASE_SERVICE_ROLE_KEY}/>;
}
