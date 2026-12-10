import { translate } from '../../shared/i18n';
import { readPageData } from '../../shared/page-data';
import { DownloadFiles, type PurchasedFile } from './DownloadFiles';

export function PurchasedFilesPage() {
  const data = readPageData<{ title: string; productUrl: string; files: PurchasedFile[] }>();
  if (!data) return null;
  return <section className="mx-auto max-w-5xl space-y-4 px-4 py-12">
    <h1 className="text-3xl font-bold">{translate('Course files')}{' '}{data.title}</h1>
    <DownloadFiles files={data.files} />
    {data.productUrl && <a href={data.productUrl}>{translate('Back to the course')}</a>}
  </section>;
}
