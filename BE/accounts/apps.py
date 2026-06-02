from django.apps import AppConfig


class AccountsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'accounts'
    verbose_name = 'Tài khoản'

    def ready(self):
        # Kích hoạt signals để tự động tạo Profile khi User được tạo
        import accounts.signals  # noqa
