import type { Notification } from './types';

const listeners = new Set<() => void>();
let queue: Notification[] = [];
let visible: Notification[] = [];
let nextId = 0;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const snapshot = () => visible;

function publish() {
  visible = queue.slice(0, 3);
  listeners.forEach(listener => listener());
}

export function enqueue(item: Omit<Notification, 'id' | 'count'>) {
  const match = queue.find(entry => entry.kind === item.kind && entry.message === item.message);
  if (match) {
    queue[queue.indexOf(match)] = { ...match, count: match.count + 1 };
    publish();
    return match.id;
  }
  const id = ++nextId;
  queue.push({ ...item, id, count: 1 });
  publish();
  return id;
}

export function dismiss(id: number) {
  queue = queue.filter(entry => entry.id !== id);
  publish();
}

export function dismissAll() {
  queue = [];
  publish();
}
