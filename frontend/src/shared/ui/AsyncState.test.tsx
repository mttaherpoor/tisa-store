import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ActionError, Loading, RetryError } from './AsyncState';
afterEach(cleanup);
it('announces loading and action errors with the appropriate roles', () => {
  render(<><Loading>Loading</Loading><ActionError>Failed</ActionError></>);
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  expect(screen.getByRole('alert')).toHaveTextContent('Failed');
});
it('runs the provided retry action without submitting a surrounding form', () => {
  const retry = vi.fn();
  const submit = vi.fn(event => event.preventDefault());
  render(<form onSubmit={submit}><RetryError message="Offline" retryLabel="Retry" onRetry={retry} /></form>);
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(retry).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
});
