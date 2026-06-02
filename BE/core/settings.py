"""
Django settings for core project.
"""

from pathlib import Path
from datetime import timedelta

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = 'django-insecure-!73h8h+z8(u2i9gk%@^f2s$m#=h8(4r3m+mfe+9x-7@(cuc!uq'

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = True

ALLOWED_HOSTS = []

# Application definition
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    
    # 1. Các thư viện dùng để làm API và kết nối React
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',  # Cho phép blacklist token khi logout
    'corsheaders',
    
    # 2. Khai báo các App
    'accounts',
    'music',
    'social',
    'admin_api',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    
    # Thêm CorsMiddleware vào ĐÂY (trên CommonMiddleware) để cho phép React gọi API
    'corsheaders.middleware.CorsMiddleware', 
    
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'core.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'core.wsgi.application'

# Database
# ĐÃ XÓA SQLITE3 VÀ CHỈ GIỮ LẠI MYSQL
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': 'spotify_db',                       # Tên database bạn vừa tạo 
        'USER': 'root',                             # Username mặc định của MySQL 
        'PASSWORD': '',                             # Mật khẩu MySQL (Nếu dùng XAMPP thì để trống '')
        'HOST': '127.0.0.1',                        # Máy chủ chạy MySQL cục bộ
        'PORT': '3306',                             # Cổng mặc định của MySQL
        'OPTIONS': {
            'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
        },
        # Bypass version check cho MariaDB cũ (XAMPP thường dùng MariaDB 10.4)
        'TEST': {
            'CHARSET': 'utf8mb4',
            'COLLATION': 'utf8mb4_unicode_ci',
        }
    }
}

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = 'static/'

# Media files (upload ảnh, nhạc nếu cần)
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# --- CẤU HÌNH BỔ SUNG CHO REACT FRONTEND ---
# Cho phép tất cả các cổng (như localhost:5173 của Vite React) truy cập API mà không bị chặn
CORS_ALLOW_ALL_ORIGINS = True

# --- CẤU HÌNH DJANGO REST FRAMEWORK ---
REST_FRAMEWORK = {
    # Dùng JWT làm phương thức xác thực mặc định
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    # Mặc định: Cho phép mọi người đọc, nhưng phải đăng nhập để ghi
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    # Phân trang: Mỗi trang 20 bài hát
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
}

# --- CẤU HÌNH JWT TOKEN ---
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(hours=1),    # Access token hết hạn sau 1 giờ
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),     # Refresh token hết hạn sau 7 ngày
    'ROTATE_REFRESH_TOKENS': True,                   # Cấp token mới sau mỗi lần refresh
    'BLACKLIST_AFTER_ROTATION': True,                # Blacklist token cũ sau khi rotate
    'UPDATE_LAST_LOGIN': True,                       # Cập nhật lần đăng nhập cuối
    'AUTH_HEADER_TYPES': ('Bearer',),                # Dùng: Authorization: Bearer <token>
    'TOKEN_OBTAIN_SERIALIZER': 'rest_framework_simplejwt.serializers.TokenObtainPairSerializer',
}