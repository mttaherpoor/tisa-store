import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';

export function CategoryCreate() {
  const initialError = document.querySelector<HTMLElement>('#react-page')?.dataset.categoryError;
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const create = useMutation({ mutationFn: async () => {
    await accountApi.get('/api/v1/auth/browser/v1/config');
    return accountApi.post('/api/v1/blog-categories/', { name: name.trim(), description });
  }, onSuccess: () => { window.location.assign('/api/v1/site/blog/create/'); } });
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (name.trim() && !create.isPending) create.mutate(); }
  return <section className="mx-auto max-w-5xl px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{fa ? 'ایجاد دسته‌بندی' : 'Create category'}</h1>
    <form onSubmit={submit} className="space-y-4"><label className="block">{fa ? 'نام دسته‌بندی' : 'Category name'}<input className="form-control" required maxLength={255} value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="block">{fa ? 'توضیحات' : 'Description'}<textarea className="form-control" maxLength={500} value={description} onChange={event => setDescription(event.target.value)} /></label>
      {initialError && <p role="alert">{initialError}</p>}
      {create.isError && <p role="alert">{errorMessage(create.error)}</p>}
      <button type="submit" disabled={!name.trim() || create.isPending}>{create.isPending ? (fa ? 'در حال ذخیره…' : 'Saving…') : (fa ? 'ذخیره دسته‌بندی' : 'Save category')}</button>
      <a className="mx-4" href="/api/v1/site/blog/create/">{fa ? 'بازگشت' : 'Back'}</a>
    </form></section>;
}
