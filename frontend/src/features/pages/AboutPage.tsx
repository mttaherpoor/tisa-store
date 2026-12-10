
export function AboutPage() {
  const fa = document.documentElement.lang.startsWith('fa');
  const text = (en: string, persian: string) => fa ? persian : en;
  return <><section className="page-header py-5"><div className="container"><h1>{text("About Us", "About Us")}</h1></div></section>

{/* Our Story */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="container">
    <div className="row align-items-center g-4">
      <div className="col-lg-6">
        <h2 className="fw-bold">{text("Our Story", "Our Story")}</h2>
        <p className="text-slate-600 dark:text-slate-300">
          {text("We are Tisa and Taher — two companions in the world of urban planning who met in an enthusiastic group called GIS Talk. A question about machine learning turned into a collaboration full of ideas. We combine urban planning with technology to create not only beautiful cities but smart, green and meaningful places.", "We are Tisa and Taher — two companions in the world of urban planning who met in an enthusiastic group called GIS Talk. A question about machine learning turned into a collaboration full of ideas. We combine urban planning with technology to create not only beautiful cities but smart, green and meaningful places.")}
        </p>
        <p className="text-slate-600 dark:text-slate-300">
          {text("With notes, practical videos and step-by-step courses, we help learners around the world draw the map of the cities of the future.", "With notes, practical videos and step-by-step courses, we help learners around the world draw the map of the cities of the future.")}
        </p>

        <div className="mt-3">
          <a href="/blog/?free_resources=true" className="btn btn-outline-primary me-2">{text("See Free Resources", "See Free Resources")}</a>
          <a href="/contactus/" className="btn btn-outline-secondary">{text("Get in Touch", "Get in Touch")}</a>
        </div>
      </div>

      <div className="col-lg-6">
        <blockquote className="blockquote p-4 rounded shadow-sm bg-white! dark:bg-slate-800!">
          <p className="mb-2 fst-italic">{text("“We started our dreams in Tehran, and this is only the beginning — we want to bring practical urban education to more cities.”", "“We started our dreams in Tehran, and this is only the beginning — we want to bring practical urban education to more cities.”")}</p>
          <footer className="blockquote-footer">{text("Tisa & Taher", "Tisa & Taher")}</footer>
        </blockquote>
      </div>
    </div>
  </div>
</section>

{/* Team */}
<section className="py-5">
  <div className="container">
    <div className="text-center mb-4">
      <h2 className="fw-bold">{text("Meet Our Team", "Meet Our Team")}</h2>
      <p className="text-slate-600 dark:text-slate-300">{text("A small team with a big passion for smart and sustainable cities.", "A small team with a big passion for smart and sustainable cities.")}</p>
    </div>

    <div className="row g-4">
      {/* Tisa */}
      <div className="col-md-6">
        <div className="card h-100 shadow-sm border-0">
          <div className="row g-0 align-items-center">
            <div className="col-4 text-center p-3">
              <img src="/static/images/team/tisa.webp" alt="Tisa" className="rounded-circle shadow-sm" style={{"width": "110px", "height": "110px", "objectFit": "cover"}} />
            </div>
            <div className="col-8">
              <div className="card-body">
                <h5 className="card-title mb-1">Tisa</h5>
                <p className="small text-slate-600 dark:text-slate-300 mb-2">{text("Geography & Urban Planning Specialist | Lover of Smart Cities", "Geography & Urban Planning Specialist | Lover of Smart Cities")}</p>
                <p className="mb-0 text-slate-600 dark:text-slate-300">
                  {text("Tisa taught at university for eight years and educated over 2,500 students. She creates video lessons and practical content on GIS, Python and machine learning.", "Tisa taught at university for eight years and educated over 2,500 students. She creates video lessons and practical content on GIS, Python and machine learning.")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Taher */}
      <div className="col-md-6">
        <div className="card h-100 shadow-sm border-0">
          <div className="row g-0 align-items-center">
            <div className="col-4 text-center p-3">
              <img src="/static/images/team/taher.webp" alt="Taher" className="rounded-circle shadow-sm" style={{"width": "110px", "height": "110px", "objectFit": "cover"}} />
            </div>
            <div className="col-8">
              <div className="card-body">
                <h5 className="card-title mb-1">Taher</h5>
                <p className="small text-slate-600 dark:text-slate-300 mb-2">{text("Urban Management Specialist | Data & Technology Wizard", "Urban Management Specialist | Data & Technology Wizard")}</p>
                <p className="mb-0 text-slate-600 dark:text-slate-300">
                  {text("Taher focuses on data analysis, platform development and educational content production. He supports the technical backend and data workflows.", "Taher focuses on data analysis, platform development and educational content production. He supports the technical backend and data workflows.")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* CTA below team */}
    <div className="text-center mt-4">
      <a href="/products/" className="btn btn-lg btn-success me-2">
        {text("Would you like to join us? Click here!", "Would you like to join us? Click here!")}
      </a>
      <a href="https://t.me/tisavista" target="_blank" className="btn btn-outline-primary">
        <i className="bi bi-telegram me-1"></i> {text("Message us on Telegram", "Message us on Telegram")}
      </a>
    </div>
  </div>
</section>

{/* Vision & Why Us */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="container">
    <div className="row g-4">
      <div className="col-md-6">
        <h3 className="fw-bold">{text("Our Vision", "Our Vision")}</h3>
        <p className="text-slate-600 dark:text-slate-300">
          {text("We started our dreams in Tehran but this is just the beginning. We want to expand our teaching to other cities and the world so anyone passionate about urban planning can design a smart, green city.", "We started our dreams in Tehran but this is just the beginning. We want to expand our teaching to other cities and the world so anyone passionate about urban planning can design a smart, green city.")}
        </p>
      </div>

      <div className="col-md-6">
        <h3 className="fw-bold">{text("Why Us?", "Why Us?")}</h3>
        <p className="text-slate-600 dark:text-slate-300">
          {text("We don't just teach — we practice what we teach. With Tisa's teaching experience and Taher's data-driven approach, our materials are practical, up-to-date and built to help you succeed.", "We don't just teach — we practice what we teach. With Tisa's teaching experience and Taher's data-driven approach, our materials are practical, up-to-date and built to help you succeed.")}
        </p>
        <ul className="list-unstyled">
          <li className="mb-2"><i className="bi bi-check-circle-fill text-success me-2"></i>{text("Practical, hands-on lessons", "Practical, hands-on lessons")}</li>
          <li className="mb-2"><i className="bi bi-check-circle-fill text-success me-2"></i>{text("Clear explanations and examples", "Clear explanations and examples")}</li>
          <li className="mb-2"><i className="bi bi-check-circle-fill text-success me-2"></i>{text("Support & community", "Support & community")}</li>
        </ul>
      </div>
    </div>
  </div>
</section></>;
}
