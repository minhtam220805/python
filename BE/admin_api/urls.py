from django.urls import path
from . import views

urlpatterns = [
    # Dashboard thống kê tổng hợp
    path('dashboard/', views.DashboardView.as_view(), name='admin-dashboard'),

    # Quản lý User
    path('users/', views.AdminUserListView.as_view(), name='admin-user-list'),
    path('users/<int:pk>/', views.AdminUserDetailView.as_view(), name='admin-user-detail'),

    # Quản lý bài hát
    path('songs/', views.AdminSongListView.as_view(), name='admin-song-list'),
    path('songs/<int:pk>/', views.AdminSongDeleteView.as_view(), name='admin-song-delete'),

    # Quản lý bình luận
    path('comments/', views.AdminCommentListView.as_view(), name='admin-comment-list'),
    path('comments/<int:pk>/', views.AdminCommentDeleteView.as_view(), name='admin-comment-delete'),

    # Thống kê chi tiết
    path('stats/genres/', views.AdminGenreStatsView.as_view(), name='admin-stats-genres'),
    path('stats/activity/', views.AdminRecentActivityView.as_view(), name='admin-stats-activity'),
]
