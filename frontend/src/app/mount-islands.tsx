import { useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HomeSection, type SectionConfig } from '../features/home/HomeSection';
import '../shared/styles/style.css';
import { ProfilePage } from '../features/account/ProfilePage';
import { LoginPage } from '../features/account/LoginPage';
import { LogoutPage } from '../features/account/LogoutPage';
import { SignupPage, VerificationSentPage } from '../features/account/SignupPage';
import { ConfirmEmailPage } from '../features/account/ConfirmEmailPage';
import { PasswordResetPage, PasswordResetSentPage } from '../features/account/PasswordResetPage';
import { PasswordResetKeyPage, PasswordResetCompletePage } from '../features/account/PasswordResetKeyPage';
import { CartPage } from '../features/cart/CartPage';
import { CheckoutPage } from '../features/checkout/CheckoutPage';
import { ProductCatalog } from '../features/products/ProductCatalog';
import { ProductDetail } from '../features/products/ProductDetail';
import { LearningPathList, LearningPathDetail } from '../features/learning/LearningPaths';
import { BlogList } from '../features/blog/BlogList';
import { BlogDetail } from '../features/blog/BlogDetail';

const client = new QueryClient();
const page = document.querySelector<HTMLElement>('#react-page[data-page]');
const pages = { cart: CartPage, checkout: CheckoutPage, products: ProductCatalog, 'learning-paths': LearningPathList, profile: ProfilePage, login: LoginPage, logout: LogoutPage, signup: SignupPage, 'verification-sent': VerificationSentPage, 'password-reset': PasswordResetPage, 'password-reset-sent': PasswordResetSentPage, 'password-reset-complete': PasswordResetCompletePage };
const Page = page && pages[page.dataset.page as keyof typeof pages];
if (page && (Page || page.dataset.page === 'blog-list' || (page.dataset.page === 'blog-detail' && page.dataset.blogSlug) || page.dataset.page === 'email-confirm' || page.dataset.page === 'password-reset-key' || (page.dataset.page === 'learning-path-detail' && page.dataset.learningSlug) || (page.dataset.page === 'product-detail' && page.dataset.productSlug))) {
  page.classList.add('tisa-home');
  const content = Page ? <Page /> : page.dataset.page === 'blog-detail' ? <BlogDetail slug={page.dataset.blogSlug ?? ''} author={page.dataset.blogAuthor ?? ''} pdf={page.dataset.blogPdf ?? ''} pdfName={page.dataset.blogPdfName ?? ''} staff={page.dataset.staff === 'true'} authenticated={page.dataset.authenticated === 'true'} /> : page.dataset.page === 'blog-list' ? <BlogList staff={page.dataset.staff === 'true'} /> : page.dataset.page === 'learning-path-detail' ? <LearningPathDetail slug={page.dataset.learningSlug ?? ''} /> : page.dataset.page === 'password-reset-key' ? <PasswordResetKeyPage invalid={page.dataset.resetInvalid === 'true'} error={page.dataset.resetError ?? ''} csrfToken={page.dataset.csrfToken ?? ''} /> : page.dataset.page === 'email-confirm' ? <ConfirmEmailPage confirmationKey={page.dataset.confirmationKey ?? ''} initiallyConfirmed={page.dataset.confirmationSucceeded === 'true'} /> : <ProductDetail slug={page.dataset.productSlug ?? ''} authenticated={page.dataset.authenticated === 'true'} />;
  createRoot(page).render(<QueryClientProvider client={client}>{content}</QueryClientProvider>);
}

function Island({ host, config }: { host: HTMLElement; config: SectionConfig }) {
  useLayoutEffect(() => {
    const display = host.style.display;
    host.hidden = true;
    host.style.display = 'none';
    return () => { host.hidden = false; host.style.display = display; };
  }, [host]);
  return <HomeSection {...config} />;
}
for (const host of document.querySelectorAll<HTMLElement>('[data-home-section]')) {
  const { kind, endpoint, detailBase } = host.dataset;
  if (!kind || !endpoint || !detailBase || !['products', 'posts', 'learning-paths', 'faqs'].includes(kind)) continue;
  const target = document.createElement('div');
  target.className = 'tisa-home';
  host.before(target);
  createRoot(target).render(<QueryClientProvider client={client}><Island host={host} config={{ kind: kind as SectionConfig['kind'], endpoint, detailBase, locale: document.documentElement.lang }} /></QueryClientProvider>);
}
