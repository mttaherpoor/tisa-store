import { describe, expect, it } from 'vitest';
import type { InternalAxiosRequestConfig } from 'axios';
import { accountApi } from './account-api';

describe('same-origin CSRF transport', () => {
  it('reads the current CSRF cookie for every mutation', async () => {
    document.cookie = 'csrftoken=first; path=/';
    let token: unknown;
    // Capture the request at the adapter boundary without making a network call.
    const capture = async (config: InternalAxiosRequestConfig) => { token = config.headers.get('X-CSRFToken'); return { data: {}, status: 200, statusText: 'OK', headers: {}, config }; };
    await accountApi.post('/api/v1/cart/', {}, { adapter: capture });
    expect(token).toBe('first');
    document.cookie = 'csrftoken=rotated; path=/';
    await accountApi.patch('/api/v1/me/', {}, { adapter: capture });
    expect(token).toBe('rotated');
  });
});
