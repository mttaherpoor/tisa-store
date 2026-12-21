import { translate } from '../../shared/i18n';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { components } from '../../schema';
import { accountApi, errorMessage } from '../../shared/api/account-api';

export function useAccountProfile(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['account', 'profile'],
    queryFn: async () => (await accountApi.get<components['schemas']['Profile']>('/api/v1/me/')).data,
    retry: false,
  });
}

type PanelQuery = {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
};

export function AccountPanel({
  profile, query = profile, children,
}: { profile: PanelQuery; query?: PanelQuery; children: ReactNode }) {
  if (profile.isPending || query.isPending) return <p role="status">{translate('Loading…')}</p>;
  if (profile.isError || query.isError) {
    return <div role="alert">
      <p>{errorMessage(profile.error ?? query.error)}</p>
      <a href="/accounts/login/?next=/accounts/profile/">{translate('Sign in', undefined, 'heading')}</a>
      <button className="site-button account-action" onClick={() => {
        void profile.refetch();
        if (query !== profile) void query.refetch();
      }}>{translate('Try again')}</button>
    </div>;
  }
  return <div className="space-y-4">{children}</div>;
}

export function AccountChangeStatus({ saved, failed, error }: {
  saved: boolean; failed: boolean; error: unknown;
}) {
  return <>
    {saved && <p className="notice notice-success" role="status">{translate('Changes saved.')}</p>}
    {failed && <p className="notice notice-error" role="alert">{errorMessage(error)}</p>}
  </>;
}
