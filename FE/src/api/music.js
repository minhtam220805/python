import api from './axiosInstance';

export const getSongs = (page = 1) => api.get(`/music/songs/?page=${page}`);
export const getSongDetail = (id) => api.get(`/music/songs/${id}/`);
export const playSong = (id) => api.post(`/music/songs/${id}/play/`);
export const searchSongs = (q) => api.get(`/music/songs/search/?q=${encodeURIComponent(q)}`);
export const getTopSongs = (limit = 10) => api.get(`/music/songs/top/?limit=${limit}`);
export const getGenres = () => api.get('/music/genres/');
export const getGenreSongs = (id) => api.get(`/music/genres/${id}/songs/`);
export const getRecommendations = () => api.get('/music/recommendations/');
