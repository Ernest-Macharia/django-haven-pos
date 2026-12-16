from django.urls import path
from . import api

urlpatterns = [
    path('health', api.health),
    path('auth/status', api.auth_status),
    path('auth/setup', api.auth_setup),
    path('auth/register-hotel', api.register_hotel),
    path('auth/login', api.auth_login),
    path('auth/logout', api.auth_logout),
    path('bootstrap', api.bootstrap),
    path('products/list', api.list_products),
    path('stock-movements', api.stock_movements),
    path('migrate', api.import_legacy),
    path('sales', api.create_sale),
    path('sales/<str:reference>/resolve', api.resolve_sale),
    path('products', api.create_product),
    path('products/<int:product_id>', api.update_product),
    path('products/<int:product_id>/delete', api.delete_product),
    path('products/<int:product_id>/stock', api.adjust_stock),
    path('settings', api.save_settings),
    path('staff', api.create_staff),
    path('staff/<int:staff_id>', api.update_staff),
    path('shift', api.update_shift),
]
