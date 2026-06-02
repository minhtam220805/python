from rest_framework import generics, status, permissions, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import Genre, Song
from .serializers import GenreSerializer, SongListSerializer, SongDetailSerializer
from social.models import ListeningHistory


# ============================================================
# 1. DANH SÁCH & CHI TIẾT BÀI HÁT
# ============================================================
class SongListView(generics.ListAPIView):
    """
    GET /api/music/songs/
    Danh sách tất cả bài hát — có phân trang, sắp xếp theo bài mới nhất
    """
    queryset = Song.objects.prefetch_related('genres').order_by('-created_at')
    serializer_class = SongListSerializer
    permission_classes = [permissions.AllowAny]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context


class SongDetailView(generics.RetrieveAPIView):
    """
    GET /api/music/songs/<id>/
    Chi tiết 1 bài hát bao gồm lyrics LRC để hiển thị chữ chạy theo nhạc
    """
    queryset = Song.objects.prefetch_related('genres')
    serializer_class = SongDetailSerializer
    permission_classes = [permissions.AllowAny]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context


# ============================================================
# 2. GHI NHẬN LƯỢT NGHE (Tăng total_listens + ghi lịch sử)
# POST /api/music/songs/<id>/play/
# ============================================================
class PlaySongView(APIView):
    """
    POST /api/music/songs/<id>/play/
    Gọi API này khi user bắt đầu phát bài hát để:
    - Tăng bộ đếm total_listens
    - Ghi vào lịch sử nghe (nếu user đã đăng nhập)
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request, pk):
        song = get_object_or_404(Song, pk=pk)

        # Tăng lượt nghe
        Song.objects.filter(pk=pk).update(total_listens=song.total_listens + 1)

        # Ghi lịch sử nếu user đã đăng nhập
        if request.user.is_authenticated:
            ListeningHistory.objects.create(user=request.user, song=song)

        return Response({
            "message": f"Đã ghi nhận lượt nghe bài '{song.title}'.",
            "total_listens": song.total_listens + 1
        }, status=status.HTTP_200_OK)


# ============================================================
# 3. TÌM KIẾM BÀI HÁT
# GET /api/music/songs/search/?q=<keyword>
# ============================================================
class SearchSongView(generics.ListAPIView):
    """
    Tìm kiếm theo tên bài hát, ca sĩ, hoặc tên thể loại.
    Ví dụ: /api/music/songs/search/?q=sơn tùng
    """
    serializer_class = SongListSerializer
    permission_classes = [permissions.AllowAny]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def get_queryset(self):
        query = self.request.query_params.get('q', '').strip()
        if not query:
            return Song.objects.none()

        return Song.objects.filter(
            Q(title__icontains=query) |
            Q(artist__icontains=query) |
            Q(genres__name__icontains=query)
        ).prefetch_related('genres').distinct().order_by('-total_listens')


# ============================================================
# 4. DANH SÁCH THỂ LOẠI
# GET /api/music/genres/
# ============================================================
class GenreListView(generics.ListAPIView):
    queryset = Genre.objects.annotate(song_count=Count('songs')).order_by('name')
    serializer_class = GenreSerializer
    permission_classes = [permissions.AllowAny]


# ============================================================
# 5. BÀI HÁT THEO THỂ LOẠI
# GET /api/music/genres/<id>/songs/
# ============================================================
class GenreSongListView(generics.ListAPIView):
    serializer_class = SongListSerializer
    permission_classes = [permissions.AllowAny]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def get_queryset(self):
        genre_id = self.kwargs.get('pk')
        genre = get_object_or_404(Genre, pk=genre_id)
        return genre.songs.prefetch_related('genres').order_by('-total_listens')

    def list(self, request, *args, **kwargs):
        genre_id = self.kwargs.get('pk')
        genre = get_object_or_404(Genre, pk=genre_id)
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            "genre": genre.name,
            "total": queryset.count(),
            "songs": serializer.data
        })


# ============================================================
# 6. ĐỀ XUẤT NHẠC THEO THÓI QUEN NGƯỜI DÙNG
# GET /api/music/recommendations/
# ============================================================
class RecommendationView(APIView):
    """
    Thuật toán đề xuất nhạc:
    1. Lấy top 3 thể loại user nghe nhiều nhất từ ListeningHistory
    2. Trả bài hát thuộc thể loại đó (bỏ qua bài đã nghe gần đây)
    3. Nếu chưa có lịch sử (new user) → trả top bài phổ biến nhất
    """
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get(self, request):
        limit = int(request.query_params.get('limit', 20))

        if request.user.is_authenticated:
            # Lấy 50 bài nghe gần nhất
            recent_history = ListeningHistory.objects.filter(
                user=request.user
            ).values('song_id')[:50]

            if recent_history.exists():
                # Tính top thể loại nghe nhiều nhất
                top_genres = Genre.objects.filter(
                    songs__listening_history__user=request.user
                ).annotate(
                    listen_count=Count('songs__listening_history')
                ).order_by('-listen_count')[:3]

                # Lấy bài thuộc thể loại đó, ưu tiên bài chưa nghe gần đây
                recent_song_ids = [h['song_id'] for h in recent_history]
                genre_ids = [g.id for g in top_genres]

                songs = Song.objects.filter(
                    genres__id__in=genre_ids
                ).exclude(
                    id__in=recent_song_ids
                ).prefetch_related('genres').distinct().order_by('-total_listens')[:limit]

                # Nếu không đủ bài → bổ sung bằng bài phổ biến
                if songs.count() < limit:
                    extra_songs = Song.objects.exclude(
                        id__in=[s.id for s in songs] + recent_song_ids
                    ).prefetch_related('genres').order_by('-total_listens')[:limit - songs.count()]
                    songs = list(songs) + list(extra_songs)

                serializer = SongListSerializer(songs, many=True)
                return Response({
                    "type": "personalized",
                    "based_on_genres": [g.name for g in top_genres],
                    "songs": serializer.data
                })

        # Cold start: User chưa đăng nhập hoặc chưa có lịch sử
        songs = Song.objects.prefetch_related('genres').order_by('-total_listens')[:limit]
        serializer = SongListSerializer(songs, many=True)
        return Response({
            "type": "popular",
            "based_on_genres": [],
            "songs": serializer.data
        })


# ============================================================
# 7. BÀI HÁT PHỔ BIẾN NHẤT (Top Charts)
# GET /api/music/top/
# ============================================================
class TopSongsView(generics.ListAPIView):
    """Trả về top bài hát được nghe nhiều nhất"""
    serializer_class = SongListSerializer
    permission_classes = [permissions.AllowAny]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def get_queryset(self):
        limit = int(self.request.query_params.get('limit', 10))
        return Song.objects.prefetch_related('genres').order_by('-total_listens')[:limit]
