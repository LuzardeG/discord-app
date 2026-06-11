"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";
import { ChannelSidebar } from "@/components/layout/ChannelSidebar";

export default function ServerHomePage() {
  const params = useParams();
  const router = useRouter();
  const { servers } = useApp();
  const serverId = params.serverId as string;
  const server = servers.find((s) => s.id === serverId);

  useEffect(() => {
    if (!server) {
      fetch(`/api/servers/${serverId}`)
        .then((r) => r.json())
        .then((d) => {
          const textChannel = d.server?.channels?.find(
            (c: { type: string }) => c.type === "TEXT"
          );
          if (textChannel) {
            router.replace(`/channels/${serverId}/${textChannel.id}`);
          }
        });
    } else {
      const textChannel = server.channels?.find((c) => c.type === "TEXT");
      if (textChannel) {
        router.replace(`/channels/${serverId}/${textChannel.id}`);
      }
    }
  }, [server, serverId, router]);

  return (
    <>
      <ChannelSidebar server={server} />
      <div className="flex-1 flex items-center justify-center bg-discord-channel text-discord-muted">
        Loading...
      </div>
    </>
  );
}
