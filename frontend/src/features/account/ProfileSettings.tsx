import { notify } from '../../shared/notifications';
import { isValidationError, notifyFormFailure } from '../../shared/api/action-feedback';
import { translate } from '../../shared/i18n';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { errorMessage, accountApi } from '../../shared/api/account-api';
import { AccountPanel, useAccountProfile } from './AccountPanel';

export function ProfileSettings() {
  const client = useQueryClient();
  const profile = useAccountProfile();
  const picker = useRef<HTMLInputElement>(null);
  // Undefined keeps the saved photo, null stages deletion.
  const [preview, setPreview] = useState<string | null>();
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const image = preview === undefined ? profile.data?.profile_image : preview;
  const mutation = useMutation({
    onError: notifyFormFailure,
    mutationFn: (data: FormData) => accountApi.request({ method: 'patch', url: '/api/v1/me/', data }),
    onSuccess: ({ data }) => {
      client.setQueryData(['account', 'profile'], data);
      if (picker.current) picker.current.value = '';
      setPreview(undefined);
      notify.success(translate('Changes saved.'));
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (preview === null) data.set('profile_image', '');
    else if (!preview) data.delete('profile_image');
    mutation.mutate(data);
  }

  return <AccountPanel profile={profile}>
    <h2 className="account-heading">{translate('Account information')}</h2>
    {mutation.isError && isValidationError(mutation.error) && <p className="notice notice-error" role="alert">{errorMessage(mutation.error)}</p>}
    <form onSubmit={submit} className="account-form" key={profile.data?.id}>
      <p className="account-box break-all" dir="ltr">{profile.data?.mobile}</p>
      <label className="block">{translate('Name')}<input className="site-field" name="first_name" maxLength={150} defaultValue={profile.data?.first_name} /></label>
      <label className="block">{translate('Last name')}<input className="site-field" name="last_name" maxLength={150} defaultValue={profile.data?.last_name} /></label>
      <fieldset disabled={mutation.isPending} className="min-w-0">
        <legend>{translate('Profile picture')}</legend>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {image && <img className="size-16 rounded-full object-cover" src={image} alt={(!preview && profile.data?.profile_image_alt) || translate('Profile picture')} />}
          <input hidden ref={picker} name="profile_image" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
            const file = event.target.files?.[0];
            mutation.reset();
            setPreview(file ? URL.createObjectURL(file) : undefined);
          }} />
          <button type="button" className="site-button account-action" onClick={() => picker.current?.click()}>
            {translate(image ? 'Change photo' : 'Choose photo')}
          </button>
          {(image || preview === null) && <button type="button" className="site-button" onClick={() => {
            mutation.reset();
            if (picker.current) picker.current.value = '';
            setPreview(preview === undefined ? null : undefined);
          }}>{translate(preview === undefined ? 'Remove photo' : 'Cancel')}</button>}
        </div>
        <p className="account-muted" role="status">{translate(preview === null ? 'Save changes to remove the photo.' : 'JPEG, PNG or WebP up to 10 MB and 20 megapixels')}</p>
      </fieldset>
      <button className="site-button site-button-primary" disabled={mutation.isPending}>{translate('Save changes')}</button>
    </form>
  </AccountPanel>;
}
