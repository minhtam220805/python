from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Comment, Favorite, Playlist, ListeningHistory
from music.serializers import SongListSerializer


# ============================================================
# BÌNH LUẬN
# ============================================================
class CommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    avatar_url = serializers.SerializerMethodField()
    is_edited = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ('id', 'user_id', 'username', 'avatar_url', 'content', 'created_at', 'updated_at', 'is_edited')
        read_only_fields = ('id', 'user_id', 'username', 'avatar_url', 'created_at', 'updated_at', 'is_edited')

    def get_avatar_url(self, obj):
        try:
            return obj.user.profile.avatar_url
        except Exception:
            return None

    def get_is_edited(self, obj):
        """Kiểm tra xem bình luận có được sửa sau khi tạo không"""
        # So sánh với độ chênh lệch 1 giây để tránh false positive
        delta = obj.updated_at - obj.created_at
        return delta.total_seconds() > 1


# ============================================================
# YÊU THÍCH
# ============================================================
class FavoriteSerializer(serializers.ModelSerializer):
    song = SongListSerializer(read_only=True)

    class Meta:
        model = Favorite
        fields = ('id', 'song', 'created_at')


# ============================================================
# PLAYLIST
# ============================================================
class PlaylistSerializer(serializers.ModelSerializer):
    """Danh sách playlist — hiển thị tổng số bài nhưng không chi tiết"""
    song_count = serializers.SerializerMethodField()
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = Playlist
        fields = ('id', 'name', 'description', 'is_public', 'song_count', 'cover_image', 'created_at')
        read_only_fields = ('id', 'song_count', 'cover_image', 'created_at')

    def get_song_count(self, obj):
        return obj.songs.count()

    def get_cover_image(self, obj):
        """Lấy ảnh bìa của bài hát đầu tiên trong playlist làm ảnh đại diện"""
        first_song = obj.songs.first()
        if first_song:
            return first_song.cover_image_url
        return None


class PlaylistDetailSerializer(serializers.ModelSerializer):
    """Chi tiết playlist — hiển thị đầy đủ danh sách bài hát"""
    songs = SongListSerializer(many=True, read_only=True)
    owner = serializers.CharField(source='user.username', read_only=True)
    owner_id = serializers.IntegerField(source='user.id', read_only=True)
    song_count = serializers.SerializerMethodField()
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = Playlist
        fields = ('id', 'name', 'description', 'is_public', 'owner', 'owner_id', 'song_count', 'cover_image', 'songs', 'created_at')
        read_only_fields = ('id', 'owner', 'owner_id', 'song_count', 'cover_image', 'created_at')

    def get_song_count(self, obj):
        return obj.songs.count()

    def get_cover_image(self, obj):
        first_song = obj.songs.first()
        if first_song:
            return first_song.cover_image_url
        return None


# ============================================================
# LỊCH SỬ NGHE NHẠC
# ============================================================
class ListeningHistorySerializer(serializers.ModelSerializer):
    song = SongListSerializer(read_only=True)

    class Meta:
        model = ListeningHistory
        fields = ('id', 'song', 'listened_at')
