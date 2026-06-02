from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404

from music.models import Song
from .models import Comment, Favorite, Playlist, ListeningHistory
from .serializers import (
    CommentSerializer,
    FavoriteSerializer,
    PlaylistSerializer,
    PlaylistDetailSerializer,
    ListeningHistorySerializer,
)


# ============================================================
# 1. BÌNH LUẬN BÀI HÁT
# GET, POST /api/social/songs/<id>/comments/
# PUT, PATCH /api/social/comments/<id>/
# DELETE    /api/social/comments/<id>/
# ============================================================
class CommentListCreateView(generics.ListCreateAPIView):
    """
    GET: Xem danh sách bình luận của 1 bài hát (không cần đăng nhập)
    POST: Thêm bình luận mới (cần đăng nhập)
    """
    serializer_class = CommentSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        song_id = self.kwargs.get('song_id')
        get_object_or_404(Song, pk=song_id)  # Kiểm tra bài hát tồn tại
        return Comment.objects.filter(song_id=song_id).select_related('user', 'user__profile')

    def perform_create(self, serializer):
        song_id = self.kwargs.get('song_id')
        song = get_object_or_404(Song, pk=song_id)
        serializer.save(user=self.request.user, song=song)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            "total": queryset.count(),
            "comments": serializer.data
        })


class CommentUpdateDeleteView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET:          Xem chi tiết 1 bình luận
    PUT/PATCH:    Sửa bình luận (chỉ chủ bình luận)
    DELETE:       Xóa bình luận (chủ bình luận hoặc admin)
    """
    serializer_class = CommentSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        if self.request.method == 'GET':
            return Comment.objects.select_related('user', 'user__profile')
        # Chỉ cho phép sửa/xóa bình luận của chính mình (trừ admin có thể xóa)
        if self.request.method == 'DELETE' and self.request.user.is_staff:
            return Comment.objects.all()
        return Comment.objects.filter(user=self.request.user)

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({"message": "Đã xóa bình luận."}, status=status.HTTP_200_OK)


# ============================================================
# 2. YÊU THÍCH BÀI HÁT
# GET    /api/social/favorites/           — Danh sách bài yêu thích
# POST   /api/social/favorites/toggle/   — Thêm hoặc bỏ yêu thích
# ============================================================
class FavoriteListView(generics.ListAPIView):
    """Danh sách bài hát yêu thích của user đang đăng nhập"""
    serializer_class = FavoriteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Favorite.objects.filter(
            user=self.request.user
        ).select_related('song').prefetch_related('song__genres').order_by('-created_at')


class FavoriteToggleView(APIView):
    """
    POST /api/social/favorites/toggle/
    Body: { "song_id": <id> }
    - Nếu chưa thích → thêm vào danh sách yêu thích
    - Nếu đã thích → bỏ khỏi danh sách (toggle)
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        song_id = request.data.get('song_id')
        if not song_id:
            return Response({"error": "Thiếu song_id."}, status=status.HTTP_400_BAD_REQUEST)

        song = get_object_or_404(Song, pk=song_id)
        favorite, created = Favorite.objects.get_or_create(user=request.user, song=song)

        if not created:
            # Đã thích rồi → bỏ yêu thích
            favorite.delete()
            return Response({
                "message": f"Đã bỏ yêu thích bài '{song.title}'.",
                "is_favorited": False
            }, status=status.HTTP_200_OK)

        return Response({
            "message": f"Đã thêm '{song.title}' vào danh sách yêu thích.",
            "is_favorited": True
        }, status=status.HTTP_201_CREATED)


