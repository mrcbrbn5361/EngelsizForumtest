import { UserManagementView } from '@/components/admin/user-management';
import { getStaffAccess } from '@/lib/admin-access';
import { AdministratorRequiredNotice } from '@/components/admin/admin-access-notice';
export const dynamic = 'force-dynamic';
export default async function AdminUsersPage() {
  const staff = await getStaffAccess();
  if (staff?.role !== 'admin') return <AdministratorRequiredNotice />;
  return <UserManagementView readOnly={process.env.VERCEL_ENV === 'preview'} />;
}
