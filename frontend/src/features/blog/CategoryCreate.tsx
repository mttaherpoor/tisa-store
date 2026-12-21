import { isValidationError, notifyFormFailure } from '../../shared/api/action-feedback';
import { translate } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';

export function CategoryCreate() {
  const initialError = document.querySelector<HTMLElement>('#react-page')?.dataset.categoryError;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const create = useMutation({ onError: notifyFormFailure, mutationFn: async () => {
    await accountApi.get('/api/v1/me/');
    return accountApi.post('/api/v1/blog-categories/', { name: name.trim(), description });
  }, onSuccess: () => { window.location.assign('/blog/create/'); } });
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (name.trim() && !create.isPending) create.mutate(); }
  return <section className="mx-auto max-w-5xl px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{translate('Create category')}</h1>
    <form onSubmit={submit} className="space-y-4"><label className="block">{translate('Category name')}<input className="site-field" required maxLength={255} value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="block">{translate('Description')}<textarea className="site-field" maxLength={500} value={description} onChange={event => setDescription(event.target.value)} /></label>
      {initialError && <p role="alert">{initialError}</p>}
      {create.isError && isValidationError(create.error) && <p role="alert">{errorMessage(create.error)}</p>}
      <button type="submit" disabled={!name.trim() || create.isPending}>{create.isPending ? (translate('Saving…')) : (translate('Save category'))}</button>
      <a className="mx-4" href="/blog/create/">{translate('Back')}</a>
    </form></section>;
}
