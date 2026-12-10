import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeControl } from './ThemeControl';

function mockSystemScheme(initialDark: boolean) {
  const media = new EventTarget();
  const query = Object.assign(media, { matches: initialDark });
  vi.stubGlobal('matchMedia', () => query);
  return (dark: boolean) => {
    query.matches = dark;
    act(() => media.dispatchEvent(new Event('change')));
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.bsTheme;
});

it('preserves explicit choices and can return to the changing system scheme', () => {
  const setSystem = mockSystemScheme(true);
  const { unmount } = render(<ThemeControl persian />);
  expect(screen.getByRole('button', { name: 'سیستم' })).toHaveAttribute('aria-pressed', 'true');
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'dark');

  fireEvent.click(screen.getByRole('button', { name: 'روشن' }));
  setSystem(false);
  setSystem(true);
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'light');
  unmount();
  render(<ThemeControl persian />);
  expect(screen.getByRole('button', { name: 'روشن' })).toHaveAttribute('aria-pressed', 'true');

  fireEvent.click(screen.getByRole('button', { name: 'سیستم' }));
  expect(localStorage.getItem('tisa-theme')).toBeNull();
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'dark');
  setSystem(false);
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'light');
});

it('can switch theme when storage is disabled', () => {
  mockSystemScheme(false);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage disabled'); });
  render(<ThemeControl persian={false} />);
  fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
  expect(document.documentElement).toHaveAttribute('data-bs-theme', 'dark');
});
