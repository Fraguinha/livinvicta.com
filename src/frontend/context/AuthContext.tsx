import { apiFetch } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/constants";
import type { AuthContextType } from "@/types/auth-context";
import type { User } from "@/types/user";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ authenticated: boolean; user?: User }>(API_ENDPOINTS.AUTH_STATUS, {
      method: "POST",
      credentials: "include",
    })
      .then((res) => {
        setUser(res.authenticated && res.user ? res.user : null);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const logout = async () => {
    const res = await apiFetch<{ success?: boolean; logoutUrl?: string }>(API_ENDPOINTS.LOGOUT, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnTo: `${window.location.pathname}${window.location.search}` }),
    }).catch(() => ({} as { logoutUrl?: string }));
    setUser(null);
    if (res.logoutUrl && /^https?:\/\//.test(res.logoutUrl)) {
      window.location.href = res.logoutUrl;
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
