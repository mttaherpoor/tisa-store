import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { accountApi } from '../shared/api/account-api';
import { SiteHeader } from './SiteChrome';

type HomeContext = {
  accountName?: string;
  accountImage?: string;
  cartCount: number;
  freeResources: string;
  messages: { text: string; tag: string }[];
};

export function HomeChrome({ host, notices }: { host: HTMLElement; notices: HTMLElement }) {
  const [context, setContext] = useState<HomeContext>();

  useEffect(() => {
    const request = new AbortController();
    void accountApi.get<HomeContext>('/api/v1/home-context/', { signal: request.signal })
      .then(({ data }) => setContext(data), () => { /* Keep navigation available when the API fails. */ });
    return () => request.abort();
  }, []);

  return <>
    <SiteHeader host={host} context={context} />
    {!!context?.messages.length && createPortal(<div className="site-container mt-3">
      {context.messages.map(({ text, tag }, index) => <div key={index} className={`notice notice-${tag}`} role="alert">{text}</div>)}
    </div>, notices)}
  </>;
}
