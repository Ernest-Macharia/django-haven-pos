from django.contrib import admin
from .models import AppState, Hotel, HotelSettings, Product, RegisterShift, Sale, SaleLine, StaffProfile, StockMovement


def is_hotel_admin(request):
    return bool(request.user.is_authenticated and request.user.is_active and hasattr(request.user, 'staff_profile')
                and request.user.staff_profile.role == StaffProfile.Role.ADMINISTRATOR)


class HotelScopedAdmin(admin.ModelAdmin):
    def get_exclude(self, request, obj=None):
        exclude = list(super().get_exclude(request, obj) or [])
        if not request.user.is_superuser and 'hotel' not in exclude:
            exclude.append('hotel')
        return exclude

    def get_queryset(self, request):
        queryset = super().get_queryset(request)
        if request.user.is_superuser:
            return queryset
        if is_hotel_admin(request):
            return queryset.filter(hotel_id=request.user.staff_profile.hotel_id)
        return queryset.none()

    def save_model(self, request, obj, form, change):
        if not request.user.is_superuser:
            obj.hotel_id = request.user.staff_profile.hotel_id
        super().save_model(request, obj, form, change)


@admin.register(Product)
class ProductAdmin(HotelScopedAdmin):
    list_display = ('name', 'category', 'price', 'stock', 'tax_rate', 'active', 'updated_at')
    list_filter = ('category', 'active')
    search_fields = ('name',)
    list_editable = ('price', 'stock', 'tax_rate', 'active')
    readonly_fields = ('created_at', 'updated_at')

    def has_module_permission(self, request):
        return request.user.is_superuser or is_hotel_admin(request)

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser or is_hotel_admin(request)

    def has_add_permission(self, request):
        return request.user.is_superuser or is_hotel_admin(request)

    def has_change_permission(self, request, obj=None):
        return request.user.is_superuser or is_hotel_admin(request)

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser or is_hotel_admin(request)


class SaleLineInline(admin.TabularInline):
    model = SaleLine
    extra = 0
    readonly_fields = tuple(field.name for field in SaleLine._meta.fields)

    def has_add_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Sale)
class SaleAdmin(HotelScopedAdmin):
    list_display = ('reference', 'created_at', 'staff_name', 'payment', 'total', 'status')
    list_filter = ('payment', 'status', 'created_at')
    search_fields = ('reference', 'staff_name')
    readonly_fields = tuple(field.name for field in Sale._meta.fields)
    inlines = [SaleLineInline]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(StockMovement)
class StockMovementAdmin(HotelScopedAdmin):
    list_display = ('created_at', 'product_name', 'kind', 'delta', 'previous_stock', 'new_stock', 'created_by', 'reason')
    list_filter = ('kind', 'created_at')
    search_fields = ('product_name', 'reason', 'created_by__username')
    readonly_fields = tuple(field.name for field in StockMovement._meta.fields)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


class AdministratorOnlyAdmin(HotelScopedAdmin):
    def has_module_permission(self, request):
        return request.user.is_superuser or is_hotel_admin(request)

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser or is_hotel_admin(request)

    def has_add_permission(self, request):
        return request.user.is_superuser or is_hotel_admin(request)

    def has_change_permission(self, request, obj=None):
        return request.user.is_superuser or is_hotel_admin(request)

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser or is_hotel_admin(request)

    def get_readonly_fields(self, request, obj=None):
        readonly = list(super().get_readonly_fields(request, obj) or [])
        if not request.user.is_superuser and self.model is StaffProfile:
            readonly.extend(field for field in ('user', 'hotel', 'permissions') if field not in readonly)
        return readonly

    def has_add_permission(self, request):
        if self.model is StaffProfile and not request.user.is_superuser:
            return False
        return request.user.is_superuser or is_hotel_admin(request)

    def has_delete_permission(self, request, obj=None):
        if self.model is StaffProfile and not request.user.is_superuser:
            return False
        return request.user.is_superuser or is_hotel_admin(request)


admin.site.register(StaffProfile, AdministratorOnlyAdmin)
admin.site.register(HotelSettings, AdministratorOnlyAdmin)
admin.site.register(RegisterShift, AdministratorOnlyAdmin)
class PlatformAdmin(admin.ModelAdmin):
    def has_module_permission(self, request):
        return request.user.is_superuser

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser

    has_add_permission = has_view_permission
    has_change_permission = has_view_permission
    has_delete_permission = has_view_permission


admin.site.register(AppState, PlatformAdmin)


@admin.register(Hotel)
class HotelAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'created_at')
    search_fields = ('name', 'code')

    def has_module_permission(self, request):
        return request.user.is_superuser
