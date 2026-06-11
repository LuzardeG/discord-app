"use client";

import { useState, useEffect, useRef } from "react";
import { Send } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { Avatar } from "@/components/ui/Avatar";
import { formatMessageTime } from "@/lib/utils";
import type { DmPayload } from "@/lib/socket/types";

interface DmChatAreaProps {
  conversationId: string;
  title: string;
}

export function DmChatArea({ conversationId, title }: DmChatAreaProps) {
  const { user, socket } = useApp();
  const [messages, setMessages] = useState<DmPayload[]>([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/conversations/${conversationId}/messages`)
      .then((r) => r.json())
      .then((d) => setMessages(d.messages || []));
  }, [conversationId]);

  useEffect(() => {
    if (!socket) return;
    socket.emit("conversation:join", { conversationId });

    const onNew = (msg: DmPayload) => {
      if (msg.conversationId === conversationId) {
        setMessages((prev) => [...prev, msg]);
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    };

    socket.on("dm:new", onNew);
    return () => {
      socket.emit("conversation:leave", { conversationId });
      socket.off("dm:new", onNew);
    };
  }, [socket, conversationId]);

  function handleSend() {
    if (!input.trim() || !socket) return;
    socket.emit("dm:send", { conversationId, content: input.trim() });
    setInput("");
  }

  return (
    <div className="flex-1 flex flex-col bg-discord-channel min-w-0">
      <div className="h-12 px-4 flex items-center gap-2 shadow-md border-b border-black/20">
        <span className="font-semibold text-white">@{title}</span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.map((msg, i) => {
          const showHeader =
            i === 0 || messages[i - 1].author.id !== msg.author.id;
          return (
            <div key={msg.id} className="flex gap-4 py-0.5 px-2">
              {showHeader ? (
                <Avatar src={msg.author.avatarUrl} name={msg.author.username} size="md" className="mt-1" />
              ) : (
                <div className="w-10" />
              )}
              <div>
                {showHeader && (
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold text-white">{msg.author.username}</span>
                    <span className="text-xs text-discord-muted">
                      {formatMessageTime(msg.createdAt)}
                    </span>
                  </div>
                )}
                <p className="text-discord-text text-sm">{msg.content}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="px-4 pb-6">
        <div className="flex items-center bg-discord-sidebar rounded-lg px-4">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={`Message @${title}`}
            className="flex-1 bg-transparent py-3 text-discord-text placeholder:text-discord-muted focus:outline-none"
          />
          <button onClick={handleSend} className="text-discord-muted hover:text-discord-accent">
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
