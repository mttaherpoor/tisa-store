import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeControl } from './ThemeControl';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.removeAttribute('lang');
  delete document.documentElement.dataset.bsTheme;
});

it('switches between light and dark with one button and persists the selection', () => {
  document.documentElement.lang = 'fa';
  const { unmount } = render(<ThemeControl />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'light');

  fireEvent.click(screen.getByRole('button', { name: 'تغییر به حالت تیره' }));
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'dark');
  expect(localStorage.getItem('tisa-theme')).toBe('dark');

  unmount();
  render(<ThemeControl />);
  fireEvent.click(screen.getByRole('button', { name: 'تغییر به حالت روشن' }));
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'light');
  expect(localStorage.getItem('tisa-theme')).toBe('light');
});

it('reflects an updated preference from another tab', () => {
  render(<ThemeControl />);
  localStorage.setItem('tisa-theme', 'dark');
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'tisa-theme', storageArea: localStorage })));
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'dark');
});

it('can switch theme when storage is disabled', () => {
  document.documentElement.lang = 'en';
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage disabled'); });
  render(<ThemeControl />);
  fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'dark');
});