# ============================================================
# 3. PLAYLIST CÁ NHÂN
# GET, POST /api/social/playlists/              — Xem ds & tạo mới
# GET, PUT, DELETE /api/social/playlists/<id>/  — Chi tiết, sửa, xoá
# POST, DELETE /api/social/playlists/<id>/songs/ — Thêm/bỏ bài
# GET /api/social/playlists/public/             — Playlist công khai của mọi người
# ============================================================
class PlaylistListCreateView(generics.ListCreateAPIView):
    """
    GET:  Danh sách playlist của user
    POST: Tạo playlist mới
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PlaylistSerializer

    def get_queryset(self):
        return Playlist.objects.filter(user=self.request.user).prefetch_related('songs').order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class PublicPlaylistListView(generics.ListAPIView):
    """
    GET /api/social/playlists/public/
    Danh sách tất cả playlist công khai của mọi người (không cần đăng nhập)
    """
    serializer_class = PlaylistDetailSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Playlist.objects.filter(is_public=True).prefetch_related('songs__genres').select_related('user').order_by('-created_at')


class PlaylistDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET:    Chi tiết playlist (gồm đầy đủ danh sách bài hát)
    PUT:    Sửa tên/mô tả playlist
    DELETE: Xoá playlist
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return PlaylistDetailSerializer
        return PlaylistSerializer

    def get_queryset(self):
        return Playlist.objects.filter(user=self.request.user).prefetch_related('songs__genres')

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        name = instance.name
        instance.delete()
        return Response({"message": f"Đã xoá playlist '{name}'."}, status=status.HTTP_200_OK)


class PlaylistSongManageView(APIView):
    """
    POST   /api/social/playlists/<id>/songs/ — Thêm bài vào playlist
    DELETE /api/social/playlists/<id>/songs/ — Xoá bài khỏi playlist
    Body: { "song_id": <id> }
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_playlist(self, pk):
        return get_object_or_404(Playlist, pk=pk, user=self.request.user)

    def post(self, request, pk):
        playlist = self.get_playlist(pk)
        song_id = request.data.get('song_id')
        if not song_id:
            return Response({"error": "Thiếu song_id."}, status=status.HTTP_400_BAD_REQUEST)

        song = get_object_or_404(Song, pk=song_id)

        if playlist.songs.filter(pk=song_id).exists():
            return Response({"message": "Bài hát đã có trong playlist này."}, status=status.HTTP_200_OK)

        playlist.songs.add(song)
        return Response({
            "message": f"Đã thêm '{song.title}' vào playlist '{playlist.name}'."
        }, status=status.HTTP_201_CREATED)

    def delete(self, request, pk):
        playlist = self.get_playlist(pk)
        song_id = request.data.get('song_id')
        if not song_id:
            return Response({"error": "Thiếu song_id."}, status=status.HTTP_400_BAD_REQUEST)

        song = get_object_or_404(Song, pk=song_id)
        playlist.songs.remove(song)
        return Response({
            "message": f"Đã xoá '{song.title}' khỏi playlist '{playlist.name}'."
        }, status=status.HTTP_200_OK)


# ============================================================
# 4. LỊCH SỬ NGHE NHẠC
# GET    /api/social/history/       — Xem lịch sử nghe (có phân trang)
# DELETE /api/social/history/clear/ — Xóa toàn bộ lịch sử
# DELETE /api/social/history/<id>/  — Xóa 1 mục lịch sử
# ============================================================
class ListeningHistoryView(generics.ListAPIView):
    """
    GET: Xem lịch sử nghe nhạc của user — có phân trang chuẩn DRF
    """
    serializer_class = ListeningHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ListeningHistory.objects.filter(
            user=self.request.user
        ).select_related('song').prefetch_related('song__genres').order_by('-listened_at')


class ListeningHistoryDeleteView(generics.DestroyAPIView):
    """
    DELETE /api/social/history/<id>/
    Xóa 1 mục cụ thể trong lịch sử nghe
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ListeningHistory.objects.filter(user=self.request.user)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({"message": "Đã xóa khỏi lịch sử nghe."}, status=status.HTTP_200_OK)


class ClearHistoryView(APIView):
    """
    DELETE /api/social/history/clear/
    Xóa toàn bộ lịch sử nghe nhạc của user
    """
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        deleted_count, _ = ListeningHistory.objects.filter(user=request.user).delete()
        return Response({
            "message": f"Đã xóa {deleted_count} mục trong lịch sử nghe."
        }, status=status.HTTP_200_OK)
