from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # Trang quản trị Django Admin (giao diện có sẵn của Django)
    path('admin/', admin.site.urls),

    # API Đăng ký / Đăng nhập / Profile
    path('api/auth/', include('accounts.urls')),

    # API Nhạc: bài hát, thể loại, tìm kiếm, đề xuất
    path('api/music/', include('music.urls')),

    # API Social: bình luận, yêu thích, playlist, lịch sử nghe
    path('api/social/', include('social.urls')),

    # API Admin tùy chỉnh: dashboard, quản lý user/bài hát/bình luận (yêu cầu is_staff)
    path('api/admin/', include('admin_api.urls')),
]

# Phục vụ file media khi đang chạy development (DEBUG=True)
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
