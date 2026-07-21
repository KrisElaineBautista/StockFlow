import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  // On load, check if we already have a token and fetch the current user
  useEffect(() => {
    const token = localStorage.getItem('stockflow_token');
    if (!token) {
      setLoading(false);
      return;
    }

    fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setUser(data))
      .catch(() => localStorage.removeItem('stockflow_token'))
      .finally(() => setLoading(false));
  }, []);

  // Any API call anywhere in the app can trigger this if the token is rejected (expired/invalid)
  useEffect(() => {
    function handleExpired() {
      setUser(null);
      setSessionExpired(true);
    }
    window.addEventListener('stockflow:session-expired', handleExpired);
    return () => window.removeEventListener('stockflow:session-expired', handleExpired);
  }, []);

  async function login(email, password) {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');

    localStorage.setItem('stockflow_token', data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem('stockflow_token');
    setUser(null);
  }

  // Lets a page (like Profile) update the locally-held user object after
  // changing something like the avatar, without needing a full re-fetch.
  function updateUser(partial) {
    setUser((u) => (u ? { ...u, ...partial } : u));
  }

  function clearSessionExpired() {
    setSessionExpired(false);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, sessionExpired, clearSessionExpired }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
