from rest_framework import serializers

from config.services.content import clean_rich_text

from .models import Category as ProductCategory, Comment, Product, Wishlist


class ProductCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductCategory
        fields = ("id", "title", "description")

class ProductSerializer(serializers.ModelSerializer):
    original_price = serializers.IntegerField(source="price", read_only=True)
    price = serializers.IntegerField(source="final_price", read_only=True)
    category = ProductCategorySerializer(read_only=True)

    class Meta:
        model = Product
        fields = ("id", "slug", "title", "short_description", "description", "original_price", "discount_percent", "price", "image", "category")


    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['description'] = clean_rich_text(data['description'])
        return data


class WishlistSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(active=True), source='product', write_only=True
    )

    class Meta:
        model = Wishlist
        fields = ('id', 'product', 'product_id')


class ProductCommentSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source='author.public_name', read_only=True)
    body = serializers.CharField(max_length=10000)

    class Meta:
        model = Comment
        fields = ('id', 'author', 'body', 'stars', 'datetime_created', 'active')
        read_only_fields = ('id', 'author', 'datetime_created', 'active')
