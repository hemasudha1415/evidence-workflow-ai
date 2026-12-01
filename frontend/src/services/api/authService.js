
import { API_BASE_URL } from '../config.js';

const TOKEN_KEY = 'evidence_workflow_access_token';

export async function login(username, password) {
  const form = new URLSearchParams();
  form.set('username', username.trim());
  form.set('password', password);

  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || data.message || 'Login failed.');
  }

  localStorage.setItem(TOKEN_KEY, data.access_token);
  return getCurrentUser();
}

export async function getCurrentUser() {
  const token = localStorage.getItem(TOKEN_KEY);

  if (!token) {
    throw new Error('Please log in first.');
  }

  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    localStorage.removeItem(TOKEN_KEY);
    throw new Error(data.detail || 'Session expired. Please log in again.');
  }

  return data;
}

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getSavedRole() {
  return localStorage.getItem('evidence_workflow_role');
}
