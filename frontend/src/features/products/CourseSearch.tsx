import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import type { components } from '../../schema';
import { accountApi } from '../../shared/api/account-api';
import { productUrl } from '../../shared/catalog';
import { translate } from '../../shared/i18n';
import { SearchInput } from '../../shared/ui/SearchInput';
import { useDebouncedValue } from '../../shared/useDebouncedValue';

type SearchResults = { results: Pick<components['schemas']['Product'], 'id' | 'title' | 'slug'>[] };

export function CourseSearch() {
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const resultsId = useId();
  const label = translate('Search courses');
  const term = value.trim();
  const debounced = useDebouncedValue(term);
  const results = useQuery({
    queryKey: ['course-search', term],
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ search: term, page_size: '5' });
      return (await accountApi.get<SearchResults>(`/api/v1/products/?${params}`, { signal })).data.results;
    },
    enabled: open && term !== '' && term === debounced,
    staleTime: 30_000,
    retry: false,
  });
  const showResults = open && term !== '';

  return <form
    action="/products/"
    role="search"
    aria-label={label}
    className="relative mx-auto flex w-full max-w-3xl items-center gap-2"
    onFocus={() => setOpen(true)}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}
    onKeyDown={event => {
      if (event.key === 'Escape') setOpen(false);
    }}
  >
    <SearchInput
      aria-label={label}
      aria-controls={showResults ? resultsId : undefined}
      placeholder={label}
      value={value}
      onChange={event => {
        setValue(event.target.value);
        setOpen(true);
      }}
    />
    <button type="submit" className="min-h-12 rounded-xl! border-0! bg-blue-800! px-4 font-semibold text-white! hover:bg-blue-900! dark:bg-sky-300! dark:text-slate-950! dark:hover:bg-sky-200!">
      {translate('Search')}
    </button>
    {showResults && <div id={resultsId} className="absolute inset-x-0 top-full z-30 mt-2 rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
      {term !== debounced || results.isPending ? <p className="m-0 p-2" role="status">{translate('Loading courses…')}</p> : results.isError
        ? <p className="m-0 p-2" role="status">{translate('Course search is unavailable. Try submitting your search.')}</p>
        : results.data.length ? <ul className="m-0 list-none p-0">{results.data.map(course =>
            <li key={course.id}><a className="block rounded-lg px-3 py-2 text-inherit! no-underline! hover:bg-slate-100 focus-visible:outline-2 dark:hover:bg-slate-800" href={productUrl(course.slug)}>{course.title}</a></li>,
          )}</ul>
        : <p className="m-0 p-2" role="status">{translate('No courses found.')}</p>}
    </div>}
  </form>;
}
