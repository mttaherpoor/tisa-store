import { notify } from '../../shared/notifications';
import { isValidationError, notifyFormFailure } from '../../shared/api/action-feedback';
import { Star } from 'lucide-react';
import { translateMessages } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';
import { Loading, RetryError, ActionError } from '../../shared/ui/AsyncState';
import { useMutation, useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';

type Comment = components['schemas']['ProductComment'];
const messages = { title: 'Comments', buyers: 'Only buyers of this course can leave a review.', loading: 'Loading comments…', empty: 'There are no comments yet.', retry: 'Try again', login: 'Sign in to leave a comment.', loginLink: 'Sign in', form: 'Leave a comment', body: 'Comment', rating: 'Rating', submit: 'Submit comment', sending: 'Submitting…', submitted: 'Your comment was submitted and will appear after moderation.', stars: 'out of 5' };

const values = [1, 2, 3, 4, 5];

function RatingStar({ active, size }: { active: boolean; size: number }) {
  return <Star size={size} aria-hidden="true" strokeWidth={1.6} color={active ? '#d97706' : '#94a3b8'} fill={active ? '#fbbf24' : 'none'} />;
}

export function ProductComments({ slug, authenticated, canReview = false, resource = 'courses' }: { slug: string; canReview?: boolean; authenticated: boolean; resource?: 'courses' | 'posts' }) {
  const language = (document.documentElement.lang || 'fa').startsWith('fa') ? 'fa' : 'en';
  const t = translateMessages(messages, language);
  const endpoint = `/api/v1/${resource}/${encodeURIComponent(slug)}/comments/`;
  const comments = useQuery({ queryKey: ['comments', resource, slug], queryFn: () => allPages<Comment>(`${endpoint}?page_size=100`), retry: false });
  const [body, setBody] = useState('');
  const course = resource === 'courses';
  const [rating, setRating] = useState('');
  const [preview, setPreview] = useState(0);
  const score = (value: number) => `${value.toLocaleString(language)} ${t.stars}`;
  const shown = preview || Number(rating);
  const submitComment = useMutation({ onError: notifyFormFailure, mutationFn: async () => {
    await accountApi.get('/api/v1/cart/');
    return accountApi.post(endpoint, { body: body.trim(), stars: rating });
  }, onSuccess: () => { setBody(''); setRating(''); notify.success(t.submitted); } });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating && body.trim() && !submitComment.isPending) submitComment.mutate();
  }
  const loginUrl = `/accounts/login/?next=${encodeURIComponent(location.pathname + location.search)}`;
  return <section className="mx-auto max-w-5xl px-4 py-12" aria-labelledby="product-comments-title">
    <h2 id="product-comments-title" className="mb-6 text-2xl font-bold">{t.title}</h2>
    {comments.isPending ? <Loading>{t.loading}</Loading> : comments.isError ? <RetryError message={errorMessage(comments.error)} onRetry={() => void comments.refetch()} retryLabel={t.retry} /> : comments.data.length === 0 ? <p>{t.empty}</p> :
      <ul className="space-y-4">{comments.data.map(comment => <li key={comment.id} className="rounded border p-4">
        <div className="flex flex-wrap justify-between gap-2"><strong>{comment.author}</strong><time dateTime={comment.datetime_created}>{new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(comment.datetime_created))}</time></div>
        <p className="mt-2 whitespace-pre-wrap">{comment.body}</p>
        <div className="mt-2 flex gap-1" role="img" aria-label={score(Number(comment.stars))}>
          {values.map(n => <RatingStar key={n} size={18} active={n <= Number(comment.stars)} />)}
        </div>
      </li>)}</ul>}
    {course && !canReview ? <p className="mt-6 text-sm text-slate-600 dark:text-slate-300">{t.buyers} {!authenticated && <a href={loginUrl}>{t.loginLink}</a>}</p> : authenticated ? <form onSubmit={submit} className="mt-8 space-y-4">
      <h3 className="text-xl font-bold">{t.form}</h3>
      <label className="block">{t.body}<textarea className="site-field" required maxLength={10000} value={body} onChange={event => setBody(event.target.value)} /></label>
      <fieldset>
        <legend className="font-semibold">{t.rating}</legend>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex" onMouseLeave={() => setPreview(0)}>
            {values.map(n => <label key={n} className="relative grid size-11 place-items-center rounded-xl focus-within:outline-2"
              onMouseEnter={() => setPreview(n)}>
              <input type="radio" name="stars" required className="absolute inset-0 size-full" style={{ cursor: 'pointer', opacity: 0 }}
                aria-label={score(n)} value={n} checked={rating === String(n)}
                onChange={event => { setPreview(0); setRating(event.target.value); }} />
              <RatingStar size={30} active={n <= shown} />
            </label>)}
          </div>
          <span className="text-sm font-semibold">{shown > 0 && score(shown)}</span>
        </div>
      </fieldset>
      {submitComment.isError && isValidationError(submitComment.error) && <ActionError>{errorMessage(submitComment.error)}</ActionError>}
      <button type="submit" disabled={submitComment.isPending || !body.trim() || !rating}>{submitComment.isPending ? t.sending : t.submit}</button>
    </form> : <p className="mt-8">{t.login} <a href={loginUrl}>{t.loginLink}</a></p>}
  </section>;
}
