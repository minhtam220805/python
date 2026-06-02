from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from social.models import Profile


# ============================================================
# 1. ĐĂNG KÝ TÀI KHOẢN MỚI
# ============================================================
class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(
        required=True,
        validators=[UniqueValidator(queryset=User.objects.all(), message="Email này đã được sử dụng.")]
    )
    password = serializers.CharField(
        write_only=True, required=True, validators=[validate_password],
        style={'input_type': 'password'}
    )
    password2 = serializers.CharField(
        write_only=True, required=True, label="Xác nhận mật khẩu",
        style={'input_type': 'password'}
    )

    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'password2', 'first_name', 'last_name')
        extra_kwargs = {
            'username': {
                'validators': [UniqueValidator(
                    queryset=User.objects.all(),
                    message="Tên đăng nhập này đã tồn tại."
                )]
            }
        }

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Mật khẩu xác nhận không khớp."})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
        )
        # Profile sẽ được tạo tự động qua Signal trong accounts/apps.py
        return user


# ============================================================
# 2. PROFILE CÁ NHÂN
# ============================================================
class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ('avatar_url', 'bio')


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer hiển thị đầy đủ thông tin user + profile (dùng cho /me/)"""
    profile = ProfileSerializer()

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'date_joined', 'profile')
        read_only_fields = ('id', 'username', 'date_joined')

    def update(self, instance, validated_data):
        # Cập nhật thông tin User
        profile_data = validated_data.pop('profile', {})
        instance.first_name = validated_data.get('first_name', instance.first_name)
        instance.last_name = validated_data.get('last_name', instance.last_name)
        instance.email = validated_data.get('email', instance.email)
        instance.save()

        # Cập nhật Profile
        profile = instance.profile
        profile.avatar_url = profile_data.get('avatar_url', profile.avatar_url)
        profile.bio = profile_data.get('bio', profile.bio)
        profile.save()

        return instance


class UserPublicSerializer(serializers.ModelSerializer):
    """Serializer cho profile công khai của user (xem người khác)"""
    profile = ProfileSerializer(read_only=True)
    total_listens = serializers.SerializerMethodField()
    playlist_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'username', 'first_name', 'last_name', 'date_joined', 'profile', 'total_listens', 'playlist_count')

    def get_total_listens(self, obj):
        return obj.listening_history.count()

    def get_playlist_count(self, obj):
        return obj.playlists.count()


# ============================================================
# 3. ĐỔI MẬT KHẨU
# ============================================================
class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True, validators=[validate_password])
    new_password2 = serializers.CharField(required=True, write_only=True)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password2']:
            raise serializers.ValidationError({"new_password": "Mật khẩu mới không khớp."})
        return attrs

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Mật khẩu cũ không đúng.")
        return value

    def save(self, **kwargs):
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save()
        return user


# ============================================================
# 4. JWT CUSTOM — Trả thêm thông tin user khi đăng nhập
# ============================================================
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Ghi đè serializer đăng nhập mặc định của JWT.
    Ngoài access + refresh token, trả thêm thông tin cơ bản của user
    để FE không cần gọi thêm /me/ ngay sau đăng nhập.
    """
    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user

        # Lấy avatar từ profile
        try:
            avatar_url = user.profile.avatar_url
        except Exception:
            avatar_url = None

        data['user'] = {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'is_staff': user.is_staff,
            'avatar_url': avatar_url,
        }
        return data
