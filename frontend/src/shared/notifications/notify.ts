import { dismiss, dismissAll, enqueue } from './notification-store';
import type { NotificationKind, NotifyOptions } from './types';

function sender(kind: NotificationKind, defaultDuration: number) {
  return (message: string, { duration = defaultDuration }: NotifyOptions = {}) =>
    enqueue({ kind, message, duration });
}

export const notify = {
  success: sender('success', 4000),
  error: sender('error', 8000),
  warning: sender('warning', 6000),
  info: sender('info', 4000),
  dismiss,
  dismissAll,
};

export function notifyServerMessage(text: string, tag: string) {
  const kind = tag.split(/\s+/).find(token => token === 'success' || token === 'error' || token === 'warning');
  notify[kind ?? 'info'](text);
}
