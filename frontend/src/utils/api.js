import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('getit_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('getit_token');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data || err);
  }
);

export default api;

// Auth
export const sendOTP = (data) => api.post('/auth/send-otp', data);
export const verifyOTP = (data) => api.post('/auth/verify-otp', data);
export const getMe = () => api.get('/auth/me');

// Workers
export const searchWorkers = (params) => api.get('/workers/search', { params });
export const getWorkerProfile = (id) => api.get(`/workers/${id}`);
export const getMyWorkerProfile = () => api.get('/workers/me/profile');
export const updateMyProfile = (data) => api.put('/workers/me/profile', data);
export const uploadWorkPhoto = (formData) =>
  api.post('/workers/me/photos', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const deleteWorkPhoto = (photoId) => api.delete(`/workers/me/photos/${photoId}`);
export const uploadAvatar = (formData) =>
  api.put('/workers/me/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

// Jobs
export const createJob = (data) => api.post('/jobs', data);
export const getJobs = (params) => api.get('/jobs', { params });
export const getJob = (id) => api.get(`/jobs/${id}`);
export const acceptJob = (id) => api.put(`/jobs/${id}/accept`);
export const declineJob = (id) => api.put(`/jobs/${id}/decline`);
export const startJob = (id) => api.put(`/jobs/${id}/start`);
export const cancelJob = (id) => api.put(`/jobs/${id}/cancel`);
export const completeJob = (id) => api.put(`/jobs/${id}/complete`);
export const reportNoShow = (id, data) => api.post(`/jobs/${id}/no-show`, data);
export const uploadJobPhoto = (id, formData) =>
  api.post(`/jobs/${id}/photos`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });

// Reviews
export const createReview = (data) => api.post('/reviews', data);
export const getWorkerReviews = (userId, params) =>
  api.get(`/reviews/worker/${userId}`, { params });

// Chats
export const getChats = () => api.get('/chats');
export const getChat = (id) => api.get(`/chats/${id}`);
export const getChatMessages = (id, params) => api.get(`/chats/${id}/messages`, { params });
export const sendImageMessage = (id, formData) =>
  api.post(`/chats/${id}/messages/image`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const sendVoiceMessage = (id, formData) =>
  api.post(`/chats/${id}/messages/voice`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
