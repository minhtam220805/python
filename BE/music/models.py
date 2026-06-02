from django.db import models


class Genre(models.Model):
    name = models.CharField(max_length=100, unique=True, verbose_name="Tên thể loại")

    class Meta:
        db_table = 'music_genre'
        verbose_name = "Thể loại"
        verbose_name_plural = "Danh sách Thể loại"

    def __str__(self):
        return self.name


class Song(models.Model):
    title = models.CharField(max_length=200, verbose_name="Tên bài hát")
    artist = models.CharField(max_length=200, verbose_name="Ca sĩ")

    # ── File upload thật (ưu tiên dùng) ────────────────────────────
    audio_file = models.FileField(
        upload_to='songs/audio/',
        blank=True,
        null=True,
        verbose_name="File nhạc (upload .mp3/.wav)",
        help_text="Upload file nhạc trực tiếp từ máy tính"
    )
    cover_image = models.ImageField(
        upload_to='songs/covers/',
        blank=True,
        null=True,
        verbose_name="Ảnh bìa (upload)",
        help_text="Upload ảnh bìa trực tiếp từ máy tính"
    )

    # ── URL dự phòng (vẫn giữ để tương thích ngược) ────────────────
    audio_file_url = models.URLField(
        max_length=500,
        blank=True,
        null=True,
        verbose_name="Hoặc: Link nhạc ngoài (URL)",
        help_text="Dùng khi nhạc host trên cloud (Cloudinary, S3…). Nếu đã upload file thì bỏ trống."
    )
    cover_image_url = models.URLField(
        max_length=500,
        blank=True,
        null=True,
        verbose_name="Hoặc: Link ảnh bìa ngoài (URL)",
        help_text="Dùng khi ảnh host trên cloud. Nếu đã upload file thì bỏ trống."
    )

    # Lời nhạc định dạng LRC để hiển thị chữ chạy theo nhạc
    lyrics = models.TextField(
        blank=True,
        null=True,
        verbose_name="Lời bài hát (LRC)",
        help_text="Định dạng: [00:15.20] Câu hát đầu tiên"
    )

    # Quan hệ Nhiều - Nhiều: 1 bài hát thuộc nhiều thể loại
    genres = models.ManyToManyField(Genre, related_name='songs', verbose_name="Các thể loại")

    total_listens = models.PositiveIntegerField(default=0, verbose_name="Tổng lượt nghe")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Ngày đăng")

    class Meta:
        db_table = 'music_song'
        verbose_name = "Bài hát"
        verbose_name_plural = "Danh sách Bài hát"

    def __str__(self):
        return f"{self.title} - {self.artist}"

    # ── Helpers: trả về URL thực tế để API và FE dùng ──────────────
    def get_audio_url(self, request=None):
        """Ưu tiên file upload; fallback về URL ngoài."""
        if self.audio_file:
            if request:
                return request.build_absolute_uri(self.audio_file.url)
            return self.audio_file.url
        return self.audio_file_url or ''

    def get_cover_url(self, request=None):
        """Ưu tiên ảnh upload; fallback về URL ngoài."""
        if self.cover_image:
            if request:
                return request.build_absolute_uri(self.cover_image.url)
            return self.cover_image.url
        return self.cover_image_url or ''