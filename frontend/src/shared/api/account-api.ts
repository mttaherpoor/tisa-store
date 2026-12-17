import { translate } from '../i18n';
import axios from 'axios';
export const accountApi = axios.create({ timeout: 10000, withCredentials: true, headers: { Accept: 'application/json' } });
export const cartCountChanged = 'tisa:cart-count-changed';
accountApi.interceptors.request.use(config => {
  if (!['get', 'head', 'options'].includes(config.method ?? 'get')) {
    const token = document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.slice(10);
    if (token) config.headers.set('X-CSRFToken', decodeURIComponent(token));
  }
  return config;
});
accountApi.interceptors.response.use(response => {
  const { config, data } = response;
  if ((config.method === 'post' || config.method === 'delete') && config.url?.startsWith('/api/v1/cart/') && typeof data?.count === 'number') {
    window.dispatchEvent(new CustomEvent(cartCountChanged, { detail: data.count }));
  }
  return response;
});
export async function allPages<T>(url: string): Promise<T[]> {
  const items: T[] = [];
  let next: string | null = url;
  while (next) {
    const { data }: { data: { results: T[]; next: string | null } } = await accountApi.get(next);
    items.push(...data.results);
    next = data.next;
  }
  return items;
}
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) return translate('Access denied. Refresh the page or sign in.');
    return error.response?.data?.error?.message ?? translate('The operation failed. Please try again.');
  }
  return translate('The operation failed. Please try again.');
}
