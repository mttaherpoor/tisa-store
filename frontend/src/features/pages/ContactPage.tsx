import { Globe, Network, Map, PanelTop, Mail, MapPin, Share2, Send, Camera, MessageCircle } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { ContactForm } from './ContactForm';

export function ContactPage() {
  return <><section className="page-header py-5"><div className="site-container"><h1>{translate("Contact Us")}</h1></div></section>

{/* Hero */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="site-container">
    <div className="text-center">
      <h2 className="font-bold text-3xl sm:text-4xl mb-3">{translate("Let's Start a Conversation")}</h2>
      <p className="text-lg leading-relaxed text-slate-600 dark:text-slate-300 mx-auto" style={{"maxWidth": "700px"}}>
        {translate("If you have questions about GIS, Spatial Intelligence, urban projects, or educational and technical collaborations, we would be happy to hear from you.")}
      </p>
    </div>
  </div>
</section>

{/* Alert */}
<section className="py-3">
  <div className="site-container">
    <div className="notice notice-info text-center border-0 py-4">
      <strong>
        {translate("Have a question or need guidance? The TisaVista team is ready to answer your questions about training, spatial analysis, and GIS-based decision-making.")}
      </strong>
    </div>
  </div>
</section>

{/* What can we help with? */}
<section className="py-5">
  <div className="site-container">
    <h2 className="text-center font-bold mb-5">{translate("How Can We Help?")}</h2>

    <div className="grid grid-cols-12 gap-4">

      <div className="col-span-12 md:col-span-6 lg:col-span-3">
        <div className="site-panel h-full shadow-sm text-center p-4">
          <Globe aria-hidden="true" className="inline-block text-blue-700 dark:text-sky-300 text-4xl mb-3" />
          <h5>GIS & Spatial Analysis</h5>
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-0">
            {translate("Spatial analysis, modeling, and geographic data management")}
          </p>
        </div>
      </div>

      <div className="col-span-12 md:col-span-6 lg:col-span-3">
        <div className="site-panel h-full shadow-sm text-center p-4">
          <Network aria-hidden="true" className="inline-block text-blue-700 dark:text-sky-300 text-4xl mb-3" />
          <h5>Spatial Decision Support</h5>
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-0">
            {translate("Spatial decision support systems and multi-criteria methods")}
          </p>
        </div>
      </div>

      <div className="col-span-12 md:col-span-6 lg:col-span-3">
        <div className="site-panel h-full shadow-sm text-center p-4">
          <Map aria-hidden="true" className="inline-block text-blue-700 dark:text-sky-300 text-4xl mb-3" />
          <h5>Urban Planning & Regeneration</h5>
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-0">
            {translate("Urban planning and regeneration projects")}
          </p>
        </div>
      </div>

      <div className="col-span-12 md:col-span-6 lg:col-span-3">
        <div className="site-panel h-full shadow-sm text-center p-4">
          <PanelTop aria-hidden="true" className="inline-block text-blue-700 dark:text-sky-300 text-4xl mb-3" />
          <h5>Web GIS & Platform Development</h5>
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-0">
            {translate("Development of spatial systems and platforms")}
          </p>
        </div>
      </div>

    </div>
  </div>
</section>

{/* Form + Contact Info */}
<section className="py-5 bg-slate-50 dark:bg-slate-900">
  <div className="site-container">
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">

      {/* Form */}
      <div>
        <div className="site-panel shadow-sm p-5">
          <h3 className="font-bold mb-4">{translate("Start a Conversation")}</h3>

          <p className="text-slate-600 dark:text-slate-300 mb-4">
            {translate("We will review your message as soon as possible and usually respond within 1 to 2 business days.")}
          </p>

          <ContactForm />

        </div>
      </div>

      {/* Contact Info */}
      <div>
        <div className="site-panel shadow-sm p-5 h-full">

          <h3 className="font-bold mb-4">{translate("Contact Information")}</h3>

          <ul className="list-none p-0">

            <li className="flex items-start mb-4">
              <Mail aria-hidden="true" className="inline-block shrink-0 me-3 text-blue-700 dark:text-sky-300" />
              <div>
                <div className="text-sm text-slate-600 dark:text-slate-300">{translate("Email")}</div>
                <a href="mailto:tisavista@gmail.com" className="break-all no-underline">
                  tisavista@gmail.com
                </a>
              </div>
            </li>

            <li className="flex items-start mb-4">
              <MapPin aria-hidden="true" className="inline-block shrink-0 me-3 text-blue-700 dark:text-sky-300" />
              <div>
                <div className="text-sm text-slate-600 dark:text-slate-300">{translate("Location")}</div>
                <span>
                  {translate("Based in Iran, ready to collaborate with individuals and organizations worldwide")}
                </span>
              </div>
            </li>

            <li className="flex items-start">
              <Share2 aria-hidden="true" className="inline-block shrink-0 me-3 text-blue-700 dark:text-sky-300" />
              <div>
                <div className="text-sm text-slate-600 dark:text-slate-300">{translate("Social Media")}</div>

                <div className="mt-2">
                  <a href="https://t.me/tisavista" aria-label="Telegram" className="me-3 text-xl">
                    <Send aria-hidden="true" className="inline-block size-5" />
                  </a>

                  <a href="https://www.instagram.com/tisavista" aria-label="Instagram" className="me-3 text-xl">
                    <Camera aria-hidden="true" className="inline-block size-5" />
                  </a>

                  <a href="https://x.com/tisavista" aria-label="X" className="text-xl">
                    <MessageCircle aria-hidden="true" className="inline-block size-5" />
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
  <div className="site-container">

    <div className="text-center mb-5">
      <h2 className="font-bold">{translate("Collaboration Opportunities")}</h2>
    </div>

    <div className="mx-auto max-w-3xl">
      <div>

        <p className="text-lg leading-relaxed text-center mb-4">
          {translate("We welcome collaboration in the following areas:")}
        </p>

        <ul className="list-none p-0 text-center text-lg leading-relaxed">
          <li>• {translate("GIS and Spatial Intelligence education and content creation")}</li>
          <li>• {translate("Urban planning projects and spatial analysis")}</li>
          <li>• {translate("Web GIS and spatial system development")}</li>
          <li>• {translate("Research and spatial decision-making (SDSS)")}</li>
        </ul>

      </div>
    </div>

  </div>
</section>

{/* Quote */}
<section className="py-5 bg-slate-50 dark:bg-slate-900 text-center">
  <div className="site-container">
    <blockquote className="text-2xl font-bold text-blue-700 dark:text-sky-300">
      {translate("“A map is not the end of the journey; it is the beginning of a better understanding of space.”")}
    </blockquote>
  </div>
</section></>;
}
