import type { ReactElement } from 'react';
import { HomePage } from '../features/pages/HomePage';
import { AboutPage } from '../features/pages/AboutPage';
import { ContactPage } from '../features/pages/ContactPage';
import { ProfilePage } from '../features/account/ProfilePage';
import { LoginPage } from '../features/account/LoginPage';
import { LogoutPage } from '../features/account/LogoutPage';
import { CartPage } from '../features/cart/CartPage';
import { PurchasedFilesPage } from '../features/checkout/PurchasedFilesPage';
import { CheckoutPage } from '../features/checkout/CheckoutPage';
import { ProductCatalog } from '../features/products/ProductCatalog';
import { ProductDetail } from '../features/products/ProductDetail';
import { LearningPathList, LearningPathDetail } from '../features/learning/LearningPaths';
import { BlogList } from '../features/blog/BlogList';
import { BlogDetail } from '../features/blog/BlogDetail';
import { PostEditor } from '../features/blog/PostEditor';
import { PostDelete } from '../features/blog/PostDelete';
import { CategoryCreate } from '../features/blog/CategoryCreate';

const pages: Readonly<Record<string, (data: DOMStringMap) => ReactElement | null>> = {
  home: () => <HomePage />,
  about: () => <AboutPage />,
  contact: () => <ContactPage />,
  'blog-editor': () => <PostEditor />,
  'blog-category-create': () => <CategoryCreate />,
  'blog-delete': data => <PostDelete
    title={data.deleteTitle ?? ''}
    returnUrl={data.deleteUrl ?? '/blog/'}
    csrfToken={data.csrfToken ?? ''}
  />,
  'blog-detail': data => data.blogSlug ? <BlogDetail
    slug={data.blogSlug}
    author={data.blogAuthor ?? ''}
    pdf={data.blogPdf ?? ''}
    pdfName={data.blogPdfName ?? ''}
    staff={data.staff === 'true'}
    authenticated={data.authenticated === 'true'}
  /> : null,
  'blog-list': data => <BlogList staff={data.staff === 'true'} />,
  'purchased-files': () => <PurchasedFilesPage />,
  cart: data => <CartPage authenticated={data.authenticated === 'true'} />,
  checkout: () => <CheckoutPage />,
  products: () => <ProductCatalog />,
  'product-detail': data => data.productSlug
    ? <ProductDetail slug={data.productSlug} canReview={data.canReview === 'true'} authenticated={data.authenticated === 'true'} />
    : null,
  'learning-paths': () => <LearningPathList />,
  'learning-path-detail': data => data.learningSlug ? <LearningPathDetail slug={data.learningSlug} /> : null,
  profile: () => <ProfilePage />,
  login: () => <LoginPage />,
  logout: () => <LogoutPage />,
};

export function resolvePage(data: DOMStringMap): ReactElement | null {
  const name = data.page;
  return name && Object.hasOwn(pages, name) ? pages[name](data) : null;
}
