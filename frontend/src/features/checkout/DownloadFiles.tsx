import { translate } from '../../shared/i18n';
import { useMutation } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import { ActionError } from '../../shared/ui/AsyncState';
import type { components } from '../../schema';

type S = components['schemas'];

export type PurchasedFile = S['PurchasedFile'];
export function DownloadFiles({ files }: { files: PurchasedFile[] }) {
  const download = useMutation({
    retry: false,
    mutationFn: async (id: number) => {
      await accountApi.get('/api/v1/me/');
      return (await accountApi.post<S['DownloadLink']>(`/api/v1/files/${id}/download/`)).data;
    },
    onSuccess: data => window.location.assign(data.download_url),
  });

  return <div className="space-y-4">
    {!files.length && <p>{translate('No files are available yet.')}</p>}
    {download.isError && <ActionError>{errorMessage(download.error)}</ActionError>}
    {files.map(file => <div key={file.id} className="flex flex-wrap items-center gap-3">
      <span className="min-w-0 grow break-words">{file.title} · {file.filename}</span>
      <button type="button" className="site-button account-action max-w-full break-all" disabled={download.isPending} onClick={() => download.mutate(file.id)}>
        {translate('Download')}{' '}{file.filename}
      </button>
    </div>)}
  </div>;
}
