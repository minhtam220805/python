from rest_framework import serializers
from django.contrib.auth.models import User
from music.models import Song, Genre
from social.models import Comment, ListeningHistory, Playlist, Favorite


# ============================================================
# THỐNG KÊ TỔNG HỢP (DASHBOARD)
# ============================================================
class DashboardSerializer(serializers.Serializer):
    total_users = serializers.IntegerField()
    total_songs = serializers.IntegerField()
    total_genres = serializers.IntegerField()
    total_comments = serializers.IntegerField()
    total_playlists = serializers.IntegerField()
    total_favorites = serializers.IntegerField()
    total_listens = serializers.IntegerField()
    new_users_today = serializers.IntegerField()
    new_users_this_week = serializers.IntegerField()
    top_songs = serializers.ListField()
    recent_comments = serializers.ListField()


# ============================================================
# QUẢN LÝ USER
# ============================================================
class AdminUserSerializer(serializers.ModelSerializer):
    avatar_url = serializers.SerializerMethodField()
    total_listens = serializers.SerializerMethodField()
    playlist_count = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    favorite_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'first_name', 'last_name',
            'is_active', 'is_staff', 'is_superuser', 'date_joined', 'last_login',
            'avatar_url', 'total_listens', 'playlist_count', 'comment_count', 'favorite_count'
        )
        read_only_fields = ('id', 'username', 'email', 'date_joined', 'last_login',
                            'avatar_url', 'total_listens', 'playlist_count', 'comment_count', 'favorite_count')

    def get_avatar_url(self, obj):
        try:
            return obj.profile.avatar_url
        except Exception:
            return None

    def get_total_listens(self, obj):
        return obj.listening_history.count()

    def get_playlist_count(self, obj):
        return obj.playlists.count()

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_favorite_count(self, obj):
        return obj.favorites.count()


# ============================================================
# QUẢN LÝ BÀI HÁT
# ============================================================
class AdminSongSerializer(serializers.ModelSerializer):
    genres = serializers.StringRelatedField(many=True, read_only=True)
    comment_count = serializers.SerializerMethodField()
    favorite_count = serializers.SerializerMethodField()

    class Meta:
        model = Song
        fields = (
            'id', 'title', 'artist', 'genres',
            'audio_file_url', 'cover_image_url',
            'total_listens', 'comment_count', 'favorite_count', 'created_at'
        )

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_favorite_count(self, obj):
        return obj.favorites.count()


# ============================================================
# QUẢN LÝ BÌNH LUẬN
# ============================================================
class AdminCommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    song_title = serializers.CharField(source='song.title', read_only=True)

    class Meta:
        model = Comment
        fields = ('id', 'username', 'song_title', 'content', 'created_at', 'updated_at')
        read_only_fields = ('id', 'username', 'song_title', 'created_at', 'updated_at')
