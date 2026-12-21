import { useSyncExternalStore } from 'react';
import { snapshot, subscribe } from './notification-store';
import { Toast } from './Toast';
import { translate } from '../i18n';

function hidden() {
  return document.hidden;
}

function watchVisibility(update: () => void) {
  document.addEventListener('visibilitychange', update);
  return () => document.removeEventListener('visibilitychange', update);
}

export function ToastViewport() {
  const items = useSyncExternalStore(subscribe, snapshot);
  const inactive = useSyncExternalStore(watchVisibility, hidden);
  return <section className="toast-stack" aria-label={translate('Notifications')}>
    {items.map(item => <Toast key={item.id} item={item} inactive={inactive} />)}
  </section>;
}
