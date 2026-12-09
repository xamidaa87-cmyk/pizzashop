const rawBase = (import.meta.env.VITE_IP_URL || 'https://starpizza-api-indol.vercel.app/').trim();
export const BASE_URL = rawBase.replace(/\/+$/, '');

export const ENV_CREDENTIALS = {
  adminLogin: (import.meta.env.VITE_ADMIN_LOGIN || 'admin').trim(),
  adminPassword: (import.meta.env.VITE_ADMIN_PASSWORD || 'admin123').trim(),
  workerLogin: (import.meta.env.VITE_WORKER_LOGIN || 'worker').trim(),
  workerPassword: (import.meta.env.VITE_WORKER_PASSWORD || 'worker123').trim(),
};

const TOKEN_KEY = 'pizzashop_token';
const SESSION_KEY = 'pizzashop_session';
const LOCAL_ORDERS_KEY = 'pizzashop_shared_orders';

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export function getSavedSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

export function setSavedSession(session) {
  if (session) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

export function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const clean = url.trim();
  if (!clean) return '';
  if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('data:')) {
    return clean;
  }
  return `${BASE_URL}${clean.startsWith('/') ? clean : `/${clean}`}`;
}

export async function apiRequest(path, { method = 'GET', body = null, token: customToken = null } = {}) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const token = customToken !== null ? customToken : getToken();

  const headers = {};
  if (!(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token && !token.startsWith('env-local-')) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${cleanPath}`, {
    method,
    headers,
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : null,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');

  if (!response.ok) {
    const errMsg =
      (data && typeof data === 'object' && (data.message || data.error || data.detail)) ||
      `HTTP ${response.status} (${cleanPath})`;
    throw new Error(errMsg);
  }

  return data;
}

export function extractList(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const k of keys) {
    if (Array.isArray(payload[k])) return payload[k];
  }
  for (const val of Object.values(payload)) {
    if (Array.isArray(val)) return val;
  }
  return [];
}

// Local order bridge (backend token bo'lmaganda yoki mijoz buyurtma qilganda worker bilan bog'lash)
export function getSharedOrders() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveSharedOrders(list) {
  localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(list));
}

// ================= AUTH =================
export async function loginWithBackendAndEnv({ username, password }) {
  const cleanUser = username.trim();
  const cleanPass = password.trim();

  // 1. Backend /api/auth/login dan token olishga harakat qilamiz
  try {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { username: cleanUser, password: cleanPass },
    });
    const jwt = res?.token || res?.accessToken || res?.data?.token || '';
    if (jwt) {
      setToken(jwt);
      let meProfile = null;
      try {
        const me = await apiRequest('/api/auth/me', { method: 'GET', token: jwt });
        meProfile = me?.user || me?.data || me;
      } catch {
        meProfile = res?.user || { username: cleanUser };
      }
      const role =
        meProfile?.role ||
        (cleanUser === ENV_CREDENTIALS.adminLogin ? 'superadmin' : cleanUser === ENV_CREDENTIALS.workerLogin ? 'worker' : 'user');
      const session = { ...meProfile, username: cleanUser, role, token: jwt };
      setSavedSession(session);
      return session;
    }
  } catch {
    // Backend login ishlamasa yoki env credential kiritilgan bo'lsa pastdagi tekshiruvga o'tadi
  }

  // 2. .env dagi VITE_ADMIN_LOGIN / VITE_WORKER_LOGIN tekshiruvi
  if (cleanUser === ENV_CREDENTIALS.adminLogin && cleanPass === ENV_CREDENTIALS.adminPassword) {
    const fakeToken = 'env-local-admin';
    setToken(fakeToken);
    const session = { username: cleanUser, name: 'Super Admin', role: 'superadmin', token: fakeToken };
    setSavedSession(session);
    return session;
  }

  if (cleanUser === ENV_CREDENTIALS.workerLogin && cleanPass === ENV_CREDENTIALS.workerPassword) {
    const fakeToken = 'env-local-worker';
    setToken(fakeToken);
    const session = { username: cleanUser, name: 'Courier Worker', role: 'worker', token: fakeToken };
    setSavedSession(session);
    return session;
  }

  throw new Error('Login yoki parol noto‘g‘ri!');
}

export const registerUser = (payload) =>
  apiRequest('/api/auth/register', { method: 'POST', body: payload });

export const getMe = (token) =>
  apiRequest('/api/auth/me', { method: 'GET', token });

// ================= BRANCHES =================
export const getBranches = () => apiRequest('/api/branches', { method: 'GET' });
export const getAllBranches = () => apiRequest('/api/branches/all', { method: 'GET' });
export const getBranchById = (id) => apiRequest(`/api/branches/${id}`, { method: 'GET' });
export const createBranch = (payload) => apiRequest('/api/branches', { method: 'POST', body: payload });
export const updateBranch = (id, payload) => apiRequest(`/api/branches/${id}`, { method: 'PUT', body: payload });
export const deleteBranch = (id) => apiRequest(`/api/branches/${id}`, { method: 'DELETE' });
export const addBranchAdmin = (id, payload) => apiRequest(`/api/branches/${id}/admins`, { method: 'POST', body: payload });
export const updateBranchAdmin = (id, userId, payload) =>
  apiRequest(`/api/branches/${id}/admins/${userId}`, { method: 'PUT', body: payload });

// ================= BRANCH PANEL =================
export const getMyBranch = () => apiRequest('/api/branch', { method: 'GET' });
export const getBranchWorkers = () => apiRequest('/api/branch/workers', { method: 'GET' });
export const createBranchWorker = (payload) => apiRequest('/api/branch/workers', { method: 'POST', body: payload });
export const updateBranchWorker = (id, payload) => apiRequest(`/api/branch/workers/${id}`, { method: 'PUT', body: payload });
export const deleteBranchWorker = (id) => apiRequest(`/api/branch/workers/${id}`, { method: 'DELETE' });
export const getBranchOrders = () => apiRequest('/api/branch/orders', { method: 'GET' });
export const getBranchOrderById = (id) => apiRequest(`/api/branch/orders/${id}`, { method: 'GET' });
export const patchBranchOrderStatus = (id, status) =>
  apiRequest(`/api/branch/orders/${id}/status`, { method: 'PATCH', body: { status } });
export const assignBranchOrder = (id, workerId) =>
  apiRequest(`/api/branch/orders/${id}/assign`, { method: 'PATCH', body: { workerId } });
export const getBranchStats = () => apiRequest('/api/branch/stats', { method: 'GET' });

// ================= WORKER PANEL =================
export const getWorkerOrders = (type = 'available') =>
  apiRequest(`/api/worker/orders?type=${encodeURIComponent(type)}`, { method: 'GET' });
export const getWorkerOrderById = (id) => apiRequest(`/api/worker/orders/${id}`, { method: 'GET' });
export const acceptWorkerOrder = (id) => apiRequest(`/api/worker/orders/${id}/accept`, { method: 'POST' });
export const deliverWorkerOrder = (id) => apiRequest(`/api/worker/orders/${id}/deliver`, { method: 'POST' });
export const releaseWorkerOrder = (id) => apiRequest(`/api/worker/orders/${id}/release`, { method: 'POST' });
export const getWorkerStats = () => apiRequest('/api/worker/stats', { method: 'GET' });

// ================= CATEGORIES =================
export const getCategories = () => apiRequest('/api/categories', { method: 'GET' });
export const createCategory = (payload) => apiRequest('/api/categories', { method: 'POST', body: payload });
export const updateCategory = (id, payload) => apiRequest(`/api/categories/${id}`, { method: 'PUT', body: payload });
export const deleteCategory = (id) => apiRequest(`/api/categories/${id}`, { method: 'DELETE' });

// ================= PRODUCTS =================
export const getProducts = (branchId = '') => {
  const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiRequest(`/api/products${query}`, { method: 'GET' });
};
export const getProductById = (id) => apiRequest(`/api/products/${id}`, { method: 'GET' });
export const createProduct = (payload) => apiRequest('/api/products', { method: 'POST', body: payload });
export const updateProduct = (id, payload) => apiRequest(`/api/products/${id}`, { method: 'PUT', body: payload });
export const deleteProduct = (id) => apiRequest(`/api/products/${id}`, { method: 'DELETE' });

// ================= ORDERS & PURCHASES =================
export const createOrder = (payload) => apiRequest('/api/orders', { method: 'POST', body: payload });
export const getAllOrders = () => apiRequest('/api/orders', { method: 'GET' });
export const getMyOrders = () => apiRequest('/api/orders/my', { method: 'GET' });
export const patchOrderStatus = (id, status) =>
  apiRequest(`/api/orders/${id}/status`, { method: 'PATCH', body: { status } });
export const getPurchases = () => apiRequest('/api/purchases', { method: 'GET' });

// ================= LOGO & ADMIN STATS =================
export const getLogo = () => apiRequest('/api/logo', { method: 'GET' });
export const putLogo = (payload) => apiRequest('/api/logo', { method: 'PUT', body: payload });
export const deleteLogo = () => apiRequest('/api/logo', { method: 'DELETE' });
export const getAdminStats = () => apiRequest('/api/admin/stats', { method: 'GET' });
