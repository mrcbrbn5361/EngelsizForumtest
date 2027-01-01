import { CategoryManagementView } from '@/components/admin/category-management';
import { getStaffAccess } from '@/lib/admin-access';
import { AdministratorRequiredNotice } from '@/components/admin/admin-access-notice';
export const dynamic = 'force-dynamic';
export default async function AdminCategoriesPage() {
  const staff = await getStaffAccess();
  if (staff?.role !== 'admin') return <AdministratorRequiredNotice />;
  return <CategoryManagementView expectedStaffId={staff.id} readOnly={process.env.VERCEL_ENV === 'preview'} />;
}
