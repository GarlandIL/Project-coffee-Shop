"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Permission, UserProfile } from "@/types";
import { fetchCurrentUser, loginUser, registerUser } from "@/lib/api";

const STORAGE_TOKEN_KEY = "roastcraft_jwt_token";

interface AuthContextValue {
  user: UserProfile | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isStaff: boolean;
  can: (permission: Permission) => boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (fullName: string, email: string, password: string) => Promise<UserProfile>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_TOKEN_KEY);
    if (!stored) {
      setIsLoading(false);
      return;
    }

    fetchCurrentUser(stored)
      .then((profile) => {
        setAccessToken(stored);
        setUser(profile);
      })
      .catch(() => {
        window.localStorage.removeItem(STORAGE_TOKEN_KEY);
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginUser(email, password);
    window.localStorage.setItem(STORAGE_TOKEN_KEY, res.access_token);
    setAccessToken(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const res = await registerUser(fullName, email, password);
    window.localStorage.setItem(STORAGE_TOKEN_KEY, res.access_token);
    setAccessToken(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(STORAGE_TOKEN_KEY);
    setAccessToken(null);
    setUser(null);
  }, []);

  const can = useCallback(
    (permission: Permission) => Boolean(user?.permissions.includes(permission)),
    [user]
  );

  const isStaff = user?.role === "barista" || user?.role === "manager";

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      isLoading,
      isAuthenticated: Boolean(user && accessToken),
      isStaff,
      can,
      login,
      register,
      logout,
    }),
    [user, accessToken, isLoading, isStaff, can, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
