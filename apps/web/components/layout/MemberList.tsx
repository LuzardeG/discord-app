"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import type { Member } from "@/components/providers/AppProvider";

interface MemberListProps {
  serverId: string;
}

export function MemberList({ serverId }: MemberListProps) {
  const [members, setMembers] = useState<Member[]>([]);

  useEffect(() => {
    fetch(`/api/servers/${serverId}`)
      .then((r) => r.json())
      .then((d) => setMembers(d.server?.members || []));
  }, [serverId]);

  const online = members.filter((m) => m.user.status !== "OFFLINE");
  const offline = members.filter((m) => m.user.status === "OFFLINE");

  return (
    <div className="w-60 bg-discord-sidebar flex-shrink-0 overflow-y-auto py-4 px-2 hidden lg:block">
      {online.length > 0 && (
        <>
          <p className="text-xs font-semibold text-discord-muted uppercase px-2 mb-1">
            Online — {online.length}
          </p>
          {online.map((m) => (
            <div key={m.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-discord-hover">
              <Avatar
                src={m.user.avatarUrl}
                name={m.user.username}
                size="sm"
                status={m.user.status}
              />
              <span className="text-sm text-discord-muted hover:text-discord-text truncate">
                {m.user.username}
              </span>
            </div>
          ))}
        </>
      )}
      {offline.length > 0 && (
        <>
          <p className="text-xs font-semibold text-discord-muted uppercase px-2 mb-1 mt-4">
            Offline — {offline.length}
          </p>
          {offline.map((m) => (
            <div key={m.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-discord-hover opacity-50">
              <Avatar
                src={m.user.avatarUrl}
                name={m.user.username}
                size="sm"
                status="OFFLINE"
              />
              <span className="text-sm text-discord-muted truncate">{m.user.username}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
