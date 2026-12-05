import { useState, type FormEvent } from 'react';
import { productUrl } from '../../shared/catalog';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';
type S = components['schemas'];
export function Account({ section }: { section: 'profile' | 'tickets' | 'wishlist' }) {
  const client = useQueryClient();
  const endpoint = section === 'profile' ? '/api/v1/me/' : `/api/v1/${section}/`;
  const profile = useQuery({ queryKey: ['account', 'profile'], queryFn: async () => (await accountApi.get<S['Profile']>('/api/v1/me/')).data, retry: false });
  const tickets = useQuery({ queryKey: ['account', 'tickets'], queryFn: () => allPages<S['Ticket']>('/api/v1/tickets/'), enabled: section === 'tickets', retry: false });
  const wishlist = useQuery({ queryKey: ['account', 'wishlist'], queryFn: () => allPages<S['Wishlist']>('/api/v1/wishlist/'), enabled: section === 'wishlist', retry: false });
  const [saved, setSaved] = useState(false);
  const mutation = useMutation({
    mutationFn: async ({ method, url, data }: { method: 'post' | 'patch' | 'delete'; url: string; data?: unknown }) => accountApi.request({ method, url, data }),
    onSuccess: () => { setSaved(true); void client.invalidateQueries({ queryKey: ['account'] }); },
  });
  const query = section === 'profile' ? profile : section === 'tickets' ? tickets : wishlist;
  if (profile.isPending || query.isPending) return <p role="status">در حال دریافت اطلاعات…</p>;
  if (profile.isError || query.isError) return <div role="alert"><p>{errorMessage(profile.error ?? query.error)}</p><a href="/api/v1/site/accounts/login/?next=/api/v1/site/accounts/profile/">ورود به حساب</a><button onClick={() => { void profile.refetch(); void query.refetch(); }}>تلاش دوباره</button></div>;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaved(false);
    const data = new FormData(event.currentTarget);
    if (section === 'profile') {
      const image = data.get('profile_image');
      if (image instanceof File && !image.size) data.delete('profile_image');
      mutation.mutate({ method: 'patch', url: endpoint, data });
    } else mutation.mutate({ method: 'post', url: endpoint, data: { subject: data.get('subject'), message: data.get('message') } });
  }
  return <div className="space-y-4">
    {saved && <p role="status">تغییرات ثبت شد.</p>}
    {mutation.isError && <p role="alert">{errorMessage(mutation.error)}</p>}
    {section === 'profile' && <form onSubmit={submit} className="space-y-4" key={profile.data?.id}>
      <p>{profile.data?.username} · {profile.data?.email}</p>
      <label className="block">نام<input className="form-control" name="first_name" maxLength={150} defaultValue={profile.data?.first_name} /></label>
      <label className="block">نام خانوادگی<input className="form-control" name="last_name" maxLength={150} defaultValue={profile.data?.last_name} /></label>
      <label className="block">تصویر پروفایل<input className="form-control" name="profile_image" type="file" accept="image/*" /></label>
      <button disabled={mutation.isPending}>ذخیره تغییرات</button>
    </form>}
    {section === 'tickets' && <>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">موضوع<select className="form-select" name="subject">{[['technical','مشکل فنی'],['course','پرسش درباره دوره'],['education','پشتیبانی آموزشی'],['payment','پرداخت'],['feedback','پیشنهاد'],['other','سایر']].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="block">پیام<textarea className="form-control" name="message" required maxLength={10000} rows={4} /></label>
        <button disabled={mutation.isPending}>ارسال تیکت</button>
      </form>
      {!tickets.data?.length && <p>هنوز تیکتی ثبت نکرده‌اید.</p>}
      {tickets.data?.map(ticket => <article key={ticket.id} className="p-4"><h3 className="text-lg">{ticket.subject}</h3><p>{ticket.message}</p><p>{ticket.status === 'c' ? 'بسته' : ticket.status === 'p' ? 'در حال بررسی' : 'باز'}</p>{ticket.admin_reply && <p>پاسخ پشتیبانی: {ticket.admin_reply}</p>}</article>)}
    </>}
    {section === 'wishlist' && <>
      {!wishlist.data?.length && <p>علاقه‌مندی‌ها خالی است.</p>}
      {wishlist.data?.map(item => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-4"><a href={productUrl(item.product.slug)}>{item.product.title}</a><button disabled={mutation.isPending} onClick={() => mutation.mutate({ method: 'delete', url: `/api/v1/wishlist/${item.id}/` })}>حذف {item.product.title}</button><button disabled={mutation.isPending} onClick={() => mutation.mutate({ method: 'post', url: '/api/v1/cart/', data: { product_id: item.product.id, quantity: 1 } })}>افزودن به سبد</button></article>)}
      <a href="/api/v1/site/products/">مشاهده دوره‌ها</a>
    </>}
  </div>;
}
