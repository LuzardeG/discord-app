"use client";

import { AppProvider } from "@/components/providers/AppProvider";
import { ServerList } from "@/components/layout/ServerList";

export default function ChannelsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <div className="flex h-screen overflow-hidden">
        <ServerList />
        {children}
      </div>
    </AppProvider>
  );
}
