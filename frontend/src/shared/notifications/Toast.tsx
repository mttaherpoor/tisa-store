import { useEffect, useRef, useState } from 'react';
import { CircleCheck, CircleX, Info, TriangleAlert, X } from 'lucide-react';
import { translate } from '../i18n';
import { dismiss } from './notification-store';
import type { Notification } from './types';

const variants = {
  success: [CircleCheck, '#16a34a'],
  error: [CircleX, '#ef4444'],
  warning: [TriangleAlert, '#ea580c'],
  info: [Info, '#3b82f6'],
} as const;

export function Toast({ item, inactive }: { item: Notification; inactive: boolean }) {
  const { id, kind, message, duration } = item;
  const [Icon, color] = variants[kind];
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [closing, setClosing] = useState(false);
  const paused = inactive || hover || focus;
  const remaining = useRef(duration);

  useEffect(() => {
    if (closing) {
      const exit = window.setTimeout(() => dismiss(id), 180);
      return () => window.clearTimeout(exit);
    }
    if (paused || duration === Infinity) return;
    const start = performance.now();
    const timer = window.setTimeout(() => setClosing(true), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= performance.now() - start;
    };
  }, [paused, closing, id, duration]);

  return <div className="toast-row" data-closing={closing}>
    <div className="min-h-0 overflow-hidden">
      <div className="toast-card relative mt-2 flex items-center gap-3 overflow-hidden rounded-2xl border p-3 text-sm shadow-sm"
        data-kind={kind} style={{ borderColor: color + '80' }}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setHover(true); }}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}>
        <Icon className="shrink-0" color={color} size={21} aria-hidden="true" />
        <span className="min-w-0 grow overflow-y-auto break-words" role={kind === 'error' ? 'alert' : 'status'}>{message}</span>
        <button className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800" type="button" aria-label={translate('Dismiss notification')} onClick={() => setClosing(true)}>
          <X size={18} aria-hidden="true" />
        </button>
        {duration !== Infinity && <div className="toast-progress" aria-hidden="true"
          style={{ backgroundColor: color, animationDuration: duration + 'ms', animationPlayState: paused ? 'paused' : 'running' }} />}
      </div>
    </div>
  </div>;
}
