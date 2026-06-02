from django.db.models.signals import post_save
from django.contrib.auth.models import User
from django.dispatch import receiver
from social.models import Profile


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """Tự động tạo Profile khi 1 User mới được tạo"""
    if created:
        Profile.objects.create(user=instance)


@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    """Tự động lưu Profile khi User được save"""
    # Đảm bảo profile tồn tại (trường hợp user cũ chưa có profile)
    Profile.objects.get_or_create(user=instance)
