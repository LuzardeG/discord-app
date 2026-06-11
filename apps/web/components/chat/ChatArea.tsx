"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Hash,
  Send,
  Paperclip,
  Smile,
  Reply,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { Avatar } from "@/components/ui/Avatar";
import { cn, formatMessageTime } from "@/lib/utils";
import type { MessagePayload } from "@/lib/socket/types";

interface ChatAreaProps {
  channelId: string;
  channelName: string;
  serverId?: string;
}

export function ChatArea({ channelId, channelName, serverId }: ChatAreaProps) {
  const { user, socket } = useApp();
  const [messages, setMessages] = useState<MessagePayload[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState<string[]>([]);
  const [replyTo, setReplyTo] = useState<MessagePayload | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [pendingFiles, setPendingFiles] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    fetch(`/api/channels/${channelId}/messages`)
      .then((r) => r.json())
      .then((d) => {
        setMessages(d.messages || []);
        setTimeout(scrollToBottom, 100);
      });
  }, [channelId, scrollToBottom]);

  useEffect(() => {
    if (!socket) return;

    socket.emit("channel:join", { channelId });

    const onNew = (msg: MessagePayload) => {
      if (msg.channelId === channelId) {
        setMessages((prev) => [...prev, msg]);
        scrollToBottom();
      }
    };

    const onUpdated = (msg: MessagePayload) => {
      if (msg.channelId === channelId) {
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
      }
    };

    const onDeleted = ({ id, channelId: cid }: { id: string; channelId: string }) => {
      if (cid === channelId) setMessages((prev) => prev.filter((m) => m.id !== id));
    };

    const onTyping = ({ channelId: cid, username }: { channelId: string; username: string }) => {
      if (cid === channelId) setTyping((prev) => [...new Set([...prev, username])]);
    };

    const onTypingStop = ({ channelId: cid, username }: { channelId: string; username: string }) => {
      if (cid === channelId) {
        setTyping((prev) => prev.filter((u) => u !== username));
      }
    };

    socket.on("message:new", onNew);
    socket.on("message:updated", onUpdated);
    socket.on("message:deleted", onDeleted);
    socket.on("typing:update", onTyping);
    socket.on("typing:stop", onTypingStop);

    return () => {
      socket.emit("channel:leave", { channelId });
      socket.off("message:new", onNew);
      socket.off("message:updated", onUpdated);
      socket.off("message:deleted", onDeleted);
      socket.off("typing:update", onTyping);
      socket.off("typing:stop", onTypingStop);
    };
  }, [socket, channelId, scrollToBottom]);

  function handleTyping() {
    if (!socket) return;
    socket.emit("typing:start", { channelId });
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit("typing:stop", { channelId });
    }, 3000);
  }

  async function handleSend() {
    if (!input.trim() && pendingFiles.length === 0) return;
    if (!socket) return;

    socket.emit("message:send", {
      channelId,
      content: input.trim() || " ",
      replyToId: replyTo?.id,
      attachmentIds: pendingFiles.length ? pendingFiles : undefined,
    });

    setInput("");
    setReplyTo(null);
    setPendingFiles([]);
    socket.emit("typing:stop", { channelId });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (res.ok) {
      const data = await res.json();
      setPendingFiles((prev) => [...prev, data.attachment.id]);
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleReaction(messageId: string, emoji: string) {
    await fetch(`/api/messages/${messageId}/reactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji }),
    });
  }

  async function handleEdit(messageId: string) {
    await fetch(`/api/messages/${messageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editContent }),
    });
    setEditingId(null);
    setEditContent("");
  }

  async function handleDelete(messageId: string) {
    await fetch(`/api/messages/${messageId}`, { method: "DELETE" });
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  }

  return (
    <div className="flex-1 flex flex-col bg-discord-channel min-w-0">
      <div className="h-12 px-4 flex items-center gap-2 shadow-md border-b border-black/20 flex-shrink-0">
        <Hash size={20} className="text-discord-muted" />
        <span className="font-semibold text-white">{channelName}</span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.map((msg, i) => {
          const showHeader =
            i === 0 || messages[i - 1].author.id !== msg.author.id;
          const isOwn = msg.author.id === user?.userId;

          return (
            <div
              key={msg.id}
              className="group flex gap-4 py-0.5 px-2 -mx-2 rounded hover:bg-discord-hover/30 relative"
            >
              {showHeader ? (
                <Avatar
                  src={msg.author.avatarUrl}
                  name={msg.author.username}
                  size="md"
                  className="mt-1"
                />
              ) : (
                <div className="w-10 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                {showHeader && (
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold text-white hover:underline cursor-pointer">
                      {msg.author.username}
                    </span>
                    <span className="text-xs text-discord-muted">
                      {formatMessageTime(msg.createdAt)}
                      {msg.editedAt && " (edited)"}
                    </span>
                  </div>
                )}
                {!showHeader && (
                  <span className="absolute left-2 top-1 text-xs text-discord-muted opacity-0 group-hover:opacity-100">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                )}

                {msg.replyTo && (
                  <div className="flex items-center gap-1 text-xs text-discord-muted mb-1 border-l-2 border-discord-muted pl-2">
                    <Reply size={12} />
                    <span className="font-semibold">{msg.replyTo.author.username}</span>
                    <span className="truncate">{msg.replyTo.content}</span>
                  </div>
                )}

                {editingId === msg.id ? (
                  <div className="flex gap-2 mt-1">
                    <input
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="flex-1 bg-discord-dark rounded px-2 py-1 text-white text-sm"
                      autoFocus
                      onKeyDown={(e) => e.key === "Enter" && handleEdit(msg.id)}
                    />
                    <button
                      onClick={() => handleEdit(msg.id)}
                      className="text-discord-accent text-sm"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <p className="text-discord-text text-sm break-words whitespace-pre-wrap">
                    {msg.content}
                  </p>
                )}

                {msg.attachments?.map((att) => (
                  <div key={att.id} className="mt-1">
                    {att.mimeType.startsWith("image/") ? (
                      <img
                        src={att.url}
                        alt={att.filename}
                        className="max-w-md max-h-80 rounded mt-1"
                      />
                    ) : (
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline text-sm"
                      >
                        {att.filename}
                      </a>
                    )}
                  </div>
                ))}

                {msg.reactions?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {msg.reactions.map((r) => (
                      <button
                        key={r.emoji}
                        onClick={() => handleReaction(msg.id, r.emoji)}
                        className={cn(
                          "flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs border",
                          r.reacted
                            ? "border-discord-accent bg-discord-accent/20"
                            : "border-discord-muted/30 hover:border-discord-muted"
                        )}
                      >
                        {r.emoji} {r.count}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="absolute right-2 -top-3 hidden group-hover:flex bg-discord-sidebar border border-discord-dark rounded shadow">
                <button
                  onClick={() => handleReaction(msg.id, "👍")}
                  className="p-1.5 hover:bg-discord-hover text-discord-muted hover:text-white"
                >
                  <Smile size={16} />
                </button>
                <button
                  onClick={() => setReplyTo(msg)}
                  className="p-1.5 hover:bg-discord-hover text-discord-muted hover:text-white"
                >
                  <Reply size={16} />
                </button>
                {isOwn && (
                  <>
                    <button
                      onClick={() => {
                        setEditingId(msg.id);
                        setEditContent(msg.content);
                      }}
                      className="p-1.5 hover:bg-discord-hover text-discord-muted hover:text-white"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(msg.id)}
                      className="p-1.5 hover:bg-discord-hover text-red-400"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {typing.length > 0 && (
        <div className="px-4 text-xs text-discord-muted">
          <strong>{typing.join(", ")}</strong> {typing.length === 1 ? "is" : "are"} typing...
        </div>
      )}

      <div className="px-4 pb-6 flex-shrink-0">
        {replyTo && (
          <div className="flex items-center gap-2 bg-discord-sidebar rounded-t px-3 py-1.5 text-sm">
            <Reply size={14} className="text-discord-muted" />
            <span className="text-discord-muted">Replying to</span>
            <span className="font-semibold text-white">{replyTo.author.username}</span>
            <span className="text-discord-muted truncate flex-1">{replyTo.content}</span>
            <button onClick={() => setReplyTo(null)}>
              <X size={14} className="text-discord-muted" />
            </button>
          </div>
        )}
        <div className="flex items-center bg-discord-sidebar rounded-lg px-4">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="text-discord-muted hover:text-white p-1"
          >
            <Paperclip size={20} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileUpload}
          />
          <input
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              handleTyping();
            }}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder={`Message #${channelName}`}
            className="flex-1 bg-transparent py-3 px-2 text-discord-text placeholder:text-discord-muted focus:outline-none"
          />
          <button
            onClick={handleSend}
            className="text-discord-muted hover:text-discord-accent p-1"
          >
            <Send size={20} />
          </button>
        </div>
        {pendingFiles.length > 0 && (
          <p className="text-xs text-discord-muted mt-1">
            {pendingFiles.length} file(s) attached
          </p>
        )}
      </div>
    </div>
  );
}
