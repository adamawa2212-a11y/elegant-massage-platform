'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, clearSession, getStoredUser, getToken, setSession } from '@/lib/api';

export interface AuthUser {
  id: string;
  name: string;
  roles: string[];
  phone?: string | null;
  email?: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  loginStaff: (email: string, password: string) => Promise<AuthUser>;
  verifyOtp: (phone: string, code: string, requestId: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(getStoredUser<AuthUser>());
    setReady(true);
  }, []);

  const loginStaff = useCallback(async (email: string, password: string) => {
    const result = await api.post<{ accessToken: string; user: AuthUser }>('/auth/staff/login', { email, password });
    setSession(result.accessToken, result.user);
    setUser(result.user);
    return result.user;
  }, []);

  const verifyOtp = useCallback(async (phone: string, code: string, requestId: string) => {
    const result = await api.post<{ accessToken: string; user: AuthUser }>('/auth/otp/verify', { phone, code, requestId });
    setSession(result.accessToken, result.user);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => { clearSession(); setUser(null); }, []);

  return (
    <AuthContext.Provider value={{ user, ready, loginStaff, verifyOtp, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export const isAuthenticated = () => Boolean(getToken());
