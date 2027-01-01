import { ContentModerationView } from '@/components/admin/content-moderation';
import { ReportQueue } from '@/components/admin/report-queue';
import { getStaffAccess } from '@/lib/admin-access';
export const dynamic = 'force-dynamic';
export default async function AdminContentPage() {
  const staff = await getStaffAccess();
  if (!staff) return null;
  const readOnly = process.env.VERCEL_ENV === 'preview';
  return <div className="space-y-6"><ReportQueue expectedStaffId={staff.id} readOnly={readOnly}/><ContentModerationView expectedStaffId={staff.id} readOnly={readOnly}/></div>;
}
