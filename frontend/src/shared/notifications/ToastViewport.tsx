import { useState, useSyncExternalStore } from 'react';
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
  return items.length ? <Stack items={items} /> : null;
}

function Stack({ items }: { items: ReturnType<typeof snapshot> }) {
  const inactive = useSyncExternalStore(watchVisibility, hidden);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const expanded = hover || focus;
  return <section className="toast-stack" aria-label={translate('Notifications')}
    data-expanded={expanded} tabIndex={items.length > 1 ? 0 : undefined}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHover(true); }}
    onPointerLeave={() => setHover(false)}
    onPointerDown={event => {
      if (event.pointerType === 'touch' && items.length > 1 && !(event.target as Element).closest('button')) {
        event.currentTarget.focus({ preventScroll: true });
      }
    }}
    onFocus={() => setFocus(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false); }}>
    {items.map((item, index) => <Toast key={item.id + "-" + item.count} depth={expanded ? 0 : items.length - index - 1} item={item} inactive={inactive || expanded} />)}
  </section>;
}
