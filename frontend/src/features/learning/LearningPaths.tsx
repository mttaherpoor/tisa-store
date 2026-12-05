import { useQuery } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import { formatLocalizedNumber, productUrl } from '../../shared/catalog';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import type { components } from '../../schema';

type Path = components['schemas']['Path'];
type Page = { results: Path[]; next: string | null; previous: string | null; count: number };
const base = '/api/v1/site/learning/';
const messages = {
  fa: { title: 'مسیرهای یادگیری', intro: 'مسیرهای یادگیری پروژه‌محور را برای توسعه مهارت‌های حرفه‌ای دنبال کنید.', loading: 'در حال دریافت مسیرهای یادگیری…', retry: 'تلاش دوباره', empty: 'هنوز مسیر یادگیری وجود ندارد.', explore: 'مشاهده مسیر', steps: 'مرحله', hours: 'ساعت', journey: 'مراحل یادگیری', optional: 'اختیاری', project: 'پروژه عملی', course: 'مشاهده دوره', resource: 'منبع خارجی', overview: 'نمای کلی مسیر', difficulty: 'سطح', projects: 'پروژه', all: 'همه مسیرهای یادگیری', noSteps: 'هنوز مرحله‌ای وجود ندارد.', previous: 'قبلی', next: 'بعدی', page: 'صفحه', beginner: 'مقدماتی', intermediate: 'متوسط', advanced: 'پیشرفته' },
  en: { title: 'Learning Paths', intro: 'Follow structured, project-based learning journeys to develop your professional GIS skills.', loading: 'Loading learning paths…', retry: 'Try again', empty: 'No learning paths available yet.', explore: 'Explore Learning Path', steps: 'Steps', hours: 'Hours', journey: 'Learning Journey', optional: 'Optional', project: 'Practical Project', course: 'View Course', resource: 'External Resource', overview: 'Path Overview', difficulty: 'Difficulty', projects: 'Projects', all: 'All Learning Paths', noSteps: 'No learning steps available yet.', previous: 'Previous', next: 'Next', page: 'Page', beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
};
function locale() { return (document.documentElement.lang || 'fa').startsWith('fa') ? 'fa' : 'en'; }
function totals(path: Path) { return { steps: path.steps.length, hours: path.steps.reduce((sum, step) => sum + (step.estimated_hours || 0), 0), projects: path.steps.filter(step => step.is_project).length }; }
function pathUrl(slug: string) { return `${base}${encodeURIComponent(slug)}/`; }

export function LearningPathList() {
  const lang = locale(), t = messages[lang];
  const requested = new URLSearchParams(location.search).get('page') || '1';
  const page = requested === 'last' ? 'last' : /^[1-9]\d{0,6}$/.test(requested) ? Number(requested) : 1;
  const query = useQuery({ queryKey: ['learning-paths', page], queryFn: async () => (await accountApi.get<Page>(`/api/v1/learning-paths/?page_size=12&page=${page}`)).data, retry: false });
  return <section className="mx-auto max-w-6xl px-4 py-12">
    <h1 className="mb-4 text-3xl font-bold">{t.title}</h1><p className="mb-8">{t.intro}</p>
    {query.isPending ? <Loading>{t.loading}</Loading> : query.isError ? <RetryError message={errorMessage(query.error)} onRetry={() => void query.refetch()} retryLabel={t.retry} /> : <>
      {!query.data.results.length && <p>{t.empty}</p>}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">{query.data.results.map(path => { const stats = totals(path); return <article key={path.id} className="flex flex-col overflow-hidden rounded-lg border">
        {path.image && <img src={path.image} alt="" loading="lazy" className="h-48 w-full object-cover" />}
        <div className="flex grow flex-col gap-3 p-5"><h2 className="text-xl font-bold">{path.title}</h2><p>{path.short_description}</p><p>{formatLocalizedNumber(stats.steps, lang)} {t.steps} · {formatLocalizedNumber(stats.hours, lang)} {t.hours}</p><a href={pathUrl(path.slug)}>{t.explore}<span className="sr-only">: {path.title}</span></a></div>
      </article>; })}</div>
      {(query.data.previous || query.data.next) && <nav className="mt-8 flex gap-4" aria-label={lang === 'fa' ? 'صفحه‌بندی' : 'Pagination'}>{query.data.previous && <a href={`?page=${(page === 'last' ? Math.ceil(query.data.count / 12) : page) - 1}`}>{t.previous}</a>}<span aria-current="page">{t.page} {formatLocalizedNumber(page === 'last' ? Math.ceil(query.data.count / 12) : page, lang)} / {formatLocalizedNumber(Math.ceil(query.data.count / 12), lang)}</span>{query.data.next && typeof page === 'number' && <a href={`?page=${page + 1}`}>{t.next}</a>}</nav>}
    </>}
  </section>;
}

