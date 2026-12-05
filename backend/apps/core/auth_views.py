from django.middleware.csrf import get_token

from allauth.account.views import (
    ConfirmEmailView,
    EmailVerificationSentView,
    LoginView,
    LogoutView,
    PasswordResetDoneView,
    PasswordResetFromKeyDoneView,
    PasswordResetFromKeyView,
    PasswordResetView,
    SignupView,
)


class ReactLoginView(LoginView):
    template_name = 'react_page.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page='login', react_page_title='ورود به حساب')
        return context



class ReactSignupView(SignupView):
    template_name = 'react_page.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page='signup', react_page_title='ساخت حساب')
        return context


class ReactConfirmEmailView(ConfirmEmailView):
    template_name = 'react_page.html'

    def respond(self, success):
        self.react_confirmation_succeeded = success
        return super().respond(success)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(
            react_page='email-confirm', react_page_title='تأیید ایمیل',
            react_confirmation_key=self.kwargs['key'] if context.get('can_confirm') else '',
            react_confirmation_succeeded=getattr(self, 'react_confirmation_succeeded', False),
        )
        return context


class ReactPasswordResetView(PasswordResetView):
    template_name = 'react_page.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page='password-reset', react_page_title='بازیابی رمز عبور')
        return context


class ReactPasswordResetDoneView(PasswordResetDoneView):
    template_name = 'react_page.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page='password-reset-sent', react_page_title='بازیابی رمز عبور')
        return context


class ReactPasswordResetFromKeyView(PasswordResetFromKeyView):
    template_name = 'react_page.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        form = context.get('form')
        errors = form.errors if form else None
        first_error = next(iter(errors.values()))[0] if errors else ''
        context.update(
            react_page='password-reset-key', react_page_title='رمز عبور جدید',
            react_reset_invalid=bool(context.get('token_fail')),
            react_reset_error=first_error,
            react_csrf_token=get_token(self.request),
        )
        return context


class ReactPasswordResetFromKeyDoneView(PasswordResetFromKeyDoneView):
    template_name = 'react_page.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page='password-reset-complete', react_page_title='رمز عبور تغییر کرد')
        return context


class ReactLogoutView(LogoutView):
    template_name = 'react_page.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page='logout', react_page_title='خروج از حساب')
        return context


class ReactVerificationSentView(EmailVerificationSentView):
    template_name = 'react_page.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page='verification-sent', react_page_title='تأیید ایمیل')
        return context
