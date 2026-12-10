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
    <AccountChangeStatus saved={mutation.isSuccess} failed={mutation.isError} error={mutation.error} />
    <form onSubmit={submit} className="space-y-4" key={profile.data?.id}>
      <p>{profile.data?.username} · {profile.data?.email}</p>
      <label className="block">{translate('Name')}<input className="form-control" name="first_name" maxLength={150} defaultValue={profile.data?.first_name} /></label>
      <label className="block">{translate('Last name')}<input className="form-control" name="last_name" maxLength={150} defaultValue={profile.data?.last_name} /></label>
      <label className="block">{translate('Profile picture')}<input className="form-control" name="profile_image" type="file" accept="image/*" /></label>
      <button disabled={mutation.isPending}>{translate('Save changes')}</button>
    </form>
  </AccountPanel>;
}
