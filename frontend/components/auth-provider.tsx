"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ApiError, authApi, type User } from "@/lib/api";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  connectionError: string | null;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setConnectionError(null);
    try {
      setUser(await authApi.me());
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
      } else {
        setConnectionError("The workspace is not responding. Check the server and try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function signIn(email: string, password: string) {
    const signedInUser = await authApi.signIn(email, password);
    setUser(signedInUser);
    setConnectionError(null);
    return signedInUser;
  }

  async function signUp(email: string, password: string) {
    const signedUpUser = await authApi.signUp(email, password);
    setUser(signedUpUser);
    setConnectionError(null);
    return signedUpUser;
  }

  async function signOut() {
    await authApi.signOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, connectionError, refresh, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
