import { ContactForm } from './ContactForm';

export function ContactPage() {
  const fa = document.documentElement.lang.startsWith('fa');
  const text = (en: string, persian: string) => fa ? persian : en;
  return <><section className="page-header py-5"><div className="container"><h1>{text("Contact Us", "Contact Us")}</h1></div></section>

{/* Hero */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="container">
    <div className="text-center">
      <h2 className="fw-bold display-5 mb-3">{text("Let's Start a Conversation", "Let's Start a Conversation")}</h2>
      <p className="lead text-slate-600 dark:text-slate-300 mx-auto" style={{"maxWidth": "700px"}}>
        {text("If you have questions about GIS, Spatial Intelligence, urban projects, or educational and technical collaborations, we would be happy to hear from you.", "If you have questions about GIS, Spatial Intelligence, urban projects, or educational and technical collaborations, we would be happy to hear from you.")}
      </p>
    </div>
  </div>
</section>

{/* Alert */}
<section className="py-3">
  <div className="container">
    <div className="alert alert-primary text-center border-0 py-4">
      <strong>
        {text("Have a question or need guidance? The TisaVista team is ready to answer your questions about training, spatial analysis, and GIS-based decision-making.", "Have a question or need guidance? The TisaVista team is ready to answer your questions about training, spatial analysis, and GIS-based decision-making.")}
      </strong>
    </div>
  </div>
</section>

{/* What can we help with? */}
<section className="py-5">
  <div className="container">
    <h2 className="text-center fw-bold mb-5">{text("How Can We Help?", "How Can We Help?")}</h2>

    <div className="row g-4">

      <div className="col-md-6 col-lg-3">
        <div className="card h-100 shadow-sm text-center p-4">
          <i className="bi bi-globe2 text-blue-700 dark:text-sky-300 fs-1 mb-3"></i>
          <h5>GIS & Spatial Analysis</h5>
          <p className="text-slate-600 dark:text-slate-300 small mb-0">
            {text("Spatial analysis, modeling, and geographic data management", "Spatial analysis, modeling, and geographic data management")}
          </p>
        </div>
      </div>

      <div className="col-md-6 col-lg-3">
        <div className="card h-100 shadow-sm text-center p-4">
          <i className="bi bi-diagram-3 text-blue-700 dark:text-sky-300 fs-1 mb-3"></i>
          <h5>Spatial Decision Support</h5>
          <p className="text-slate-600 dark:text-slate-300 small mb-0">
            {text("Spatial decision support systems and multi-criteria methods", "Spatial decision support systems and multi-criteria methods")}
          </p>
        </div>
      </div>

      <div className="col-md-6 col-lg-3">
        <div className="card h-100 shadow-sm text-center p-4">
          <i className="bi bi-map text-blue-700 dark:text-sky-300 fs-1 mb-3"></i>
          <h5>Urban Planning & Regeneration</h5>
          <p className="text-slate-600 dark:text-slate-300 small mb-0">
            {text("Urban planning and regeneration projects", "Urban planning and regeneration projects")}
          </p>
        </div>
      </div>

      <div className="col-md-6 col-lg-3">
        <div className="card h-100 shadow-sm text-center p-4">
          <i className="bi bi-window-sidebar text-blue-700 dark:text-sky-300 fs-1 mb-3"></i>
          <h5>Web GIS & Platform Development</h5>
          <p className="text-slate-600 dark:text-slate-300 small mb-0">
            {text("Development of spatial systems and platforms", "Development of spatial systems and platforms")}
          </p>
        </div>
      </div>

    </div>
  </div>
</section>

{/* Form + Contact Info */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="container">
    <div className="row g-5">

      {/* Form */}
      <div className="col-lg-7">
        <div className="card shadow-sm p-5">
          <h3 className="fw-bold mb-4">{text("Start a Conversation", "Start a Conversation")}</h3>

          <p className="text-slate-600 dark:text-slate-300 mb-4">
            {text("We will review your message as soon as possible and usually respond within 1 to 2 business days.", "We will review your message as soon as possible and usually respond within 1 to 2 business days.")}
          </p>

          <ContactForm />

        </div>
      </div>

      {/* Contact Info */}
      <div className="col-lg-5">
        <div className="card shadow-sm p-5 h-100">

          <h3 className="fw-bold mb-4">{text("Contact Information", "Contact Information")}</h3>

          <ul className="list-unstyled">

            <li className="d-flex align-items-start mb-4">
              <i className="bi bi-envelope fs-4 me-3 text-blue-700 dark:text-sky-300"></i>
              <div>
                <div className="small text-slate-600 dark:text-slate-300">{text("Email", "Email")}</div>
                <a href="mailto:tisavista@gmail.com" className="text-decoration-none">
                  tisavista@gmail.com
                </a>
              </div>
            </li>

            <li className="d-flex align-items-start mb-4">
              <i className="bi bi-geo-alt fs-4 me-3 text-blue-700 dark:text-sky-300"></i>
              <div>
                <div className="small text-slate-600 dark:text-slate-300">{text("Location", "Location")}</div>
                <span>
                  {text("Based in Iran, ready to collaborate with individuals and organizations worldwide", "Based in Iran, ready to collaborate with individuals and organizations worldwide")}
                </span>
              </div>
            </li>

            <li className="d-flex align-items-start">
              <i className="bi bi-share fs-4 me-3 text-blue-700 dark:text-sky-300"></i>
              <div>
                <div className="small text-slate-600 dark:text-slate-300">{text("Social Media", "Social Media")}</div>

                <div className="mt-2">
                  <a href="https://t.me/tisavista" className="me-3 fs-4">
                    <i className="bi bi-telegram"></i>
                  </a>

                  <a href="https://www.instagram.com/tisavista" className="me-3 fs-4">
                    <i className="bi bi-instagram"></i>
                  </a>

                  <a href="https://x.com/tisavista" className="fs-4">
                    <i className="bi bi-twitter"></i>
                  </a>
                </div>

              </div>
            </li>

          </ul>

        </div>
      </div>

    </div>
  </div>
</section>

{/* Collaboration */}
<section className="py-5">
  <div className="container">

    <div className="text-center mb-5">
      <h2 className="fw-bold">{text("Collaboration Opportunities", "Collaboration Opportunities")}</h2>
    </div>

    <div className="row justify-content-center">
      <div className="col-lg-9">

        <p className="lead text-center mb-4">
          {text("We welcome collaboration in the following areas:", "We welcome collaboration in the following areas:")}
        </p>

        <ul className="list-unstyled text-center lead">
          <li>• {text("GIS and Spatial Intelligence education and content creation", "GIS and Spatial Intelligence education and content creation")}</li>
          <li>• {text("Urban planning projects and spatial analysis", "Urban planning projects and spatial analysis")}</li>
          <li>• {text("Web GIS and spatial system development", "Web GIS and spatial system development")}</li>
          <li>• {text("Research and spatial decision-making (SDSS)", "Research and spatial decision-making (SDSS)")}</li>
        </ul>

      </div>
    </div>

  </div>
</section>

{/* Quote */}
<section className="py-5 bg-slate-50 dark:bg-slate-900 text-center">
  <div className="container">
    <blockquote className="fs-3 fw-bold text-blue-700 dark:text-sky-300">
      {text("“A map is not the end of the journey; it is the beginning of a better understanding of space.”", "“A map is not the end of the journey; it is the beginning of a better understanding of space.”")}
    </blockquote>
  </div>
</section></>;
}
