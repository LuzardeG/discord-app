"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { useSocket } from "@/hooks/useSocket";

interface User {
  userId: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  status: string;
}

interface Server {
  id: string;
  name: string;
  iconUrl: string | null;
  channels?: Channel[];
  categories?: Category[];
  members?: Member[];
}

interface Category {
  id: string;
  name: string;
  channels: Channel[];
}

interface Channel {
  id: string;
  name: string;
  type: "TEXT" | "VOICE";
  categoryId: string | null;
  position: number;
}

interface Member {
  id: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    status: string;
  };
  roles: { role: { id: string; name: string; color: string } }[];
}

interface AppContextType {
  user: User | null;
  servers: Server[];
  loading: boolean;
  socket: ReturnType<typeof useSocket>["socket"];
  connected: boolean;
  refreshUser: () => Promise<void>;
  refreshServers: () => Promise<void>;
  createServer: (name: string) => Promise<Server | null>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const res = await fetch("/api/auth/me");
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
    }
  }, []);

  const refreshServers = useCallback(async () => {
    const res = await fetch("/api/servers");
    if (res.ok) {
      const data = await res.json();
      setServers(data.servers);
    }
  }, []);

  const createServer = useCallback(async (name: string) => {
    const res = await fetch("/api/servers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const data = await res.json();
      setServers((prev) => [...prev, data.server]);
      return data.server;
    }
    return null;
  }, []);

  useEffect(() => {
    async function init() {
      try {
        await refreshUser();
        await refreshServers();
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [refreshUser, refreshServers]);

  const { socket, connected } = useSocket(!!user);

  return (
    <AppContext.Provider
      value={{
        user,
        servers,
        loading,
        socket,
        connected,
        refreshUser,
        refreshServers,
        createServer,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export type { Server, Channel, Category, Member, User };
