from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from django.conf import settings
from django.contrib.auth import login, logout
from django.core.exceptions import ValidationError
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt, csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

import json
import secrets

from . import telegram
from .validators import normalize_mobile


@require_GET
@never_cache
@ensure_csrf_cookie
def login_page(request):
    return render(request, 'react_page.html', {'react_page': 'login', 'react_page_title': 'ورود با تلگرام'})


@require_GET
@never_cache
@ensure_csrf_cookie
def logout_page(request):
    return render(request, 'react_page.html', {'react_page': 'logout', 'react_page_title': 'خروج از حساب'})


class MobileRequest(serializers.Serializer):
    mobile = serializers.CharField(max_length=40)


class VerifyRequest(MobileRequest):
    code = serializers.RegexField(r'\A[0-9]{6}\Z')


class LinkResponse(serializers.Serializer):
    link = serializers.URLField()


def browser_post(view):
    return api_view(['POST'])(permission_classes([AllowAny])(csrf_protect(never_cache(view))))


def handle(request, action):
    serializer = (VerifyRequest if action == 'verify' else MobileRequest)(data=request.data)
    if not serializer.is_valid():
        return Response({'detail': 'شماره موبایل یا کد ورود نامعتبر است.'}, status=400)
    try:
        mobile = normalize_mobile(serializer.validated_data['mobile'])
    except ValidationError:
        return Response({'detail': 'شماره موبایل و پیش‌شماره کشور را درست وارد کنید.'}, status=400)
    if not (telegram.allowed(action + ':ip', request.META.get('REMOTE_ADDR', ''), 100)
            and telegram.allowed(action + ':mobile', mobile, {'link': 5, 'code': 3, 'verify': 20}[action])):
        return Response({'detail': 'درخواست بیش از حد مجاز است. چند دقیقه دیگر تلاش کنید.'}, status=429)
    if action == 'link':
        if not settings.TELEGRAM_BOT_USERNAME:
            return Response({'detail': 'ربات تنظیم نشده است.'}, status=503)
        return Response({'link': telegram.new_link(mobile)})
    if action == 'code':
        try:
            if not telegram.issue_code(mobile):
                return Response({'detail': 'ابتدا شماره موبایل را به ربات تلگرام متصل کنید.'}, status=400)
        except telegram.DeliveryError:
            return Response({'detail': 'ارسال پیام تلگرام ممکن نشد. دوباره تلاش کنید.'}, status=503)
        return Response(status=204)
    user = telegram.consume(mobile, serializer.validated_data['code'])
    if user is None:
        return Response({'detail': 'کد ورود اشتباه یا منقضی شده است.'}, status=400)
    login(request, user)
    return Response(status=204)


@extend_schema(request=MobileRequest, responses=LinkResponse)
@browser_post
def create_link(request):
    return handle(request, 'link')


@extend_schema(request=MobileRequest, responses={204: None})
@browser_post
def send_code(request):
    return handle(request, 'code')


@extend_schema(request=VerifyRequest, responses={204: None})
@browser_post
def verify_code(request):
    return handle(request, 'verify')


@extend_schema(request=None, responses={204: None})
@browser_post
def end_session(request):
    logout(request)
    return Response(status=204)


@csrf_exempt
@require_POST
def webhook(request):
    secret = settings.TELEGRAM_WEBHOOK_SECRET
    supplied = request.headers.get('X-Telegram-Bot-Api-Secret-Token', '')
    if not secret or not secrets.compare_digest(secret.encode(), supplied.encode()):
        return JsonResponse({'ok': False}, status=403)
    try:
        update = json.loads(request.body)
    except (ValueError, UnicodeError):
        return JsonResponse({'ok': False}, status=400)
    if isinstance(update, dict) and isinstance(update.get('message'), dict):
        try:
            telegram.handle_message(update['message'])
        except telegram.DeliveryError:
            return JsonResponse({'ok': False}, status=503)
    return JsonResponse({'ok': True})
