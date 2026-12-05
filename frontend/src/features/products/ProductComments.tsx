import { useState, type FormEvent } from 'react';
import { Loading, RetryError, ActionError } from '../../shared/ui/AsyncState';
import { useMutation, useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';

type Comment = components['schemas']['ProductComment'];
const messages = {
  fa: { title: 'دیدگاه‌ها', loading: 'در حال دریافت دیدگاه‌ها…', empty: 'هنوز دیدگاهی ثبت نشده است.', retry: 'تلاش دوباره', login: 'برای ثبت دیدگاه وارد حساب شوید.', loginLink: 'ورود', form: 'ثبت دیدگاه', body: 'متن دیدگاه', rating: 'امتیاز', submit: 'ارسال دیدگاه', sending: 'در حال ارسال…', submitted: 'دیدگاه شما ثبت شد و پس از تأیید نمایش داده می‌شود.', stars: 'از ۵' },
  en: { title: 'Comments', loading: 'Loading comments…', empty: 'There are no comments yet.', retry: 'Try again', login: 'Sign in to leave a comment.', loginLink: 'Sign in', form: 'Leave a comment', body: 'Comment', rating: 'Rating', submit: 'Submit comment', sending: 'Submitting…', submitted: 'Your comment was submitted and will appear after moderation.', stars: 'out of 5' },
};

export function ProductComments({ slug, authenticated, resource = 'products' }: { slug: string; authenticated: boolean; resource?: 'products' | 'posts' }) {
  const language = (document.documentElement.lang || 'fa').startsWith('fa') ? 'fa' : 'en';
  const t = messages[language];
  const endpoint = `/api/v1/${resource}/${encodeURIComponent(slug)}/comments/`;
  const comments = useQuery({ queryKey: ['comments', resource, slug], queryFn: () => allPages<Comment>(`${endpoint}?page_size=100`), retry: false });
  const [body, setBody] = useState('');
  const [rating, setRating] = useState('5');
  const submitComment = useMutation({ mutationFn: async () => {
    await accountApi.get('/api/v1/cart/');
    return accountApi.post(endpoint, { body: body.trim(), stars: rating });
  }, onSuccess: () => setBody('') });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (body.trim() && !submitComment.isPending) submitComment.mutate();
  }
  const loginUrl = `/api/v1/site/accounts/login/?next=${encodeURIComponent(location.pathname + location.search)}`;
  return <section className="mx-auto max-w-5xl px-4 py-12" aria-labelledby="product-comments-title">
    <h2 id="product-comments-title" className="mb-6 text-2xl font-bold">{t.title}</h2>
    {comments.isPending ? <Loading>{t.loading}</Loading> : comments.isError ? <RetryError message={errorMessage(comments.error)} onRetry={() => void comments.refetch()} retryLabel={t.retry} /> : comments.data.length === 0 ? <p>{t.empty}</p> :
      <ul className="space-y-4">{comments.data.map(comment => <li key={comment.id} className="rounded border p-4">
        <div className="flex flex-wrap justify-between gap-2"><strong>{comment.author}</strong><time dateTime={comment.datetime_created}>{new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(comment.datetime_created))}</time></div>
        <p className="mt-2 whitespace-pre-wrap">{comment.body}</p><p aria-label={`${t.rating}: ${comment.stars} ${t.stars}`}>{comment.stars} / 5</p>
      </li>)}</ul>}
    {authenticated ? <form onSubmit={submit} className="mt-8 space-y-4">
      <h3 className="text-xl font-bold">{t.form}</h3>
      <label className="block">{t.body}<textarea className="form-control" required maxLength={10000} value={body} onChange={event => setBody(event.target.value)} /></label>
      <label className="block">{t.rating}<select className="form-select" value={rating} onChange={event => setRating(event.target.value)}>{[5, 4, 3, 2, 1].map(value => <option value={value} key={value}>{value} / 5</option>)}</select></label>
      {submitComment.isError && <ActionError>{errorMessage(submitComment.error)}</ActionError>}
      {submitComment.isSuccess && <p role="status">{t.submitted}</p>}
      <button type="submit" disabled={submitComment.isPending || !body.trim()}>{submitComment.isPending ? t.sending : t.submit}</button>
    </form> : <p className="mt-8">{t.login} <a href={loginUrl}>{t.loginLink}</a></p>}
  </section>;
}
