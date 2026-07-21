const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

// Fired whenever the server says our token is invalid/expired.
// AuthContext listens for this and logs the user out cleanly.
function handleUnauthorized() {
  localStorage.removeItem('stockflow_token');
  window.dispatchEvent(new Event('stockflow:session-expired'));
}

async function request(path, options = {}) {
  const token = localStorage.getItem('stockflow_token');

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  if (res.status === 401 && token) {
    handleUnauthorized();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Separate from `request` because file uploads must NOT set Content-Type manually —
// the browser needs to set it with the correct multipart boundary itself.
async function uploadFile(path, file) {
  const token = localStorage.getItem('stockflow_token');
  const formData = new FormData();
  formData.append('image', file);

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed');
  return data;
}

export const api = {
  uploadImage: (file) => uploadFile('/uploads/image', file),
  searchProducts: (q) => request(`/products/search?q=${encodeURIComponent(q)}`),
  getProducts: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, v); });
    return request(`/products?${q.toString()}`);
  },
  changePassword: (payload) => request('/auth/change-password', { method: 'PATCH', body: JSON.stringify(payload) }),
  setAvatar: (avatarUrl) => request('/auth/avatar', { method: 'PATCH', body: JSON.stringify({ avatarUrl }) }),
  updatePurchaseOrder: (id, payload) => request(`/purchase-orders/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  createProduct: (payload) => request('/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  bulkDeactivateProducts: (ids) => request('/products/bulk-deactivate', { method: 'PATCH', body: JSON.stringify({ ids }) }),
  updateSupplier: (id, payload) => request(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  getSupplierDetail: (id) => request(`/suppliers/${id}`),
  importProducts: (rows) => request('/products/import', { method: 'POST', body: JSON.stringify({ rows }) }),
  getStockHistory: (productId) => request(`/stock/history/${productId}`),
  toggleFavorite: (id) => request(`/products/${id}/toggle-favorite`, { method: 'PATCH' }),
  getPurchaseOrders: () => request('/purchase-orders'),
  createPurchaseOrder: (payload) => request('/purchase-orders', { method: 'POST', body: JSON.stringify(payload) }),
  receivePurchaseOrder: (id) => request(`/purchase-orders/${id}/receive`, { method: 'PATCH' }),
  cancelPurchaseOrder: (id) => request(`/purchase-orders/${id}/cancel`, { method: 'PATCH' }),
  getActivityLogs: () => request('/activity-logs'),
  getSales: ({ from, to, page, limit } = {}) => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (page) params.set('page', page);
    if (limit) params.set('limit', limit);
    return request(`/sales?${params.toString()}`);
  },
  getSuppliers: () => request('/suppliers'),
  createSupplier: (payload) => request('/suppliers', { method: 'POST', body: JSON.stringify(payload) }),
  getCategories: () => request('/categories'),
  createCategory: (payload) => request('/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id, payload) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
  stockIn: (payload) => request('/stock/in', { method: 'POST', body: JSON.stringify(payload) }),
  stockOut: (payload) => request('/stock/out', { method: 'POST', body: JSON.stringify(payload) }),
  recordSale: (payload) => request('/sales', { method: 'POST', body: JSON.stringify(payload) }),
  getDashboardStats: () => request('/dashboard/stats'),
  getLowStock: () => request('/dashboard/low-stock'),
  getUsers: () => request('/users'),
  createUser: (payload) => request('/users', { method: 'POST', body: JSON.stringify(payload) }),
  toggleUserActive: (id) => request(`/users/${id}/toggle-active`, { method: 'PATCH' }),
};
