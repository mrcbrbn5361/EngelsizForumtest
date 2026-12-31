import { UserManagementView } from '@/components/admin/user-management';
import { getStaffAccess } from '@/lib/admin-access';
import { getLocale } from 'next-intl/server';
export const dynamic = 'force-dynamic';
export default async function AdminUsersPage() {
  const staff = await getStaffAccess();
  if (staff?.role !== 'admin') return <p role="alert" className="ef-state">{(await getLocale()) === 'en' ? 'Administrator access required.' : 'Yönetici yetkisi gerekli.'}</p>;
  return <UserManagementView readOnly={process.env.VERCEL_ENV === 'preview'} />;
}
