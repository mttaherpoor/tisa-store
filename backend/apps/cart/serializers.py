from rest_framework import serializers

from apps.products.models import Product
from apps.products.serializers import ProductSerializer


class CartWriteSerializer(serializers.Serializer):
    product_id = serializers.PrimaryKeyRelatedField(queryset=Product.objects.filter(active=True, inventory__gt=0))
    quantity = serializers.IntegerField(min_value=1, max_value=30, default=1)


class CartItemSerializer(serializers.Serializer):
    product = ProductSerializer()
    quantity = serializers.IntegerField()
    total_price = serializers.IntegerField()


class CartSerializer(serializers.Serializer):
    items = CartItemSerializer(many=True)
    total_price = serializers.IntegerField()
    count = serializers.IntegerField()
