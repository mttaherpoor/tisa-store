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

export function Toast({ item, inactive, depth }: { item: Notification; inactive: boolean; depth: number }) {
  const { id, kind, message, duration } = item;
  const [Icon, color] = variants[kind];

  const [closing, setClosing] = useState(false);
  const paused = inactive;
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

  return <div className="toast-row" data-closing={closing}
    style={depth && !closing ? { gridTemplateRows: "10px", scale: (1 - depth * 0.05) + " 1" } : undefined}>
    <div className="min-h-0 overflow-hidden">
      <div className="toast-card relative flex items-center gap-3 overflow-hidden rounded-2xl border p-3 text-sm shadow-sm"
        data-kind={kind} style={{ borderColor: color + "80", marginTop: depth ? 0 : 8 }}>
        <Icon className="shrink-0" color={color} size={21} aria-hidden="true" />
        <span className="min-w-0 grow overflow-y-auto break-words" role={kind === 'error' ? 'alert' : 'status'}>{message}</span>
        {item.count > 1 && <b className="text-xs" dir="ltr" aria-live="polite">×{item.count}</b>}
        <button className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800" type="button" aria-label={translate('Dismiss notification')} onClick={() => setClosing(true)}>
          <X size={18} aria-hidden="true" />
        </button>
        {duration !== Infinity && <div className="toast-progress" aria-hidden="true"
          style={{ backgroundColor: color, animationDuration: duration + 'ms', animationPlayState: paused ? 'paused' : 'running' }} />}
      </div>
    </div>
  </div>;
}
