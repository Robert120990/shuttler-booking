import axios from 'axios';

export const getBaseServerUrl = (): string => {
  const isBrowser = typeof window !== 'undefined';

  const rawEnvUrl = (import.meta.env.VITE_SERVER_URL as string) || '';
  if (rawEnvUrl) {
    return rawEnvUrl.replace(/\/+$/, '');
  }

  if (isBrowser) {
    // If running in Vite dev server (port 5173), connect to backend server at 3001
    if (window.location.port === '5173') {
      return 'http://localhost:3001';
    }
    // In production or Docker (e.g. port 9000 or custom domain), use origin
    return window.location.origin.replace(/\/+$/, '');
  }

  return 'http://localhost:3001';
};

export const getImageUrl = (path: string | undefined): string => {
  if (!path) return '/placeholder.jpg';
  
  let cleanPath = path;

  // Strip internal or same-site host prefixes so paths resolve relative to current origin
  if (
    cleanPath.includes('localhost') ||
    cleanPath.includes('127.0.0.1') ||
    cleanPath.includes('169.58.207.115') ||
    cleanPath.includes('trailexplorersv.com')
  ) {
    cleanPath = cleanPath.replace(/^https?:\/\/[^/]+/i, '');
  }

  // If path is a full external URL (like Unsplash)
  if (cleanPath.startsWith('http://') || cleanPath.startsWith('https://')) {
    if (typeof window !== 'undefined' && window.location.protocol === 'https:' && cleanPath.startsWith('http://')) {
      return cleanPath.replace(/^http:\/\//i, 'https://');
    }
    return cleanPath;
  }
  
  const normalizedPath = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;

  if (typeof window !== 'undefined') {
    if (window.location.port === '5173') {
      return `http://localhost:3001${normalizedPath}`;
    }
    return normalizedPath;
  }

  return normalizedPath;
};

const api = axios.create({
  baseURL: `${getBaseServerUrl()}/api`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const isBrowser = typeof window !== 'undefined';
  if (isBrowser && window.location.port !== '5173') {
    config.baseURL = `${window.location.origin.replace(/\/+$/, '')}/api`;
  }

  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-retry GET requests ONLY when server is performing a cold start or experiencing temporary connection failure
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const status = error.response?.status;

    // Do not retry client auth/permission/not-found errors
    if (status === 401 || status === 403 || status === 404 || status === 429) {
      if (status === 401 && typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    if (config && config.method?.toUpperCase() === 'GET') {
      config.__retryCount = config.__retryCount || 0;
      if (config.__retryCount < 2) {
        config.__retryCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 1500));
        return api(config);
      }
    }
    return Promise.reject(error);
  }
);

export default api;

