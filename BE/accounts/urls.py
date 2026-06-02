from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    # Đăng ký tài khoản mới
    path('register/', views.RegisterView.as_view(), name='auth-register'),

    # Đăng nhập: nhận username + password → trả về access + refresh token + thông tin user
    path('login/', views.CustomLoginView.as_view(), name='auth-login'),

    # Làm mới access token bằng refresh token
    path('token/refresh/', TokenRefreshView.as_view(), name='auth-token-refresh'),

    # Đăng xuất (blacklist refresh token)
    path('logout/', views.LogoutView.as_view(), name='auth-logout'),

    # Xem và cập nhật thông tin cá nhân
    path('me/', views.MeView.as_view(), name='auth-me'),

    # Xóa tài khoản (cần xác nhận bằng mật khẩu)
    path('me/delete/', views.DeleteAccountView.as_view(), name='auth-delete-account'),

    # Xem profile công khai của user khác
    path('users/<int:pk>/', views.UserPublicProfileView.as_view(), name='auth-user-public'),

    # Đổi mật khẩu
    path('change-password/', views.ChangePasswordView.as_view(), name='auth-change-password'),
]
