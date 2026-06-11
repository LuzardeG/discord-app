"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ChannelSidebar } from "@/components/layout/ChannelSidebar";
import { DmChatArea } from "@/components/chat/DmChatArea";

export default function DmConversationPage() {
  const params = useParams();
  const conversationId = params.conversationId as string;
  const [title, setTitle] = useState("");

  useEffect(() => {
    fetch("/api/conversations")
      .then((r) => r.json())
      .then((d) => {
        const conv = d.conversations?.find(
          (c: { id: string }) => c.id === conversationId
        );
        if (conv) {
          const other = conv.members?.find(
            (m: { user: { id: string } }) => m.user.id !== conv.members[0]?.user?.id
          );
          setTitle(
            conv.isGroup
              ? conv.name || "Group Chat"
              : other?.user?.username || "DM"
          );
        }
      });
  }, [conversationId]);

  return (
    <>
      <ChannelSidebar isDm />
      <DmChatArea conversationId={conversationId} title={title} />
    </>
  );
}
