import React, { createContext, useContext } from "react";
import { useSession as useBetterAuthSession } from "../lib/auth";
import type { User, Session } from "better-auth/types";

interface SessionContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const SessionContext = createContext<SessionContextType | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { data, isPending } = useBetterAuthSession();

  const value: SessionContextType = {
    user: data?.user ?? null,
    session: data?.session ?? null,
    isLoading: isPending,
    isAuthenticated: !!data?.user,
  };

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useAuth(): SessionContextType {
  const context = useContext(SessionContext);
  if (context === null) {
    throw new Error("useAuth must be used within a SessionProvider");
  }
  return context;
}
