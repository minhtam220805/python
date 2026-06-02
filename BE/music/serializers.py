from rest_framework import serializers
from .models import Genre, Song


class GenreSerializer(serializers.ModelSerializer):
    """Serializer cho thể loại nhạc"""
    song_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Genre
        fields = ('id', 'name', 'song_count')

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # song_count có thể không có khi không annotate
        if data.get('song_count') is None:
            data['song_count'] = instance.songs.count()
        return data


class SongListSerializer(serializers.ModelSerializer):
    """
    Serializer rút gọn — dùng cho danh sách bài hát.
    Không có lyrics để giảm tải dữ liệu.
    Trả URL thực tế (file upload hoặc URL ngoài).
    """
    genres = GenreSerializer(many=True, read_only=True)
    # Ghi đè 2 trường để luôn trả về URL đúng
    audio_file_url = serializers.SerializerMethodField()
    cover_image_url = serializers.SerializerMethodField()

    class Meta:
        model = Song
        fields = (
            'id', 'title', 'artist',
            'cover_image_url', 'audio_file_url',
            'genres', 'total_listens', 'created_at'
        )

    def get_audio_file_url(self, obj):
        request = self.context.get('request')
        return obj.get_audio_url(request)

    def get_cover_image_url(self, obj):
        request = self.context.get('request')
        return obj.get_cover_url(request)


class SongDetailSerializer(serializers.ModelSerializer):
    """
    Serializer đầy đủ — dùng khi xem chi tiết 1 bài hát.
    Có lyrics LRC để hiển thị chữ chạy theo nhạc.
    """
    genres = GenreSerializer(many=True, read_only=True)
    comment_count = serializers.SerializerMethodField()
    is_favorited = serializers.SerializerMethodField()
    audio_file_url = serializers.SerializerMethodField()
    cover_image_url = serializers.SerializerMethodField()

    class Meta:
        model = Song
        fields = (
            'id', 'title', 'artist',
            'cover_image_url', 'audio_file_url',
            'lyrics', 'genres', 'total_listens', 'created_at',
            'comment_count', 'is_favorited'
        )

    def get_audio_file_url(self, obj):
        request = self.context.get('request')
        return obj.get_audio_url(request)

    def get_cover_image_url(self, obj):
        request = self.context.get('request')
        return obj.get_cover_url(request)

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_is_favorited(self, obj):
        """Kiểm tra xem user hiện tại có thích bài hát này không"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.favorites.filter(user=request.user).exists()
        return False
