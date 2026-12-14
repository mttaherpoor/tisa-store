import { ArrowRight, Clock3, Layers, Map } from 'lucide-react';
import { translate, translateMessages } from '../../shared/i18n';
import { useQuery } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import { formatLocalizedNumber, productUrl } from '../../shared/catalog';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import type { components } from '../../schema';

type Path = components['schemas']['Path'];
type Page = { results: Path[]; next: string | null; previous: string | null; count: number };
const base = '/learning/';
const messages = { title: 'Learning Paths', intro: 'Follow structured, project-based learning journeys to develop your professional GIS skills.', loading: 'Loading learning paths…', retry: 'Try again', empty: 'No learning paths available yet.', explore: 'Explore Learning Path', steps: 'Steps', hours: 'Hours', journey: 'Learning Journey', optional: 'Optional', project: 'Practical Project', course: 'View Course', resource: 'External Resource', overview: 'Path Overview', difficulty: 'Difficulty', projects: 'Projects', all: 'All Learning Paths', noSteps: 'No learning steps available yet.', previous: 'Previous', next: 'Next', page: 'Page', beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
function locale() { return (document.documentElement.lang || 'fa').startsWith('fa') ? 'fa' : 'en'; }
function totals(path: Path) { return { steps: path.steps.length, hours: path.steps.reduce((sum, step) => sum + (step.estimated_hours || 0), 0), projects: path.steps.filter(step => step.is_project).length }; }
function pathUrl(slug: string) { return `${base}${encodeURIComponent(slug)}/`; }

export function LearningPathList() {
  const lang = locale(), t = translateMessages(messages, lang);
  const requested = new URLSearchParams(location.search).get('page') || '1';
  const page = requested === 'last' ? 'last' : /^[1-9]\d{0,6}$/.test(requested) ? Number(requested) : 1;
  const query = useQuery({ queryKey: ['learning-paths', page], queryFn: async () => (await accountApi.get<Page>(`/api/v1/learning-paths/?page_size=12&page=${page}`)).data, retry: false });
  const totalPages = query.data ? Math.ceil(query.data.count / 12) : 0;
  const currentPage = page === 'last' ? totalPages : page;
  return <section className="card-learning mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
    <header className="mb-7">
      <h1 className="mb-3 text-3xl! font-extrabold! sm:text-4xl!">{t.title}</h1>
      <p className="mb-0 max-w-3xl leading-7 text-slate-600 dark:text-slate-300">{t.intro}</p>
    </header>
    {query.isPending ? <Loading>{t.loading}</Loading> : query.isError ? <RetryError message={errorMessage(query.error)} onRetry={() => void query.refetch()} retryLabel={t.retry} /> : <>
      {!query.data.results.length && <p className="card-surface rounded-2xl border border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-700 dark:bg-slate-900">{t.empty}</p>}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {query.data.results.map(path => {
          const stats = totals(path);
          const difficulty = path.difficulty === 'inter' ? t.intermediate : path.difficulty === 'advnc' ? t.advanced : t.beginner;
          return <article key={path.id} className="card-surface card-learning flex min-w-0 flex-col overflow-hidden rounded-3xl! border-slate-200! bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-700! dark:bg-slate-900">
            {path.image ? <img src={path.image} alt="" loading="lazy" className="h-28 w-full object-cover sm:h-40" /> :
              <div aria-hidden="true" className="card-cover grid h-28 place-items-center sm:h-40">
                <span className="grid size-12 place-items-center rounded-2xl border border-white/30 bg-white/10 sm:size-16"><Map className="card-icon size-7 sm:size-9" /></span>
              </div>}
            <div className="flex grow flex-col items-start p-4 sm:p-6">
              {path.difficulty && <span className="mb-3 card-badge rounded-full px-3 py-1 text-xs font-medium">{difficulty}</span>}
              <h2 className="mb-2 w-full break-words text-xl! font-bold!"><bdi>{path.title}</bdi></h2>
              {path.short_description && <p className="mb-3 line-clamp-2 w-full break-words leading-7 text-slate-600 sm:mb-5 sm:line-clamp-3 dark:text-slate-300"><bdi>{path.short_description}</bdi></p>}
              <div className="mt-auto w-full border-t border-slate-200 pt-4 dark:border-slate-700">
                <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-2"><Layers size={16} className="card-icon" aria-hidden="true" />{formatLocalizedNumber(stats.steps, lang)} {t.steps}</span>
                  {stats.hours > 0 && <span className="inline-flex items-center gap-2"><Clock3 size={16} className="card-icon" aria-hidden="true" />{formatLocalizedNumber(stats.hours, lang)} {t.hours}</span>}
                </div>
                <a className="site-button card-action inline-flex min-h-11 items-center gap-2 rounded-xl! border-0! px-4 text-sm font-semibold no-underline!" href={pathUrl(path.slug)}>
                  {t.explore}<ArrowRight size={17} className="shrink-0 rtl:rotate-180" aria-hidden="true" /><span className="sr-only">: {path.title}</span>
                </a>
              </div>
            </div>
          </article>;
        })}
      </div>
      {(query.data.previous || query.data.next) && <nav className="mt-8 flex flex-wrap items-center justify-center gap-3" aria-label={translate('Pagination', lang === 'fa')}>
        {query.data.previous && <a className="site-button site-button-outline min-h-11 rounded-xl!" href={`?page=${currentPage - 1}`}>{t.previous}</a>}
        <span className="card-badge rounded-xl px-3 py-2 text-sm font-semibold" aria-current="page">{t.page} {formatLocalizedNumber(currentPage, lang)} / {formatLocalizedNumber(totalPages, lang)}</span>
        {query.data.next && typeof page === 'number' && <a className="site-button site-button-outline min-h-11 rounded-xl!" href={`?page=${page + 1}`}>{t.next}</a>}
      </nav>}
    </>}
  </section>;
}

export function LearningPathDetail({ slug }: { slug: string }) {
  const lang = locale(), t = translateMessages(messages, lang);
  const query = useQuery({ queryKey: ['learning-path', slug], queryFn: async () => (await accountApi.get<Path>(`/api/v1/learning-paths/${encodeURIComponent(slug)}/`)).data, retry: false });
  if (query.isPending) return <section className="mx-auto max-w-6xl px-4 py-12"><Loading>{t.loading}</Loading></section>;
  if (query.isError) return <section className="mx-auto max-w-6xl px-4 py-12"><RetryError message={errorMessage(query.error)} onRetry={() => void query.refetch()} retryLabel={t.retry} /></section>;
  const path = query.data, stats = totals(path);
  const difficulty = path.difficulty === 'inter' ? t.intermediate : path.difficulty === 'advnc' ? t.advanced : t.beginner;
  return <section className="card-learning mx-auto max-w-6xl px-4 py-12">
    <nav aria-label={translate('Breadcrumb', lang === 'fa')}><a className="site-button card-link p-0" href={base}>{t.title}</a> / {path.title}</nav>
    <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3"><div className="md:col-span-2"><h1 className="text-3xl font-bold">{path.title}</h1><p className="my-4">{path.short_description}</p>
      {path.image && <img src={path.image} alt="" className="mb-6 w-full object-cover" />}
      <p className="mb-8 whitespace-pre-line">{path.description}</p><h2 className="mb-4 text-2xl font-bold">{t.journey}</h2>
      {!path.steps.length && <p>{t.noSteps}</p>}
      <div className="flex flex-col gap-4">{path.steps.map((step, index) => {
        const course = step.course;
        return <article key={step.id} className="card-surface rounded-lg border p-5"><h3 className="text-xl font-bold">{t.steps} {formatLocalizedNumber(index + 1, lang)}: {step.title}</h3>
          {step.is_optional && <p>{t.optional}</p>}<p className="my-3 whitespace-pre-line">{step.description}</p><p>{step.is_project && <span>{t.project} · </span>}{formatLocalizedNumber(step.estimated_hours || 0, lang)} {t.hours}</p>
          {course && typeof course.slug === 'string' && typeof course.title === 'string' && <a className="site-button card-link p-0" href={productUrl(course.slug)}>{t.course}: {course.title}</a>}
          {step.resource_url && <p><a className="site-button card-link p-0" href={step.resource_url} target="_blank" rel="noopener noreferrer">{t.resource}</a></p>}
        </article>;
      })}</div>
    </div><aside><div className="card-surface rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"><h2 className="mb-4 text-xl font-bold">{t.overview}</h2><p>{t.difficulty}: {difficulty}</p><p>{t.steps}: {formatLocalizedNumber(stats.steps, lang)}</p><p>{t.projects}: {formatLocalizedNumber(stats.projects, lang)}</p><p>{t.hours}: {formatLocalizedNumber(stats.hours, lang)}</p><a className="site-button card-link p-0" href={base}>{t.all}</a></div></aside></div>
  </section>;
}
