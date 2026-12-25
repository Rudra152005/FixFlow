import api from './api';

export const fetchAdminDashboard = async () => {
  const { data } = await api.get('/admin/dashboard');
  return data.data;
};

export const fetchAdminUsers = async (params = {}) => {
  const { data } = await api.get('/admin/users', { params });
  return data.data;
};

export const updateAdminUserRole = async (userId, payload) => {
  const { data } = await api.patch(`/admin/users/${userId}/role`, payload);
  return data.data.user;
};

export const updateAdminIssuePriority = async (issueId, payload) => {
  const { data } = await api.patch(`/admin/issues/${issueId}/priority`, payload);
  return data.data.issue;
};
