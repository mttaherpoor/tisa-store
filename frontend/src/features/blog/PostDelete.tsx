import { useState } from 'react';

type Props = { title: string; returnUrl: string; csrfToken: string };

export function PostDelete({ title, returnUrl, csrfToken }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const label = fa ? 'حذف مقاله' : 'Delete article';

  return <section className="mx-auto max-w-5xl px-4 py-12">
    <h1 className="mb-6 text-3xl font-bold">{label}</h1>
    <p className="font-bold">{title}</p>
    <p>{fa ? 'حذف این مقاله قابل بازگشت نیست.' : 'Deleting this article cannot be undone.'}</p>
    <form method="post" className="mt-6 flex items-center gap-4" onSubmit={() => setSubmitting(true)}>
      <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken} />
      <button className="btn btn-danger" type="submit" disabled={submitting}>{label}</button>
      <a href={returnUrl}>{fa ? 'انصراف' : 'Cancel'}</a>
    </form>
  </section>;
}
