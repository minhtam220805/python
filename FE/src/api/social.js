import api from './axiosInstance';

// Comments
export const getComments = (songId) => api.get(`/social/songs/${songId}/comments/`);
export const addComment = (songId, content) =>
  api.post(`/social/songs/${songId}/comments/`, { content });
export const updateComment = (id, content) =>
  api.patch(`/social/comments/${id}/`, { content });
export const deleteComment = (id) => api.delete(`/social/comments/${id}/`);

// Favorites
export const getFavorites = () => api.get('/social/favorites/');
export const toggleFavorite = (song_id) =>
  api.post('/social/favorites/toggle/', { song_id });

// Playlists
export const getMyPlaylists = () => api.get('/social/playlists/');
export const createPlaylist = (data) => api.post('/social/playlists/', data);
export const getPlaylistDetail = (id) => api.get(`/social/playlists/${id}/`);
export const updatePlaylist = (id, data) => api.patch(`/social/playlists/${id}/`, data);
export const deletePlaylist = (id) => api.delete(`/social/playlists/${id}/`);
export const addSongToPlaylist = (playlistId, song_id) =>
  api.post(`/social/playlists/${playlistId}/songs/`, { song_id });
export const removeSongFromPlaylist = (playlistId, song_id) =>
  api.delete(`/social/playlists/${playlistId}/songs/`, { data: { song_id } });
export const getPublicPlaylists = () => api.get('/social/playlists/public/');

// History
export const getHistory = () => api.get('/social/history/');
export const clearHistory = () => api.delete('/social/history/clear/');
export const deleteHistoryItem = (id) => api.delete(`/social/history/${id}/`);
