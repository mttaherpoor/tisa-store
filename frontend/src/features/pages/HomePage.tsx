import { HomeSection } from '../home/HomeSection';
import './home.css';

export function HomePage() {
  const fa = document.documentElement.lang.startsWith('fa');
  const text = (en: string, persian: string) => fa ? persian : en;
  return <>{/* HERO */}
<section className="hero text-white">
  <div className="container">
    <div className="hero-content">
      <h1 className="mb-4">
        {text("Spatial Intelligence for Urban Planning,", "Spatial Intelligence for Urban Planning,")}<br />
        {text("GIS & Better Decision Making", "GIS & Better Decision Making")}
      </h1>
      <p className="lead fs-3 mb-4">
        {text("Master GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through real-world urban projects, professional workflows and practical datasets.", "Master GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through real-world urban projects, professional workflows and practical datasets.")}
      </p>
      <div className="d-flex gap-3 flex-wrap">
        <a href="/products/" className="btn btn-light btn-lg px-5 py-3">
          {text("Explore Academy", "Explore Academy")}
        </a>
        <a href="/blog/?free_resources=true" className="btn btn-outline-light btn-lg px-5 py-3">
          {text("Start with Free Resources", "Start with Free Resources")}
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
        <h2 className="display-6 fw-bold mb-4"> {text("From University Classrooms to Real Urban Projects", "From University Classrooms to Real Urban Projects")}</h2>
        <p className="lead text-slate-600 dark:text-slate-300">
          {text("TisaVista was founded by urban planners and GIS specialists with over 20 years of combined experience in research, university teaching, large-scale urban regeneration projects (including URBiNAT - Horizon 2020), and spatial decision-making.", "TisaVista was founded by urban planners and GIS specialists with over 20 years of combined experience in research, university teaching, large-scale urban regeneration projects (including URBiNAT - Horizon 2020), and spatial decision-making.")}
          {text("We bridge the gap between technical GIS training and the real skills needed for practical urban planning.", "We bridge the gap between technical GIS training and the real skills needed for practical urban planning.")}
        </p>
      </div>
    </div>
  </div>
</section>

{/* Trust Bar */}
<section className="border-b border-slate-200 bg-slate-50 py-4 dark:border-slate-700 dark:bg-slate-900">
  <div className="container">
    <div className="row text-center text-slate-900 dark:text-slate-100 fw-medium">
      <div className="col-6 col-md-3 mb-3 mb-md-0"><p className="h4 fw-bold text-blue-700 dark:text-sky-300">20+ {text("Years", "Years")}</p>
        <p className="mb-0">{text("Urban Planning & GIS", "Urban Planning & GIS")}</p>
      </div>
      <div className="col-6 col-md-3 mb-3 mb-md-0">
        <p className="h4 fw-bold text-blue-700 dark:text-sky-300">19+</p>
        <p className="mb-0">{text("Free Resources", "Free Resources")}</p>
      </div>
      <div className="col-6 col-md-3 mb-3 mb-md-0">
        <p className="h4 fw-bold text-blue-700 dark:text-sky-300">7</p><p className="mb-0">{text("Professional Courses", "Professional Courses")}</p>
      </div>
      <div className="col-6 col-md-3"><p className="h4 fw-bold text-blue-700 dark:text-sky-300">{text("Project-Based", "Project-Based")}</p>
        <p className="mb-0">{text("Learning Approach", "Learning Approach")}</p>
      </div>
    </div>
  </div>

</section>

{/* Meet the Founders */}
<section className="py-5">
  <div className="container">
    <h2 className="text-center display-5 fw-bold mb-5">{text("Meet the Founders", "Meet the Founders")}</h2>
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
          {text("Urban Planner, GIS Specialist, Researcher & Educator", "Urban Planner, GIS Specialist, Researcher & Educator")}
        </p>
        <p className="small text-slate-600 dark:text-slate-300">
          {text("20+ years in urban regeneration, spatial analysis and academic teaching.", "20+ years in urban regeneration, spatial analysis and academic teaching.")}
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
          {text("Backend Developer & Geospatial Systems Engineer", "Backend Developer & Geospatial Systems Engineer")}
        </p>
        <p className="small text-slate-600 dark:text-slate-300">
          {text("Expert in Django, PostGIS, spatial databases and building practical geospatial tools.", "Expert in Django, PostGIS, spatial databases and building practical geospatial tools.")}
        </p>
      </div>
    </div>
  </div>
</section>

{/* Why TisaVista */}
<section className="py-5">
  <div className="container">
    <h2 className="text-center display-5 fw-bold mb-5">{text("Why TisaVista Exists", "Why TisaVista Exists")}</h2>
    <div className="row justify-content-center">
      <div className="col-lg-10">
        <div className="bg-slate-50 dark:bg-slate-900 p-5 rounded-4 text-center">
          <p className="lead">
            {text("Most GIS courses only teach software tools.", "Most GIS courses only teach software tools.")}
            <br />
            <strong>
              {text("We teach how to use GIS, spatial analysis, and decision-support methods to solve real urban and environmental problems.", "We teach how to use GIS, spatial analysis, and decision-support methods to solve real urban and environmental problems.")}
            </strong>
          </p>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            {text("Learn the tools, the thinking process, and the professional workflows used by planners, researchers and spatial analysts.", "Learn the tools, the thinking process, and the professional workflows used by planners, researchers and spatial analysts.")}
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
      {text("Your Learning Journey", "Your Learning Journey")}
    </h2>
    <div className="row g-4 text-center">
      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{text("Step 1", "Step 1")}</strong>
          <br />
          {text("GIS Fundamentals", "GIS Fundamentals")}
        </div>
      </div>

      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{text("Step 2", "Step 2")}</strong>
          <br />
          {text("Applied GIS", "Applied GIS")}
        </div>
      </div>

      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{text("Step 3", "Step 3")}</strong>
          <br />
          {text("Urban Spatial Analysis", "Urban Spatial Analysis")}
        </div>
      </div>

      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{text("Step 4", "Step 4")}</strong>
          <br />
          {text("Advanced GIS Projects", "Advanced GIS Projects")}
        </div>
      </div>

      <div className="col-md-4 col-lg roadmap-step">
        <div className="bg-white! dark:bg-slate-800! p-4 rounded-3 shadow-sm h-100">
          <strong>{text("Step 5", "Step 5")}</strong>
          <br />
          {text("Spatial Decision Support Systems", "Spatial Decision Support Systems")}
        </div>
      </div>
    </div>
  </div>
</section>



{/* Featured Learning Paths */}
<section className="py-5">
  <div className="container">

    <h2 className="text-center display-5 fw-bold mb-5">
      {text("Featured Learning Paths", "Featured Learning Paths")}
    </h2>

    <HomeSection kind="learning-paths" endpoint="/api/v1/learning-paths/?page_size=3" detailBase="/learning/" locale={document.documentElement.lang} />

    <div className="text-center mt-5">
      <a
        href="/learning/"
        className="btn btn-primary btn-lg">
        {text("View All Learning Paths", "View All Learning Paths")}
      </a>
    </div>

  </div>
</section>


{/* Free Resources */}
  <section className="py-5 bg-slate-50 dark:bg-slate-900">
    <div className="container">
      <div className="text-center">
        <h2 className="display-5 fw-bold mb-4">{text("Explore 19+ Free GIS Resources", "Explore 19+ Free GIS Resources")} </h2>
        <p className="lead mb-5">{text("Start learning today — no payment required", "Start learning today — no payment required")}</p>
      </div>

      <HomeSection kind="posts" endpoint="/api/v1/posts/?page_size=3&free_resources=true" detailBase="/blog/" locale={document.documentElement.lang} />

      <div className="text-center">
        <a href="/blog/?free_resources=true"className="btn btn-primary btn-lg mt-5">{text("Browse All Free Resources", "Browse All Free Resources")} </a>
      </div>
    </div>
  </section>


<section className="py-5"><div className="container">
  <h2 className="text-center display-5 fw-bold mb-5">{text("Professional Courses", "Professional Courses")}</h2>
  <HomeSection kind="products" endpoint="/api/v1/products/?page_size=3" detailBase="/products/" locale={document.documentElement.lang} />
</div></section>
<section className="py-5 bg-slate-50 dark:bg-slate-900"><div className="container">
  <h2 className="text-center display-5 fw-bold mb-5">{text("Frequently Asked Questions", "Frequently Asked Questions")}</h2>
  <HomeSection kind="faqs" endpoint="/api/v1/faqs/?page_size=100" detailBase="/" locale={document.documentElement.lang} />
</div></section>

{/* Final CTA */}
<section className="bg-slate-900 py-5 text-center text-white">

  <div className="container">
    <h2 className="display-5 fw-bold mb-3">{text("Start Building Professional GIS Skills Today", "Start Building Professional GIS Skills Today")}</h2>

    <p className="lead mb-4">
      {text("Learn GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through practical projects.", "Learn GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through practical projects.")}
    </p>

    <a href="/products/" className="btn btn-success btn-lg px-5 py-3"> {text("Explore the Academy", "Explore the Academy")} </a>
  </div>
</section></>;
}
