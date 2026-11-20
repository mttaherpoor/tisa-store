import axios from 'axios';
export const accountApi = axios.create({ timeout: 10000, withCredentials: true, headers: { Accept: 'application/json' } });
accountApi.interceptors.request.use(config => {
  if (!['get', 'head', 'options'].includes(config.method ?? 'get')) {
    const token = document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.slice(10);
    if (token) config.headers.set('X-CSRFToken', decodeURIComponent(token));
  }
  return config;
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
    if (error.response?.status === 403) return 'دسترسی مجاز نیست؛ صفحه را تازه کنید یا وارد حساب شوید.';
    return error.response?.data?.error?.message ?? 'عملیات انجام نشد. دوباره تلاش کنید.';
  }
  return 'عملیات انجام نشد. دوباره تلاش کنید.';
}
