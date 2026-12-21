import { useEffect, useState } from 'react';
import { notifyServerMessage } from '../shared/notifications';
import { accountApi } from '../shared/api/account-api';
import { SiteHeader } from './SiteChrome';

type HomeContext = {
  accountName?: string;
  accountImage?: string;
  cartCount: number;
  freeResources: string;
  messages: { text: string; tag: string }[];
};

export function HomeChrome({ host }: { host: HTMLElement }) {
  const [context, setContext] = useState<HomeContext>();

  useEffect(() => {
    const request = new AbortController();
    void accountApi.get<HomeContext>('/api/v1/home-context/', { signal: request.signal })
      .then(({ data }) => {
        if (request.signal.aborted) return;
        setContext(data);
        data.messages.forEach(({ text, tag }) => notifyServerMessage(text, tag));
      }, () => { /* Keep navigation available when the API fails. */ });
    return () => request.abort();
  }, []);

  return <SiteHeader host={host} context={context} />;
}
