from django.urls import path
from . import views

urlpatterns = [
    # Danh sách tất cả bài hát
    path('songs/', views.SongListView.as_view(), name='song-list'),

    # Tìm kiếm bài hát (/api/music/songs/search/?q=keyword)
    path('songs/search/', views.SearchSongView.as_view(), name='song-search'),

    # Top bài hát phổ biến nhất
    path('songs/top/', views.TopSongsView.as_view(), name='song-top'),

    # Chi tiết 1 bài hát (bao gồm lyrics LRC)
    path('songs/<int:pk>/', views.SongDetailView.as_view(), name='song-detail'),

    # Ghi nhận lượt nghe khi user phát nhạc
    path('songs/<int:pk>/play/', views.PlaySongView.as_view(), name='song-play'),

    # Danh sách thể loại
    path('genres/', views.GenreListView.as_view(), name='genre-list'),

    # Bài hát theo thể loại
    path('genres/<int:pk>/songs/', views.GenreSongListView.as_view(), name='genre-songs'),

    # Đề xuất nhạc theo thói quen người dùng
    path('recommendations/', views.RecommendationView.as_view(), name='music-recommendations'),
]
