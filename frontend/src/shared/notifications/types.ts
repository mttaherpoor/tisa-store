export type NotificationKind = 'success' | 'error' | 'warning' | 'info';
export type NotifyOptions = { duration?: number };
export type Notification = {
  id: number;
  count: number;
  kind: NotificationKind;
  message: string;
  duration: number;
};
