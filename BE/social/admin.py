from django.contrib import admin
from .models import Profile, Comment, Favorite, Playlist, ListeningHistory

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'bio')
    search_fields = ('user__username',) # Tìm kiếm profile theo tên tài khoản

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('user', 'song', 'created_at')
    search_fields = ('content', 'user__username', 'song__title')
    list_filter = ('created_at',)

@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ('user', 'song', 'created_at')
    search_fields = ('user__username', 'song__title')

@admin.register(Playlist)
class PlaylistAdmin(admin.ModelAdmin):
    list_display = ('name', 'user', 'created_at')
    search_fields = ('name', 'user__username')
    filter_horizontal = ('songs',) # Giúp thêm nhiều bài hát vào playlist dễ nhìn hơn

@admin.register(ListeningHistory)
class ListeningHistoryAdmin(admin.ModelAdmin):
    list_display = ('user', 'song', 'listened_at')
    list_filter = ('listened_at',)
    search_fields = ('user__username', 'song__title')