export function LearningPathDetail({ slug }: { slug: string }) {
  const lang = locale(), t = messages[lang];
  const query = useQuery({ queryKey: ['learning-path', slug], queryFn: async () => (await accountApi.get<Path>(`/api/v1/learning-paths/${encodeURIComponent(slug)}/`)).data, retry: false });
  if (query.isPending) return <section className="mx-auto max-w-6xl px-4 py-12"><Loading>{t.loading}</Loading></section>;
  if (query.isError) return <section className="mx-auto max-w-6xl px-4 py-12"><RetryError message={errorMessage(query.error)} onRetry={() => void query.refetch()} retryLabel={t.retry} /></section>;
  const path = query.data, stats = totals(path);
  const difficulty = path.difficulty === 'inter' ? t.intermediate : path.difficulty === 'advnc' ? t.advanced : t.beginner;
  return <section className="mx-auto max-w-6xl px-4 py-12">
    <nav aria-label={lang === 'fa' ? 'مسیر صفحه' : 'Breadcrumb'}><a href={base}>{t.title}</a> / {path.title}</nav>
    <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3"><div className="md:col-span-2"><h1 className="text-3xl font-bold">{path.title}</h1><p className="my-4">{path.short_description}</p>
      {path.image && <img src={path.image} alt="" className="mb-6 w-full object-cover" />}
      <p className="mb-8 whitespace-pre-line">{path.description}</p><h2 className="mb-4 text-2xl font-bold">{t.journey}</h2>
      {!path.steps.length && <p>{t.noSteps}</p>}
      <div className="flex flex-col gap-4">{path.steps.map((step, index) => {
        const course = step.course;
        return <article key={step.id} className="rounded-lg border p-5"><h3 className="text-xl font-bold">{t.steps} {formatLocalizedNumber(index + 1, lang)}: {step.title}</h3>
          {step.is_optional && <p>{t.optional}</p>}<p className="my-3 whitespace-pre-line">{step.description}</p><p>{step.is_project && <span>{t.project} · </span>}{formatLocalizedNumber(step.estimated_hours || 0, lang)} {t.hours}</p>
          {course && typeof course.slug === 'string' && typeof course.title === 'string' && <a href={productUrl(course.slug)}>{t.course}: {course.title}</a>}
          {step.resource_url && <p><a href={step.resource_url} target="_blank" rel="noopener noreferrer">{t.resource}</a></p>}
        </article>;
      })}</div>
    </div><aside><div className="rounded-lg border p-5"><h2 className="mb-4 text-xl font-bold">{t.overview}</h2><p>{t.difficulty}: {difficulty}</p><p>{t.steps}: {formatLocalizedNumber(stats.steps, lang)}</p><p>{t.projects}: {formatLocalizedNumber(stats.projects, lang)}</p><p>{t.hours}: {formatLocalizedNumber(stats.hours, lang)}</p><a href={base}>{t.all}</a></div></aside></div>
  </section>;
}
