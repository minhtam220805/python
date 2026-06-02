import api from './axiosInstance';
import axios from 'axios';
import API_BASE from './config';

export const register = (data) => api.post('/auth/register/', data);

export const login = (data) =>
  axios.post(`${API_BASE}/auth/login/`, data);

export const logout = (refresh) => api.post('/auth/logout/', { refresh });

export const getMe = () => api.get('/auth/me/');

export const updateMe = (data) => api.put('/auth/me/', data);

export const changePassword = (data) => api.post('/auth/change-password/', data);

export const deleteAccount = (password) =>
  api.delete('/auth/me/delete/', { data: { password } });

export const getUserPublic = (id) => api.get(`/auth/users/${id}/`);
