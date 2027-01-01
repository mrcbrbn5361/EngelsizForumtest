import { redirect } from 'next/navigation';
import { sanitizeRedirectPath } from '@/lib/auth-utils';

type Query=Record<string,string|string[]|undefined>;
const single=(value:Query[string])=>typeof value==='string'?value:undefined;

/** Preserve a safe return destination when old combined account links are used. */
export default async function AuthPortalPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query=await searchParams;
  const register=single(query.tab)==='register';
  const target=register?'/register':'/login';
  const requested=single(query.returnTo)||single(query.redirect)||single(query.redirectTo);
  if(!requested)redirect(target);
  const destination=sanitizeRedirectPath(requested,register?'/discussions':'/');
  redirect(target+'?'+new URLSearchParams({returnTo:destination}).toString());
}
