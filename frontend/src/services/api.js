import axios from 'axios';

// In development, we can hit localhost:5000. In production, we'll hit the deployed backend.
// We can use a relative path if proxied, or an environment variable.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto-inject JWT token into every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('aasamedchem_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth Endpoints
export const authService = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  register: async (username, email, password, role) => {
    const response = await api.post('/auth/register', { username, email, password, role });
    return response.data;
  },
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// Products Endpoints
export const productService = {
  getAll: async (params) => {
    const response = await api.get('/products', { params });
    return response.data;
  },
  getById: async (id) => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },
  create: async (productData) => {
    const response = await api.post('/products', productData);
    return response.data;
  },
  update: async (id, productData) => {
    const response = await api.put(`/products/${id}`, productData);
    return response.data;
  },
  delete: async (id) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
  },
};

// Quotations Endpoints
export const quotationService = {
  getAll: async () => {
    const response = await api.get('/quotations');
    return response.data;
  },
  create: async (quotationData) => {
    const response = await api.post('/quotations', quotationData);
    return response.data;
  },
  updateStatus: async (id, status) => {
    const response = await api.put(`/quotations/${id}/status`, { status });
    return response.data;
  },
};

// Orders Endpoints
export const orderService = {
  getAll: async () => {
    const response = await api.get('/orders');
    return response.data;
  },
  create: async (orderData) => {
    const response = await api.post('/orders', orderData);
    return response.data;
  },
  updateStatus: async (id, status) => {
    const response = await api.put(`/orders/${id}/status`, { status });
    return response.data;
  },
};

// Dashboard Stats Endpoints
export const dashboardService = {
  getStats: async () => {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },
  getUsers: async () => {
    const response = await api.get('/dashboard/users');
    return response.data;
  },
};

export default api;
