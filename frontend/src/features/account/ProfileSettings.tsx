import { translate } from '../../shared/i18n';
import type { FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';
import { AccountChangeStatus, AccountPanel, useAccountProfile } from './AccountPanel';

export function ProfileSettings() {
  const client = useQueryClient();
  const profile = useAccountProfile();
  const mutation = useMutation({
    mutationFn: (data: FormData) => accountApi.request({ method: 'patch', url: '/api/v1/me/', data }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['account'] }); },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const image = data.get('profile_image');
    if (image instanceof File && !image.size) data.delete('profile_image');
    mutation.mutate(data);
  }

  return <AccountPanel profile={profile}>
    <h2 className="account-heading">{translate('Account information')}</h2>
    <AccountChangeStatus saved={mutation.isSuccess} failed={mutation.isError} error={mutation.error} />
    <form onSubmit={submit} className="account-form" key={profile.data?.id}>
      <p className="account-box break-all" dir="ltr">{profile.data?.username} · {profile.data?.email}</p>
      <label className="block">{translate('Name')}<input className="site-field" name="first_name" maxLength={150} defaultValue={profile.data?.first_name} /></label>
      <label className="block">{translate('Last name')}<input className="site-field" name="last_name" maxLength={150} defaultValue={profile.data?.last_name} /></label>
      <label className="block">{translate('Profile picture')}<input className="site-field" name="profile_image" type="file" accept="image/*" /></label>
      <button className="site-button site-button-primary" disabled={mutation.isPending}>{translate('Save changes')}</button>
    </form>
  </AccountPanel>;
}
