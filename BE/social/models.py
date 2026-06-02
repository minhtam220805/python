from django.db import models
from django.contrib.auth.models import User # Gọi bảng tài khoản có sẵn của Django
from music.models import Song # Gọi bảng Song từ app music sang để làm khóa ngoại

# 1. PROFILE CÁ NHÂN (Mở rộng thông tin từ tài khoản User)
class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    avatar_url = models.URLField(max_length=500, blank=True, null=True, verbose_name="Ảnh đại diện")
    bio = models.TextField(blank=True, null=True, verbose_name="Tiểu sử")

    class Meta:
        db_table = 'user_profile'
        verbose_name = "Hồ sơ cá nhân"
        verbose_name_plural = "Danh sách Hồ sơ"

    def __str__(self):
        return f"Hồ sơ của {self.user.username}"


# 2. BÌNH LUẬN BÀI HÁT
class Comment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='comments')
    song = models.ForeignKey(Song, on_delete=models.CASCADE, related_name='comments')
    content = models.TextField(verbose_name="Nội dung bình luận")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Thời gian tạo")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Thời gian cập nhật")

    class Meta:
        db_table = 'social_comment'
        ordering = ['-created_at'] # Bình luận mới nhất xếp lên đầu
        verbose_name = "Bình luận"
        verbose_name_plural = "Danh sách Bình luận"

    def __str__(self):
        return f"{self.user.username} bình luận bài {self.song.title}"


# 3. DANH SÁCH YÊU THÍCH (Nút thả tim bài hát)
class Favorite(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='favorites')
    song = models.ForeignKey(Song, on_delete=models.CASCADE, related_name='favorites')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'social_favorite'
        unique_together = ('user', 'song') # Đảm bảo 1 user không thể bấm thích 1 bài nhiều lần
        verbose_name = "Yêu thích"
        verbose_name_plural = "Danh sách Yêu thích"

    def __str__(self):
        return f"{self.user.username} thích {self.song.title}"


# 4. PLAYLIST CÁ NHÂN TỰ TẠO
class Playlist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='playlists')
    name = models.CharField(max_length=150, verbose_name="Tên Playlist")
    description = models.TextField(blank=True, null=True, verbose_name="Mô tả Playlist")
    is_public = models.BooleanField(default=True, verbose_name="Công khai")
    # Quan hệ Nhiều - Nhiều: 1 playlist có nhiều bài hát, 1 bài hát nằm trong nhiều playlist
    songs = models.ManyToManyField(Song, blank=True, related_name='playlists', verbose_name="Các bài hát")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Ngày tạo")

    class Meta:
        db_table = 'social_playlist'
        verbose_name = "Playlist"
        verbose_name_plural = "Danh sách Playlist"

    def __str__(self):
        return f"Playlist '{self.name}' của {self.user.username}"


# 5. LỊCH SỬ NGHE NHẠC (Dữ liệu quan trọng nhất để AI phân tích thói quen và đề xuất)
class ListeningHistory(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='listening_history')
    song = models.ForeignKey(Song, on_delete=models.CASCADE, related_name='listening_history')
    listened_at = models.DateTimeField(auto_now_add=True, verbose_name="Thời điểm nghe")

    class Meta:
        db_table = 'social_history'
        ordering = ['-listened_at'] # Bài vừa nghe xong xếp lên đầu tiên

    def __str__(self):
        return f"{self.user.username} đã nghe {self.song.title} lúc {self.listened_at}"