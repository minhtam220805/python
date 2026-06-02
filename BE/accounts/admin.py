from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.models import User
from social.models import Profile


# ==============================================================
# INLINE: Hiển thị Profile ngay trong trang chỉnh sửa User
# ==============================================================
class ProfileInline(admin.StackedInline):
    model = Profile
    can_delete = False
    verbose_name_plural = "Hồ sơ cá nhân"
    fields = ('avatar_url', 'bio')
    extra = 0


# ==============================================================
# USER ADMIN TÙY CHỈNH
# ==============================================================
class CustomUserAdmin(UserAdmin):
    inlines = [ProfileInline]

    # Các cột hiển thị trong danh sách user
    list_display = (
        'username', 'email', 'first_name', 'last_name',
        'is_staff', 'is_active', 'date_joined', 'get_listen_count'
    )

    # Các cột có thể click để vào trang chi tiết
    list_display_links = ('username', 'email')

    # Bộ lọc bên phải
    list_filter = ('is_staff', 'is_superuser', 'is_active', 'date_joined')

    # Tìm kiếm theo các trường
    search_fields = ('username', 'email', 'first_name', 'last_name')

    # Sắp xếp theo ngày tham gia mới nhất
    ordering = ('-date_joined',)

    # Phân trang theo ngày
    date_hierarchy = 'date_joined'

    # Hiển thị số lượt nghe của user
    @admin.display(description='Tổng lượt nghe')
    def get_listen_count(self, obj):
        return obj.listening_history.count()

    # Actions hàng loạt
    actions = ['activate_users', 'deactivate_users']

    @admin.action(description='Kích hoạt các tài khoản đã chọn')
    def activate_users(self, request, queryset):
        updated = queryset.update(is_active=True)
        self.message_user(request, f'Đã kích hoạt {updated} tài khoản.')

    @admin.action(description='Vô hiệu hoá các tài khoản đã chọn')
    def deactivate_users(self, request, queryset):
        updated = queryset.exclude(is_superuser=True).update(is_active=False)
        self.message_user(request, f'Đã vô hiệu hoá {updated} tài khoản.')


# Huỷ đăng ký User mặc định → đăng ký lại với admin tùy chỉnh
admin.site.unregister(User)
admin.site.register(User, CustomUserAdmin)
