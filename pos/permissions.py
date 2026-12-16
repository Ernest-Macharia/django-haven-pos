from rest_framework.permissions import BasePermission


class IsHotelStaff(BasePermission):
    """Only an active staff account attached to a hotel can use the POS API."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and hasattr(user, 'staff_profile')
                    and user.staff_profile.hotel_id)
