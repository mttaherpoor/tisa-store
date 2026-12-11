import { storefrontLocale, translate } from '../../shared/i18n';
import { HomeSection, useHomeSectionQuery } from '../home/HomeSection';
import { formatLocalizedNumber } from '../../shared/catalog';
import './home.css';

export function HomePage({ locale = storefrontLocale() }: { locale?: string }) {
  const courses = useHomeSectionQuery('products', '/api/v1/products/?page_size=3', locale);
  const resources = useHomeSectionQuery('posts', '/api/v1/posts/?page_size=3&free_resources=true', locale);
  const language = locale.startsWith('fa') ? 'fa' : 'en';
  const count = (value: number | undefined) => value === undefined ? '—' : formatLocalizedNumber(value, language);
  return <>{/* HERO */}
<section className="hero relative flex min-h-[78vh] items-center bg-slate-50 bg-cover bg-center py-12 text-slate-950 dark:bg-slate-950 dark:text-slate-50">
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-r from-slate-50 via-slate-50/95 to-slate-50/75 rtl:bg-linear-to-l dark:from-slate-950 dark:via-slate-950/95 dark:to-slate-950/75" />
  <div className="container relative">
    <div className="max-w-[680px]">
      <h1 className="mb-4 text-[clamp(2rem,4.7vw,3rem)]! leading-[1.15]! font-extrabold!">
        {translate("Spatial Intelligence for Urban Planning,", locale)}<br />
        {translate("GIS & Better Decision Making", locale)}
      </h1>
      <p className="mb-4 text-lg leading-relaxed text-slate-700 sm:text-xl dark:text-slate-200">
        {translate("Master GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through real-world urban projects, professional workflows and practical datasets.", locale)}
      </p>
      <div className="d-flex gap-3 flex-wrap">
        <a href="/products/" className="btn rounded-xl! border-blue-800! bg-blue-800! px-4 py-3 font-semibold! text-white! hover:bg-blue-900! dark:border-sky-300! dark:bg-sky-300! dark:text-slate-950! dark:hover:bg-sky-200!">
          {translate("Explore Academy", locale)}
        </a>
        <a href="/blog/?free_resources=true" className="btn rounded-xl! border-slate-500! bg-white/70! px-4 py-3 font-semibold! text-slate-900! hover:bg-white! dark:border-slate-400! dark:bg-slate-900/70! dark:text-slate-100! dark:hover:bg-slate-800!">
          {translate("Start with Free Resources", locale)}
        </a>
      </div>
    </div>
  </div>
</section>

{/* Story */}
<section className="story-section py-5">
  <div className="container">
    <div className="row justify-content-center">
      <div className="col-lg-10 text-center">
        <h2 className="display-6 fw-bold mb-4"> {translate("From University Classrooms to Real Urban Projects", locale)}</h2>
        <p className="lead text-slate-600 dark:text-slate-300">
        {translate("TisaVista was founded by urban planners and GIS specialists with over 20 years of combined experience in research, university teaching, large-scale urban regeneration projects (including URBiNAT - Horizon 2020), and spatial decision-making.", locale)}{' '}
          {translate("We bridge the gap between technical GIS training and the real skills needed for practical urban planning.", locale)}
        </p>
      </div>
    </div>
  </div>
</section>

{/* Trust Bar */}
<section className="border-b border-slate-200 bg-slate-50 py-4 dark:border-slate-700 dark:bg-slate-900">
  <div className="container">
    <div className="row text-center text-slate-900 dark:text-slate-100 fw-medium">
      <div className="col-6 col-md-3 mb-3 mb-md-0"><p className="h4 fw-bold text-blue-700 dark:text-sky-300">20+ {translate("Years", locale)}</p>
        <p className="mb-0">{translate("Urban Planning & GIS", locale)}</p>
      </div>
      <div className="col-6 col-md-3 mb-3 mb-md-0">
        <p className="h4 fw-bold text-blue-700 dark:text-sky-300">{count(resources.data?.count)}</p>
        <p className="mb-0">{translate("Free Resources", locale)}</p>
      </div>
      <div className="col-6 col-md-3 mb-3 mb-md-0">
        <p className="h4 fw-bold text-blue-700 dark:text-sky-300">{count(courses.data?.count)}</p><p className="mb-0">{translate("Professional Courses", locale)}</p>
      </div>
      <div className="col-6 col-md-3"><p className="h4 fw-bold text-blue-700 dark:text-sky-300">{translate("Project-Based", locale)}</p>
        <p className="mb-0">{translate("Learning Approach", locale)}</p>
      </div>
    </div>
  </div>

</section>

{/* Meet the Founders */}
<section className="py-5">
  <div className="container">
    <h2 className="text-center display-5 fw-bold mb-5">{translate("Meet the Founders", locale)}</h2>
    <div className="row g-5 justify-content-center">
      <div className="col-md-5 text-center">
        <img src="/static/images/team/tisa.webp"
             className="rounded-circle mb-4"
             width="180"
             height="180"
             style={{"objectFit": "cover"}}
             alt="Dr. Nahid Nematikutenaee" />
        <h3 className="h5">Dr. Nahid Nematikutenaee</h3>
        <p className="text-slate-600 dark:text-slate-300">
          {translate("Urban Planner, GIS Specialist, Researcher & Educator", locale)}
        </p>
        <p className="small text-slate-600 dark:text-slate-300">
          {translate("20+ years in urban regeneration, spatial analysis and academic teaching.", locale)}
        </p>
      </div>

      <div className="col-md-5 text-center">
        <img src="/static/images/team/taher.webp"
             className="rounded-circle mb-4"
             width="180"
             height="180"
             style={{"objectFit": "cover"}}
             alt="Mohamad Taher Taherpour" />
        <h3 className="h5">Mohamad Taher Taherpour</h3>
        <p className="text-slate-600 dark:text-slate-300">
          {translate("Backend Developer & Geospatial Systems Engineer", locale)}
        </p>
        <p className="small text-slate-600 dark:text-slate-300">
          {translate("Expert in Django, PostGIS, spatial databases and building practical geospatial tools.", locale)}
        </p>
      </div>
    </div>
  </div>
</section>

{/* Why TisaVista */}
<section className="py-5">
  <div className="container">
    <h2 className="text-center display-5 fw-bold mb-5">{translate("Why TisaVista Exists", locale)}</h2>
    <div className="row justify-content-center">
      <div className="col-lg-10">
        <div className="bg-slate-50 dark:bg-slate-900 p-5 rounded-4 text-center">
          <p className="lead">
            {translate("Most GIS courses only teach software tools.", locale)}
            <br />
            <strong>
              {translate("We teach how to use GIS, spatial analysis, and decision-support methods to solve real urban and environmental problems.", locale)}
            </strong>
          </p>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            {translate("Learn the tools, the thinking process, and the professional workflows used by planners, researchers and spatial analysts.", locale)}
          </p>
        </div>
      </div>
    </div>
  </div>
</section>

{/* Learning Journey */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="container">
    <h2 className="text-center display-5 fw-bold mb-5">
      {translate("Your Learning Journey", locale)}
    </h2>
    <div className="row g-4 text-center">
      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{translate("Step 1", locale)}</strong>
          <br />
          {translate("GIS Fundamentals", locale)}
        </div>
      </div>

      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{translate("Step 2", locale)}</strong>
          <br />
          {translate("Applied GIS", locale)}
        </div>
      </div>

      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{translate("Step 3", locale)}</strong>
          <br />
          {translate("Urban Spatial Analysis", locale)}
        </div>
      </div>

      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{translate("Step 4", locale)}</strong>
          <br />
          {translate("Advanced GIS Projects", locale)}
        </div>
      </div>

      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{translate("Step 5", locale)}</strong>
          <br />
          {translate("Spatial Decision Support Systems", locale)}
        </div>
      </div>
    </div>
  </div>
</section>



{/* Featured Learning Paths */}
<section className="py-5">
  <div className="container">

    <h2 className="text-center display-5 fw-bold mb-5">
      {translate("Featured Learning Paths", locale)}
    </h2>

    <HomeSection kind="learning-paths" endpoint="/api/v1/learning-paths/?page_size=3" detailBase="/learning/" locale={locale} />

    <div className="text-center mt-5">
      <a
        href="/learning/"
        className="btn btn-primary btn-lg">
        {translate("View All Learning Paths", locale)}
      </a>
    </div>

  </div>
</section>


{/* Free Resources */}
  <section className="py-5 bg-slate-50 dark:bg-slate-900">
    <div className="container">
      <div className="text-center">
        <h2 className="display-5 fw-bold mb-4">{translate("Explore Free GIS Resources", locale)} </h2>
        <p className="lead mb-5">{translate("Start learning today — no payment required", locale)}</p>
      </div>

    <HomeSection kind="posts" endpoint="/api/v1/posts/?page_size=3&free_resources=true" detailBase="/blog/" locale={locale} />

      <div className="text-center">
        <a href="/blog/?free_resources=true"className="btn btn-primary btn-lg mt-5">{translate("Browse All Free Resources", locale)} </a>
      </div>
    </div>
  </section>


<section className="py-5"><div className="container">
  <h2 className="text-center display-5 fw-bold mb-5">{translate("Professional Courses", locale)}</h2>
  <HomeSection kind="products" endpoint="/api/v1/products/?page_size=3" detailBase="/products/" locale={locale} />
</div></section>
<section className="py-5 bg-slate-50 dark:bg-slate-900"><div className="container">
  <h2 className="text-center display-5 fw-bold mb-5">{translate("Frequently Asked Questions", locale)}</h2>
  <HomeSection kind="faqs" endpoint="/api/v1/faqs/?page_size=100" detailBase="/" locale={locale} />
</div></section>

{/* Final CTA */}
<section className="bg-slate-900 py-5 text-center text-white">

  <div className="container">
    <h2 className="display-5 fw-bold mb-3">{translate("Start Building Professional GIS Skills Today", locale)}</h2>

    <p className="lead mb-4">
      {translate("Learn GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through practical projects.", locale)}
    </p>

    <a href="/products/" className="btn btn-success btn-lg px-5 py-3"> {translate("Explore the Academy", locale)} </a>
  </div>
</section></>;
}
