import { getPageMetadata, PageTitleLayout } from '@/components/layout/page-title';

export default PageTitleLayout;

export const generateMetadata = () => getPageMetadata('/discussions/new');
