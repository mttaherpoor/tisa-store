from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    quantity = serializers.IntegerField(read_only=True)
    title = serializers.CharField(source='product_title', read_only=True)
    slug = serializers.CharField(source='product_slug', read_only=True)

    class Meta:
        model = OrderItem
        fields = ('id', 'product_id', 'title', 'slug', 'quantity', 'price')


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    total_price = serializers.IntegerField(source='get_total_price', read_only=True)

    class Meta:
        model = Order
        fields = ('id', 'is_paid', 'first_name', 'last_name', 'phone_number', 'address', 'order_notes', 'datetime_created', 'items', 'total_price')


class CheckoutSerializer(serializers.ModelSerializer):
    checkout_key = serializers.UUIDField()

    class Meta:
        model = Order
        fields = ('checkout_key', 'first_name', 'last_name', 'phone_number', 'address', 'order_notes')


class FreeEnrollmentSerializer(serializers.Serializer):
    product_ids = serializers.ListField(child=serializers.IntegerField(min_value=1), allow_empty=False)


class PaymentStartSerializer(serializers.Serializer):
    payment_url = serializers.URLField()
