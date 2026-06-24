import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    const checkUser = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await fetch('/api/user/me', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const contentType = res.headers.get('content-type') || '';

          if (contentType.includes('application/json')) {
            const data = await res.json();
            if (data.success) {
              setUser(data.user);
            } else {
              // Backend explicitly rejected the token → clear it
              localStorage.removeItem('token');
              setUser(null);
            }
          }
          // If response is not JSON (e.g. backend not ready), keep token, user stays null
          // but loading will finish so the app won't be stuck
        } catch (error) {
          // Network error (backend not running yet) — keep token, don't logout
          console.warn('Auth check failed (backend may be starting):', error.message);
        }
      }
      setLoading(false);
    };
    checkUser();
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const updateUser = (data) => {
    setUser((prev) => ({ ...prev, ...data }));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
