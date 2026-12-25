import api from './api';

export const checkDuplicateIssues = async (payload) => {
  const { data } = await api.post('/issues/check-duplicates', payload);
  return data.data.matches;
};

export const fetchIssues = async (params = {}) => {
  const { data } = await api.get('/issues', { params });
  return data.data;
};

export const fetchIssueById = async (id) => {
  const { data } = await api.get(`/issues/${id}`);
  return data.data;
};

export const createIssue = async (formData) => {
  const { data } = await api.post('/issues', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data.issue;
};

export const updateIssue = async (id, payload) => {
  const { data } = await api.put(`/issues/${id}`, payload);
  return data.data.issue;
};

export const deleteIssue = async (id) => {
  const { data } = await api.delete(`/issues/${id}`);
  return data.data;
};

export const toggleIssueUpvote = async (id) => {
  const { data } = await api.post(`/issues/${id}/upvote`);
  return data.data;
};

export const assignTechnicianToIssue = async (id, payload) => {
  const { data } = await api.post(`/issues/${id}/assign`, payload);
  return data.data.issue;
};

export const updateIssueStatus = async (id, formData) => {
  const { data } = await api.patch(`/issues/${id}/status`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data.issue;
};

export const addWorkNote = async (id, note) => {
  const { data } = await api.post(`/issues/${id}/notes`, { note });
  return data.data.issue;
};

export const reopenIssue = async (id, reason) => {
  const { data } = await api.post(`/issues/${id}/reopen`, { reason });
  return data.data.issue;
};

export const submitIssueFeedback = async (id, payload) => {
  const { data } = await api.post(`/issues/${id}/feedback`, payload);
  return data.data.feedback;
};

export const fetchTechnicianIssues = async (params = {}) => {
  const { data } = await api.get('/technician/issues', { params });
  return data.data;
};
