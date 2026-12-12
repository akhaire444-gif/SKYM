"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { browserApi } from "@/lib/api";

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
}

interface AuthContextValue {
  user: CustomerUser | null;
  status: "loading" | "authenticated" | "unauthenticated";
  refresh: () => Promise<CustomerUser | null>;
  signOut: (redirectTo?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [status, setStatus] = useState<"loading" | "authenticated" | "unauthenticated">("loading");

  const refresh = useCallback(async () => {
    try {
      const data = await browserApi.get("/api/v1/customer/auth/me");
      setUser(data.user);
      setStatus("authenticated");
      return data.user;
    } catch {
      setUser(null);
      setStatus("unauthenticated");
      return null;
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signOut = useCallback(async (redirectTo = "/") => {
    try {
      await browserApi.post("/api/v1/customer/auth/logout");
    } catch {
      // ignore network error on logout
    }
    setUser(null);
    setStatus("unauthenticated");
    window.location.assign(redirectTo);
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, refresh, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useCustomerAuth must be used within AuthProvider");
  }
  return ctx;
}
