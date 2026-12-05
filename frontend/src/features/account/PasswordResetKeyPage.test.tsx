import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PasswordResetKeyPage } from './PasswordResetKeyPage';
afterEach(cleanup);
it('shows invalid links without offering a password form', () => {
  render(<PasswordResetKeyPage invalid error="" csrfToken="" />);
  expect(screen.getByRole('alert')).toHaveTextContent('نامعتبر');
  expect(screen.queryByRole('button', { name: 'ذخیره رمز' })).not.toBeInTheDocument();
});
it('includes the CSRF token and prevents mismatched passwords from submitting', () => {
  render(<PasswordResetKeyPage invalid={false} error="" csrfToken="csrf-token" />);
  const form = screen.getByRole('button', { name: 'ذخیره رمز' }).closest('form')!;
  expect(form.querySelector('input[name="csrfmiddlewaretoken"]')).toHaveValue('csrf-token');
  fireEvent.change(screen.getByLabelText('رمز عبور جدید'), { target: { value: 'password-a' } });
  fireEvent.change(screen.getByLabelText('تکرار رمز عبور'), { target: { value: 'password-b' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره رمز' }));
  expect(screen.getByRole('alert')).toHaveTextContent('یکسان نیستند');
});
