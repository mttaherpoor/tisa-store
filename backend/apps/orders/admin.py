from django.contrib import admin

from typing import ClassVar

from jalali_date.admin import ModelAdminJalaliMixin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    fields: ClassVar = ['order', 'product', 'quantity', 'price', ]
    extra = 1


@admin.register(Order)
class OrderAdmin(ModelAdminJalaliMixin, admin.ModelAdmin):
    list_display: ClassVar = ['user', 'first_name', 'last_name', 'datetime_created', 'is_paid', ]

    inlines: ClassVar = [
        OrderItemInline,
    ]


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display: ClassVar = ['order', 'product', 'quantity', 'price', ]
