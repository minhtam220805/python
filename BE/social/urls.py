from django.urls import path
from . import views

urlpatterns = [
    # --- BÌNH LUẬN ---
    # Xem & thêm bình luận cho 1 bài hát
    path('songs/<int:song_id>/comments/', views.CommentListCreateView.as_view(), name='song-comments'),
    # Xem chi tiết, sửa, xóa bình luận
    path('comments/<int:pk>/', views.CommentUpdateDeleteView.as_view(), name='comment-detail'),

    # --- YÊU THÍCH ---
    # Danh sách bài hát yêu thích
    path('favorites/', views.FavoriteListView.as_view(), name='favorite-list'),
    # Toggle: thêm / bỏ yêu thích
    path('favorites/toggle/', views.FavoriteToggleView.as_view(), name='favorite-toggle'),

    # --- PLAYLIST ---
    # Xem danh sách & tạo playlist mới (của chính mình)
    path('playlists/', views.PlaylistListCreateView.as_view(), name='playlist-list'),
    # Danh sách playlist công khai của mọi người
    path('playlists/public/', views.PublicPlaylistListView.as_view(), name='playlist-public'),
    # Chi tiết, sửa tên/mô tả, xoá playlist
    path('playlists/<int:pk>/', views.PlaylistDetailView.as_view(), name='playlist-detail'),
    # Thêm / xoá bài hát khỏi playlist
    path('playlists/<int:pk>/songs/', views.PlaylistSongManageView.as_view(), name='playlist-songs'),

    # --- LỊCH SỬ NGHE ---
    # Xem lịch sử nghe nhạc (có phân trang)
    path('history/', views.ListeningHistoryView.as_view(), name='listening-history'),
    # Xóa toàn bộ lịch sử nghe
    path('history/clear/', views.ClearHistoryView.as_view(), name='history-clear'),
    # Xóa 1 mục trong lịch sử
    path('history/<int:pk>/', views.ListeningHistoryDeleteView.as_view(), name='history-delete'),
]
