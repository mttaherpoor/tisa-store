import { Send, CircleCheck } from 'lucide-react';
import { translate } from '../../shared/i18n';
export function AboutPage() {
  return <><section className="page-header py-5"><div className="site-container"><h1>{translate("About Us")}</h1></div></section>

{/* Our Story */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="site-container">
    <div className="grid grid-cols-12 items-center gap-4">
      <div className="col-span-12 lg:col-span-6">
        <h2 className="font-bold">{translate("Our Story")}</h2>
        <p className="text-slate-600 dark:text-slate-300">
          {translate("We are Tisa and Taher — two companions in the world of urban planning who met in an enthusiastic group called GIS Talk. A question about machine learning turned into a collaboration full of ideas. We combine urban planning with technology to create not only beautiful cities but smart, green and meaningful places.")}
        </p>
        <p className="text-slate-600 dark:text-slate-300">
          {translate("With notes, practical videos and step-by-step courses, we help learners around the world draw the map of the cities of the future.")}
        </p>

        <div className="mt-3">
          <a href="/blog/?free_resources=true" className="site-button site-button-outline me-2">{translate("See Free Resources")}</a>
          <a href="/contactus/" className="site-button site-button-muted">{translate("Get in Touch")}</a>
        </div>
      </div>

      <div className="col-span-12 lg:col-span-6">
        <blockquote className="italic p-4 rounded shadow-sm bg-white! dark:bg-slate-800!">
          <p className="mb-2 fst-italic">{translate("“We started our dreams in Tehran, and this is only the beginning — we want to bring practical urban education to more cities.”")}</p>
          <footer className="blockquote-footer">{translate("Tisa & Taher")}</footer>
        </blockquote>
      </div>
    </div>
  </div>
</section>

{/* Team */}
<section className="py-5">
  <div className="site-container">
    <div className="text-center mb-4">
      <h2 className="font-bold">{translate("Meet Our Team")}</h2>
      <p className="text-slate-600 dark:text-slate-300">{translate("A small team with a big passion for smart and sustainable cities.")}</p>
    </div>

    <div className="grid grid-cols-12 gap-4">
      {/* Tisa */}
      <div className="col-span-12 md:col-span-6">
        <div className="site-panel h-full shadow-sm border-0">
          <div className="grid grid-cols-12 items-center">
            <div className="col-span-4 text-center p-3">
              <img src="/static/images/team/tisa.webp" alt="Tisa" className="rounded-full shadow-sm" style={{"width": "110px", "height": "110px", "objectFit": "cover"}} />
            </div>
            <div className="col-span-8">
              <div className="p-4">
                <h5 className="font-semibold mb-1">Tisa</h5>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">{translate("Geography & Urban Planning Specialist | Lover of Smart Cities")}</p>
                <p className="mb-0 text-slate-600 dark:text-slate-300">
                  {translate("Tisa taught at university for eight years and educated over 2,500 students. She creates video lessons and practical content on GIS, Python and machine learning.")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Taher */}
      <div className="col-span-12 md:col-span-6">
        <div className="site-panel h-full shadow-sm border-0">
          <div className="grid grid-cols-12 items-center">
            <div className="col-span-4 text-center p-3">
              <img src="/static/images/team/taher.webp" alt="Taher" className="rounded-full shadow-sm" style={{"width": "110px", "height": "110px", "objectFit": "cover"}} />
            </div>
            <div className="col-span-8">
              <div className="p-4">
                <h5 className="font-semibold mb-1">Taher</h5>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">{translate("Urban Management Specialist | Data & Technology Wizard")}</p>
                <p className="mb-0 text-slate-600 dark:text-slate-300">
                  {translate("Taher focuses on data analysis, platform development and educational content production. He supports the technical backend and data workflows.")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* CTA below team */}
    <div className="text-center mt-4">
      <a href="/courses/" className="site-button site-button-lg site-button-success me-2">
        {translate("Would you like to join us? Click here!")}
      </a>
      <a href="https://t.me/tisavista" target="_blank" className="site-button site-button-outline">
        <Send aria-hidden="true" className="inline-block me-1" /> {translate("Message us on Telegram")}
      </a>
    </div>
  </div>
</section>

{/* Vision & Why Us */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="site-container">
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12 md:col-span-6">
        <h3 className="font-bold">{translate("Our Vision")}</h3>
        <p className="text-slate-600 dark:text-slate-300">
          {translate("We started our dreams in Tehran but this is just the beginning. We want to expand our teaching to other cities and the world so anyone passionate about urban planning can design a smart, green city.")}
        </p>
      </div>

      <div className="col-span-12 md:col-span-6">
        <h3 className="font-bold">{translate("Why Us?")}</h3>
        <p className="text-slate-600 dark:text-slate-300">
          {translate("We don't just teach — we practice what we teach. With Tisa's teaching experience and Taher's data-driven approach, our materials are practical, up-to-date and built to help you succeed.")}
        </p>
        <ul className="list-none p-0">
          <li className="mb-2"><CircleCheck aria-hidden="true" className="inline-block text-emerald-700 dark:text-emerald-300 me-2" />{translate("Practical, hands-on lessons")}</li>
          <li className="mb-2"><CircleCheck aria-hidden="true" className="inline-block text-emerald-700 dark:text-emerald-300 me-2" />{translate("Clear explanations and examples")}</li>
          <li className="mb-2"><CircleCheck aria-hidden="true" className="inline-block text-emerald-700 dark:text-emerald-300 me-2" />{translate("Support & community")}</li>
        </ul>
      </div>
    </div>
  </div>
</section></>;
}
