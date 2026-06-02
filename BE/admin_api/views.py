from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.contrib.auth.models import User
from django.db.models import Sum, Count
from django.utils import timezone
from datetime import timedelta

from music.models import Song, Genre
from social.models import Comment, ListeningHistory, Playlist, Favorite
from music.serializers import SongListSerializer
from .serializers import (
    AdminUserSerializer,
    AdminSongSerializer,
    AdminCommentSerializer,
)


# ============================================================
# PERMISSION: Chỉ admin (is_staff) mới được dùng các API này
# ============================================================
class IsAdminUser(permissions.BasePermission):
    """Chỉ cho phép user có is_staff=True truy cập"""
    message = "Bạn không có quyền truy cập trang quản trị."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


# ============================================================
# 1. DASHBOARD — THỐNG KÊ TỔNG HỢP
# GET /api/admin/dashboard/
# ============================================================
class DashboardView(APIView):
    """
    Trả về thống kê tổng hợp toàn hệ thống:
    - Số lượng user, bài hát, thể loại, bình luận, playlist
    - Tổng lượt nghe
    - User mới hôm nay / tuần này
    - Top 5 bài hát phổ biến nhất
    - 5 bình luận gần đây nhất
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        now = timezone.now()
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        week_start = now - timedelta(days=7)

        # Thống kê tổng hợp
        total_users = User.objects.count()
        total_songs = Song.objects.count()
        total_genres = Genre.objects.count()
        total_comments = Comment.objects.count()
        total_playlists = Playlist.objects.count()
        total_favorites = Favorite.objects.count()
        total_listens = Song.objects.aggregate(total=Sum('total_listens'))['total'] or 0

        new_users_today = User.objects.filter(date_joined__gte=today_start).count()
        new_users_this_week = User.objects.filter(date_joined__gte=week_start).count()

        # Top 5 bài hát phổ biến nhất
        top_songs = Song.objects.prefetch_related('genres').order_by('-total_listens')[:5]
        top_songs_data = SongListSerializer(top_songs, many=True).data

        # 5 bình luận gần đây nhất
        recent_comments = Comment.objects.select_related('user', 'song').order_by('-created_at')[:5]
        recent_comments_data = [
            {
                'id': c.id,
                'username': c.user.username,
                'song_title': c.song.title,
                'content': c.content[:100] + ('...' if len(c.content) > 100 else ''),
                'created_at': c.created_at,
            }
            for c in recent_comments
        ]

        return Response({
            'total_users': total_users,
            'total_songs': total_songs,
            'total_genres': total_genres,
            'total_comments': total_comments,
            'total_playlists': total_playlists,
            'total_favorites': total_favorites,
            'total_listens': total_listens,
            'new_users_today': new_users_today,
            'new_users_this_week': new_users_this_week,
            'top_songs': top_songs_data,
            'recent_comments': recent_comments_data,
        })


# ============================================================
# 2. QUẢN LÝ USER
# GET  /api/admin/users/        — Danh sách tất cả user
# GET  /api/admin/users/<id>/   — Chi tiết 1 user
# PUT  /api/admin/users/<id>/   — Khóa / mở tài khoản, cấp quyền staff
# DELETE /api/admin/users/<id>/ — Xóa tài khoản
# ============================================================
class AdminUserListView(generics.ListAPIView):
    """Danh sách tất cả user — có tìm kiếm và lọc"""
    permission_classes = [IsAdminUser]
    serializer_class = AdminUserSerializer

    def get_queryset(self):
        queryset = User.objects.select_related('profile').order_by('-date_joined')

        # Tìm kiếm theo username hoặc email
        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                username__icontains=search
            ) | queryset.filter(
                email__icontains=search
            )

        # Lọc theo trạng thái
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')

        # Lọc theo staff
        is_staff = self.request.query_params.get('is_staff')
        if is_staff is not None:
            queryset = queryset.filter(is_staff=is_staff.lower() == 'true')

        return queryset.distinct()


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Chi tiết, cập nhật quyền, hoặc xóa 1 user"""
    permission_classes = [IsAdminUser]
    serializer_class = AdminUserSerializer
    queryset = User.objects.select_related('profile').all()

    def update(self, request, *args, **kwargs):
        """Chỉ cho phép cập nhật is_active và is_staff"""
        user = self.get_object()

        # Không cho phép khóa chính mình
        if user == request.user:
            return Response(
                {"error": "Bạn không thể thay đổi quyền của chính mình."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Không cho phép thay đổi superuser
        if user.is_superuser:
            return Response(
                {"error": "Không thể thay đổi tài khoản superuser."},
                status=status.HTTP_403_FORBIDDEN
            )

        is_active = request.data.get('is_active')
        is_staff = request.data.get('is_staff')

        if is_active is not None:
            user.is_active = bool(is_active)
        if is_staff is not None:
            user.is_staff = bool(is_staff)

        user.save()
        serializer = self.get_serializer(user)
        return Response({
            "message": f"Đã cập nhật tài khoản '{user.username}'.",
            "user": serializer.data
        })

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()

        # Không cho phép xóa chính mình hoặc superuser
        if user == request.user:
            return Response(
                {"error": "Bạn không thể xóa tài khoản của chính mình."},
                status=status.HTTP_400_BAD_REQUEST
            )
        if user.is_superuser:
            return Response(
                {"error": "Không thể xóa tài khoản superuser."},
                status=status.HTTP_403_FORBIDDEN
            )

        username = user.username
        user.delete()
        return Response({"message": f"Đã xóa tài khoản '{username}'."}, status=status.HTTP_200_OK)


# ============================================================
# 3. QUẢN LÝ BÀI HÁT
# GET    /api/admin/songs/        — Danh sách bài hát
# DELETE /api/admin/songs/<id>/   — Xóa bài hát
# ============================================================
class AdminSongListView(generics.ListAPIView):
    """Danh sách bài hát với thống kê chi tiết — có tìm kiếm"""
    permission_classes = [IsAdminUser]
    serializer_class = AdminSongSerializer

    def get_queryset(self):
        queryset = Song.objects.prefetch_related('genres').order_by('-created_at')

        search = self.request.query_params.get('search', '').strip()
        if search:
            from django.db.models import Q
            queryset = queryset.filter(
                Q(title__icontains=search) | Q(artist__icontains=search)
            )

        genre_id = self.request.query_params.get('genre_id')
        if genre_id:
            queryset = queryset.filter(genres__id=genre_id)

        return queryset.distinct()


class AdminSongDeleteView(generics.DestroyAPIView):
    """Xóa bài hát"""
    permission_classes = [IsAdminUser]
    queryset = Song.objects.all()

    def destroy(self, request, *args, **kwargs):
        song = self.get_object()
        title = song.title
        song.delete()
        return Response({"message": f"Đã xóa bài hát '{title}'."}, status=status.HTTP_200_OK)


# ============================================================
# 4. QUẢN LÝ BÌNH LUẬN
# GET    /api/admin/comments/        — Danh sách bình luận
# DELETE /api/admin/comments/<id>/   — Xóa bình luận vi phạm
# ============================================================
class AdminCommentListView(generics.ListAPIView):
    """Danh sách tất cả bình luận — có tìm kiếm và lọc theo bài hát"""
    permission_classes = [IsAdminUser]
    serializer_class = AdminCommentSerializer

    def get_queryset(self):
        queryset = Comment.objects.select_related('user', 'song').order_by('-created_at')

        search = self.request.query_params.get('search', '').strip()
        if search:
            from django.db.models import Q
            queryset = queryset.filter(
                Q(content__icontains=search) |
                Q(user__username__icontains=search) |
                Q(song__title__icontains=search)
            )

        song_id = self.request.query_params.get('song_id')
        if song_id:
            queryset = queryset.filter(song_id=song_id)

        return queryset


class AdminCommentDeleteView(generics.DestroyAPIView):
    """Xóa bình luận vi phạm"""
    permission_classes = [IsAdminUser]
    queryset = Comment.objects.all()

    def destroy(self, request, *args, **kwargs):
        comment = self.get_object()
        comment.delete()
        return Response({"message": "Đã xóa bình luận."}, status=status.HTTP_200_OK)


# ============================================================
# 5. THỐNG KÊ CHI TIẾT
# GET /api/admin/stats/genres/    — Thể loại được nghe nhiều nhất
# GET /api/admin/stats/activity/  — Hoạt động gần đây (lịch sử nghe)
# ============================================================
class AdminGenreStatsView(APIView):
    """Thống kê lượt nghe theo thể loại"""
    permission_classes = [IsAdminUser]

    def get(self, request):
        genres = Genre.objects.annotate(
            song_count=Count('songs', distinct=True),
            total_listens=Sum('songs__total_listens')
        ).order_by('-total_listens')

        data = [
            {
                'id': g.id,
                'name': g.name,
                'song_count': g.song_count,
                'total_listens': g.total_listens or 0,
            }
            for g in genres
        ]
        return Response(data)


class AdminRecentActivityView(generics.ListAPIView):
    """50 lượt nghe gần đây nhất toàn hệ thống"""
    permission_classes = [IsAdminUser]

    def get(self, request):
        limit = int(request.query_params.get('limit', 50))
        history = ListeningHistory.objects.select_related(
            'user', 'song'
        ).order_by('-listened_at')[:limit]

        data = [
            {
                'id': h.id,
                'username': h.user.username,
                'song_title': h.song.title,
                'song_artist': h.song.artist,
                'listened_at': h.listened_at,
            }
            for h in history
        ]
        return Response({
            'total': len(data),
            'activity': data
        })
