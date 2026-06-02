from django.contrib import admin
from django.utils.html import format_html
from .models import Genre, Song


# ============================================================
# GENRE ADMIN
# ============================================================
@admin.register(Genre)
class GenreAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'get_song_count')
    search_fields = ('name',)
    ordering = ('name',)

    @admin.display(description='Số bài hát')
    def get_song_count(self, obj):
        return obj.songs.count()


# ============================================================
# SONG ADMIN — hỗ trợ upload file nhạc + ảnh bìa trực tiếp
# ============================================================
@admin.register(Song)
class SongAdmin(admin.ModelAdmin):
    list_display = (
        'title', 'artist', 'get_genres_display',
        'get_cover_preview', 'get_audio_status',
        'total_listens', 'created_at'
    )

    list_display_links = ('title', 'artist')
    search_fields = ('title', 'artist')
    list_filter = ('genres', 'created_at')
    date_hierarchy = 'created_at'
    filter_horizontal = ('genres',)
    readonly_fields = ('total_listens', 'created_at', 'get_cover_preview_large', 'get_audio_player')

    # ── Nhóm các trường trong form chỉnh sửa ──
    fieldsets = (
        ('📋 Thông tin bài hát', {
            'fields': ('title', 'artist', 'genres'),
        }),
        ('🎵 File nhạc', {
            'description': (
                '<div style="background:#1a3a1a;border:1px solid #1db954;border-radius:6px;padding:12px;margin-bottom:8px;color:#b3f0c8;">'
                '<strong>💡 Hướng dẫn upload nhạc:</strong><br>'
                '• <b>Cách 1 (Khuyên dùng):</b> Upload file .mp3/.wav trực tiếp từ máy tính vào ô "<b>File nhạc</b>" bên dưới.<br>'
                '• <b>Cách 2:</b> Dán link URL nhạc vào ô "<b>Hoặc: Link nhạc ngoài</b>" (nếu nhạc đã host trên internet).<br>'
                '• Hệ thống sẽ ưu tiên file upload, nếu không có mới dùng URL.'
                '</div>'
            ),
            'fields': ('audio_file', 'get_audio_player', 'audio_file_url'),
        }),
        ('🖼️ Ảnh bìa', {
            'description': (
                '<div style="background:#1a2a3a;border:1px solid #1976d2;border-radius:6px;padding:12px;margin-bottom:8px;color:#b3d4f0;">'
                '<strong>💡 Hướng dẫn upload ảnh:</strong><br>'
                '• <b>Cách 1 (Khuyên dùng):</b> Upload file .jpg/.png/.webp từ máy tính vào ô "<b>Ảnh bìa</b>" bên dưới.<br>'
                '• <b>Cách 2:</b> Dán link URL ảnh vào ô "<b>Hoặc: Link ảnh bìa ngoài</b>".<br>'
                '</div>'
            ),
            'fields': ('cover_image', 'get_cover_preview_large', 'cover_image_url'),
        }),
        ('🎤 Lời bài hát (LRC)', {
            'fields': ('lyrics',),
            'classes': ('collapse',),
            'description': (
                '<div style="background:#2a1a3a;border:1px solid #7b1fa2;border-radius:6px;padding:12px;margin-bottom:8px;color:#e1b3f0;">'
                '<strong>💡 Định dạng LRC:</strong> Mỗi dòng gồm timestamp và lời hát<br>'
                '<code style="background:#1a1a2a;padding:4px 8px;border-radius:4px;">'
                '[00:15.20] Câu hát đầu tiên<br>[00:18.50] Câu hát tiếp theo'
                '</code>'
                '</div>'
            ),
        }),
        ('📊 Thống kê', {
            'fields': ('total_listens', 'created_at'),
        }),
    )

    # ── Actions hàng loạt ──
    actions = ['reset_listen_count']

    @admin.action(description='Đặt lại lượt nghe về 0')
    def reset_listen_count(self, request, queryset):
        updated = queryset.update(total_listens=0)
        self.message_user(request, f'Đã reset lượt nghe của {updated} bài hát.')

    # ── Hiển thị ──
    @admin.display(description='Thể loại')
    def get_genres_display(self, obj):
        genres = obj.genres.all()
        if genres:
            badges = ''.join(
                f'<span style="background:#1db954;color:#000;padding:2px 8px;border-radius:10px;font-size:11px;margin-right:4px;">{g.name}</span>'
                for g in genres
            )
            return format_html(badges)
        return format_html('<span style="color:#727272;">—</span>')

    @admin.display(description='Ảnh bìa')
    def get_cover_preview(self, obj):
        url = obj.get_cover_url()
        if url:
            return format_html(
                '<img src="{}" style="height:48px;width:48px;object-fit:cover;border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,0.4);" />',
                url
            )
        return format_html('<span style="color:#727272;font-size:1.3rem;">🎵</span>')

    @admin.display(description='Trạng thái file')
    def get_audio_status(self, obj):
        if obj.audio_file:
            return format_html(
                '<span style="color:#1db954;font-weight:bold;">✅ File upload</span>'
            )
        elif obj.audio_file_url:
            return format_html(
                '<span style="color:#1976d2;">🔗 URL ngoài</span>'
            )
        return format_html('<span style="color:#e53935;">❌ Chưa có nhạc</span>')

    @admin.display(description='Xem trước ảnh bìa')
    def get_cover_preview_large(self, obj):
        url = obj.get_cover_url()
        if url:
            return format_html(
                '<img src="{}" style="max-height:200px;max-width:200px;object-fit:cover;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.5);" />',
                url
            )
        return format_html('<span style="color:#727272;">Chưa có ảnh bìa</span>')

    @admin.display(description='Nghe thử')
    def get_audio_player(self, obj):
        url = obj.get_audio_url()
        if url:
            return format_html(
                '<audio controls style="width:100%;max-width:400px;margin-top:4px;">'
                '<source src="{}" type="audio/mpeg">'
                'Trình duyệt không hỗ trợ audio.'
                '</audio>',
                url
            )
        return format_html('<span style="color:#727272;">Chưa có file nhạc để nghe thử</span>')