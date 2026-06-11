"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";
import { ChannelSidebar } from "@/components/layout/ChannelSidebar";
import { ChatArea } from "@/components/chat/ChatArea";
import { VoiceRoom } from "@/components/voice/VoiceRoom";
import { MemberList } from "@/components/layout/MemberList";

export default function ChannelPage() {
  const params = useParams();
  const { servers } = useApp();
  const serverId = params.serverId as string;
  const channelId = params.channelId as string;
  const [channel, setChannel] = useState<{
    id: string;
    name: string;
    type: "TEXT" | "VOICE";
  } | null>(null);

  const server = servers.find((s) => s.id === serverId);

  useEffect(() => {
    fetch(`/api/servers/${serverId}`)
      .then((r) => r.json())
      .then((d) => {
        const allChannels = [
          ...(d.server?.channels || []),
          ...(d.server?.categories?.flatMap(
            (c: { channels: { id: string; name: string; type: string }[] }) => c.channels
          ) || []),
        ];
        const ch = allChannels.find((c: { id: string }) => c.id === channelId);
        if (ch) setChannel(ch);
      });
  }, [serverId, channelId]);

  if (!channel) {
    return (
      <>
        <ChannelSidebar server={server} />
        <div className="flex-1 flex items-center justify-center bg-discord-channel text-discord-muted">
          Loading...
        </div>
      </>
    );
  }

  return (
    <>
      <ChannelSidebar server={server} />
      {channel.type === "VOICE" ? (
        <VoiceRoom
          channelId={channelId}
          channelName={channel.name}
          serverId={serverId}
        />
      ) : (
        <ChatArea
          channelId={channelId}
          channelName={channel.name}
          serverId={serverId}
        />
      )}
      <MemberList serverId={serverId} />
    </>
  );
}
