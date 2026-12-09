const SERVER_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const TOKEN_KEY = 'learneasy_token';

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function callServer(path, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const slowTimer = setTimeout(() => {
    window.dispatchEvent(new Event('server-slow'));
  }, 2000);

  let response;
  try {
    response = await fetch(SERVER_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Could not reach the server. Check your internet and try again.');
  } finally {
    clearTimeout(slowTimer);
    window.dispatchEvent(new Event('server-answered'));
  }

  const data = await response.json();

  if (!response.ok) {
    const isLoginOrSignup = path === '/login' || path === '/signup';
    if (response.status === 401 && token && !isLoginOrSignup) {
      removeToken();
      sessionStorage.setItem('learneasy_notice', data.error);
      window.location.href = '/login';
    }
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }

  return data;
}