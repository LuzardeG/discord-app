"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Hash,
  Volume2,
  ChevronDown,
  ChevronRight,
  Plus,
  Settings,
  LogOut,
  UserPlus,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import type { Server, Channel, Category } from "@/components/providers/AppProvider";

interface ChannelSidebarProps {
  server?: Server | null;
  isDm?: boolean;
}

export function ChannelSidebar({ server, isDm }: ChannelSidebarProps) {
  const { user, socket } = useApp();
  const pathname = usePathname();
  const [serverData, setServerData] = useState<Server | null>(server || null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [showInvite, setShowInvite] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [conversations, setConversations] = useState<
    { id: string; name: string | null; isGroup: boolean; members: { user: { id: string; username: string; avatarUrl: string | null; status: string } }[] }[]
  >([]);

  useEffect(() => {
    if (server?.id) {
      fetch(`/api/servers/${server.id}`)
        .then((r) => r.json())
        .then((d) => setServerData(d.server));
    }
  }, [server?.id]);

  useEffect(() => {
    if (isDm) {
      fetch("/api/conversations")
        .then((r) => r.json())
        .then((d) => setConversations(d.conversations || []));
    }
  }, [isDm]);

  async function createInvite() {
    if (!serverData) return;
    const res = await fetch(`/api/servers/${serverData.id}/invites`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      const data = await res.json();
      setInviteCode(data.invite.code);
      setShowInvite(true);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  function renderChannel(channel: Channel) {
    const href = `/channels/${serverData!.id}/${channel.id}`;
    const isActive = pathname === href;
    const Icon = channel.type === "VOICE" ? Volume2 : Hash;

    return (
      <Link
        key={channel.id}
        href={href}
        className={cn(
          "flex items-center gap-1.5 px-2 py-1.5 mx-2 rounded text-discord-muted hover:text-discord-text hover:bg-discord-hover group",
          isActive && "bg-discord-hover/60 text-white"
        )}
      >
        <Icon size={18} className="flex-shrink-0 opacity-70" />
        <span className="truncate text-sm">{channel.name}</span>
      </Link>
    );
  }

  return (
    <div className="w-60 bg-discord-sidebar flex flex-col flex-shrink-0">
      <div className="h-12 px-4 flex items-center justify-between shadow-md border-b border-black/20 flex-shrink-0">
        <h2 className="font-semibold text-white truncate">
          {isDm ? "Direct Messages" : serverData?.name || "Server"}
        </h2>
        {!isDm && serverData && (
          <div className="flex gap-1">
            <button
              onClick={createInvite}
              className="text-discord-muted hover:text-white p-1"
              title="Invite People"
            >
              <UserPlus size={16} />
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {isDm ? (
          <div className="px-2">
            {conversations.map((conv) => {
              const other = conv.members.find((m) => m.user.id !== user?.userId);
              const name = conv.isGroup
                ? conv.name || conv.members.map((m) => m.user.username).join(", ")
                : other?.user.username || "Unknown";
              const href = `/channels/dm/${conv.id}`;
              return (
                <Link
                  key={conv.id}
                  href={href}
                  className={cn(
                    "flex items-center gap-2 px-2 py-1.5 rounded hover:bg-discord-hover",
                    pathname === href && "bg-discord-hover/60"
                  )}
                >
                  <Avatar
                    src={other?.user.avatarUrl}
                    name={name}
                    size="sm"
                    status={other?.user.status}
                  />
                  <span className="text-sm text-discord-text truncate">{name}</span>
                </Link>
              );
            })}
          </div>
        ) : (
          serverData && (
            <>
              {serverData.categories?.map((cat: Category) => (
                <div key={cat.id}>
                  <button
                    onClick={() =>
                      setCollapsed((p) => ({ ...p, [cat.id]: !p[cat.id] }))
                    }
                    className="flex items-center gap-0.5 px-1 mx-2 text-xs font-semibold text-discord-muted uppercase hover:text-discord-text w-full"
                  >
                    {collapsed[cat.id] ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                    {cat.name}
                  </button>
                  {!collapsed[cat.id] && cat.channels?.map(renderChannel)}
                </div>
              ))}
              {serverData.channels
                ?.filter((c: Channel) => !c.categoryId)
                .map(renderChannel)}
            </>
          )
        )}
      </div>

      <div className="h-[52px] bg-discord-dark px-2 flex items-center gap-2 flex-shrink-0">
        <Avatar
          src={user?.avatarUrl}
          name={user?.username || "?"}
          size="sm"
          status={user?.status}
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">{user?.username}</p>
          <p className="text-xs text-discord-muted truncate">#{user?.userId?.slice(-4)}</p>
        </div>
        <button onClick={handleLogout} className="text-discord-muted hover:text-white p-1">
          <LogOut size={18} />
        </button>
      </div>

      <Modal open={showInvite} onClose={() => setShowInvite(false)} title="Invite Friends">
        <p className="text-discord-muted text-sm mb-3">
          Share this link to invite friends to your server:
        </p>
        <div className="bg-discord-dark rounded p-3 text-sm text-white break-all select-all">
          {typeof window !== "undefined"
            ? `${window.location.origin}/invite/${inviteCode}`
            : `/invite/${inviteCode}`}
        </div>
      </Modal>
    </div>
  );
}
