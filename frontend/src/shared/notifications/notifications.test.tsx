import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { notify, notifyServerMessage, ToastViewport } from './index';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => {
  cleanup();
  notify.dismissAll();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function tick(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

it('drains ten notifications in order, deduplicating queued and visible messages', () => {
  const ids = Array.from({ length: 10 }, (_, i) => notify.info(String(i)));
  expect(notify.info('0')).toBe(ids[0]);
  expect(notify.info('9')).toBe(ids[9]);
  render(<ToastViewport />);
  for (let i = 0; i < ids.length; i++) {
    expect(screen.getAllByRole('status').map(node => node.textContent))
      .toEqual(ids.slice(i, i + 3).map((_, j) => String(i + j)));
    act(() => notify.dismiss(ids[i]));
  }
  expect(screen.queryByRole('status')).toBeNull();
});

it('starts timers on display, supports manual dismissal and clears the queue', () => {
  for (const message of ['one', 'two', 'three']) notify.info(message, { duration: Infinity });
  notify.warning('timed', { duration: 500 });
  render(<ToastViewport />);
  tick(60000);
  expect(screen.getAllByRole('status')).toHaveLength(3);
  fireEvent.click(screen.getAllByRole('button')[1]);
  tick(180);
  expect(screen.getByText('timed')).toBeVisible();
  tick(500);
  tick(180);
  expect(screen.queryByText('timed')).toBeNull();
  act(() => { notify.info('four'); notify.info('five'); notify.dismissAll(); });
  expect(screen.queryByRole('status')).toBeNull();
});

it('resumes only after both focus and tab visibility allow it', () => {
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  notify.success('saved');
  render(<ToastViewport />);
  tick(3000);
  const close = screen.getByRole('button');
  fireEvent.focus(close);
  tick(5000);
  hidden.mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  fireEvent.blur(close);
  tick(5000);
  hidden.mockReturnValue(false);
  fireEvent(document, new Event('visibilitychange'));
  tick(999);
  expect(screen.getByRole('status')).toBeVisible();
  tick(1);
  tick(180);
  expect(screen.queryByRole('status')).toBeNull();
});

it('maps server tags and renders untrusted messages as plain text', () => {
  notifyServerMessage('<b>warning</b>', 'custom warning');
  notifyServerMessage('hello', 'debug');
  notifyServerMessage('failed', 'error');
  render(<ToastViewport />);
  expect(screen.getByText('<b>warning</b>').parentElement).toHaveAttribute('data-kind', 'warning');
  expect(screen.getByText('hello').parentElement).toHaveAttribute('data-kind', 'info');
  tick(4000);
  tick(180);
  expect(screen.queryByText('hello')).toBeNull();
  tick(1820);
  tick(180);
  expect(screen.queryByRole('status')).toBeNull();
  tick(60000);
  expect(screen.getByRole('alert')).toHaveTextContent('failed');
  fireEvent.click(screen.getByRole('button'));
  tick(180);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('counts repeats and gives long text more time', () => {
  notify.info('short');
  notify.info('short');
  notify.info('a'.repeat(100));
  render(<ToastViewport />);
  expect(screen.getByText('×2')).toBeVisible();
  tick(4000);
  tick(180);
  expect(screen.getByRole('status')).toHaveTextContent('a'.repeat(100));
  tick(3820);
  tick(180);
  expect(screen.queryByRole('status')).toBeNull();
});
