import { translate } from '../../shared/i18n';
import { useState } from 'react';

type Props = { title: string; returnUrl: string; csrfToken: string };

export function PostDelete({ title, returnUrl, csrfToken }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const label = translate('Delete article');

  return <section className="mx-auto max-w-5xl px-4 py-12">
    <h1 className="mb-6 text-3xl font-bold">{label}</h1>
    <p className="font-bold">{title}</p>
    <p>{translate('Deleting this article cannot be undone.')}</p>
    <form method="post" className="mt-6 flex items-center gap-4" onSubmit={() => setSubmitting(true)}>
      <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken} />
      <button className="site-button site-button-danger" type="submit" disabled={submitting}>{label}</button>
      <a href={returnUrl}>{translate('Cancel')}</a>
    </form>
  </section>;
}
