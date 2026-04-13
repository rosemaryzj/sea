import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getSession, login as loginRequest, logout as logoutRequest } from "../lib/api";

type SessionContextValue = {
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (apiKey: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<boolean>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  async function refresh() {
    try {
      const session = await getSession();
      setIsAuthenticated(Boolean(session.authenticated));
      return Boolean(session.authenticated);
    } catch {
      setIsAuthenticated(false);
      return false;
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function login(apiKey: string) {
    await loginRequest(apiKey);
    setIsAuthenticated(true);
  }

  async function logout() {
    await logoutRequest();
    setIsAuthenticated(false);
  }

  const value = useMemo(
    () => ({ isLoading, isAuthenticated, login, logout, refresh }),
    [isAuthenticated, isLoading]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export default function useSession() {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error("useSession must be used within SessionProvider");
  }
  return value;
}
