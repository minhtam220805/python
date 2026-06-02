from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404

from .serializers import (
    RegisterSerializer,
    UserProfileSerializer,
    UserPublicSerializer,
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
)


# ============================================================
# 1. ĐĂNG KÝ TÀI KHOẢN MỚI
# POST /api/auth/register/
# ============================================================
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Tự động cấp token ngay sau khi đăng ký thành công
        refresh = RefreshToken.for_user(user)
        return Response({
            "message": "Đăng ký thành công!",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            },
            "tokens": {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            }
        }, status=status.HTTP_201_CREATED)


# ============================================================
# 2. ĐĂNG NHẬP (JWT tùy chỉnh — trả kèm thông tin user)
# POST /api/auth/login/
# ============================================================
class CustomLoginView(TokenObtainPairView):
    """
    Ghi đè view đăng nhập để dùng serializer tùy chỉnh.
    Response trả về: access token, refresh token + thông tin user cơ bản.
    """
    serializer_class = CustomTokenObtainPairSerializer


# ============================================================
# 3. ĐĂNG XUẤT (Blacklist Refresh Token)
# POST /api/auth/logout/
# ============================================================
class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            if not refresh_token:
                return Response(
                    {"error": "Cần cung cấp refresh token."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({"message": "Đăng xuất thành công."}, status=status.HTTP_200_OK)
        except TokenError:
            return Response({"error": "Token không hợp lệ hoặc đã hết hạn."}, status=status.HTTP_400_BAD_REQUEST)


# ============================================================
# 4. XEM & CẬP NHẬT PROFILE CÁ NHÂN
# GET, PUT /api/auth/me/
# ============================================================
class MeView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True  # Cho phép cập nhật từng phần (PATCH-style)
        return super().update(request, *args, **kwargs)


# ============================================================
# 5. XÓA TÀI KHOẢN
# DELETE /api/auth/me/delete/
# ============================================================
class DeleteAccountView(APIView):
    """
    Cho phép user tự xóa tài khoản của mình.
    Cần cung cấp password để xác nhận.
    Body: { "password": "<mật khẩu hiện tại>" }
    """
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        password = request.data.get("password")
        if not password:
            return Response(
                {"error": "Vui lòng cung cấp mật khẩu để xác nhận xóa tài khoản."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not request.user.check_password(password):
            return Response(
                {"error": "Mật khẩu không đúng."},
                status=status.HTTP_400_BAD_REQUEST
            )

        username = request.user.username
        request.user.delete()
        return Response(
            {"message": f"Tài khoản '{username}' đã được xóa vĩnh viễn."},
            status=status.HTTP_200_OK
        )


# ============================================================
# 6. XEM PROFILE CÔNG KHAI CỦA USER KHÁC
# GET /api/auth/users/<id>/
# ============================================================
class UserPublicProfileView(generics.RetrieveAPIView):
    """
    Xem profile công khai của một user bất kỳ theo ID.
    Không cần đăng nhập.
    """
    queryset = User.objects.filter(is_active=True).select_related('profile')
    serializer_class = UserPublicSerializer
    permission_classes = [permissions.AllowAny]


# ============================================================
# 7. ĐỔI MẬT KHẨU
# POST /api/auth/change-password/
# ============================================================
class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response({"message": "Đổi mật khẩu thành công."}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
