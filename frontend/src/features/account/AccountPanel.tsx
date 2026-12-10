import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { components } from '../../schema';
import { accountApi, errorMessage } from '../../shared/api/account-api';

export function useAccountProfile() {
  return useQuery({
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
  if (profile.isPending || query.isPending) return <p role="status">در حال دریافت اطلاعات…</p>;
  if (profile.isError || query.isError) {
    return <div role="alert">
      <p>{errorMessage(profile.error ?? query.error)}</p>
      <a href="/api/v1/site/accounts/login/?next=/api/v1/site/accounts/profile/">ورود به حساب</a>
      <button onClick={() => {
        void profile.refetch();
        if (query !== profile) void query.refetch();
      }}>تلاش دوباره</button>
    </div>;
  }
  return <div className="space-y-4">{children}</div>;
}

export function AccountChangeStatus({ saved, failed, error }: {
  saved: boolean; failed: boolean; error: unknown;
}) {
  return <>
    {saved && <p role="status">تغییرات ثبت شد.</p>}
    {failed && <p role="alert">{errorMessage(error)}</p>}
  </>;
}
