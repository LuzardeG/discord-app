"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, MessageCircle } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { Modal } from "@/components/ui/Modal";
import { cn, getInitials } from "@/lib/utils";

export function ServerList() {
  const { servers, createServer } = useApp();
  const pathname = usePathname();
  const [showCreate, setShowCreate] = useState(false);
  const [serverName, setServerName] = useState("");
  const [creating, setCreating] = useState(false);

  const activeServerId = pathname.match(/\/channels\/([^/]+)/)?.[1];

  async function handleCreate() {
    if (!serverName.trim()) return;
    setCreating(true);
    await createServer(serverName.trim());
    setCreating(false);
    setServerName("");
    setShowCreate(false);
  }

  return (
    <>
      <div className="w-[72px] bg-discord-darker flex flex-col items-center py-3 gap-2 flex-shrink-0 overflow-y-auto">
        <Link
          href="/channels/dm"
          className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 hover:rounded-xl bg-discord-sidebar hover:bg-discord-accent text-discord-online",
            (activeServerId === "dm" || activeServerId === "@me") && "rounded-xl bg-discord-accent text-white"
          )}
          title="Direct Messages"
        >
          <MessageCircle size={24} />
        </Link>

        <div className="w-8 h-0.5 bg-discord-channel rounded-full" />

        {servers.map((server) => (
          <Link
            key={server.id}
            href={`/channels/${server.id}`}
            className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 hover:rounded-xl bg-discord-sidebar hover:bg-discord-accent text-white font-semibold text-sm overflow-hidden",
              activeServerId === server.id && "rounded-xl bg-discord-accent"
            )}
            title={server.name}
          >
            {server.iconUrl ? (
              <img src={server.iconUrl} alt={server.name} className="w-full h-full object-cover" />
            ) : (
              getInitials(server.name)
            )}
          </Link>
        ))}

        <button
          onClick={() => setShowCreate(true)}
          className="w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 hover:rounded-xl bg-discord-sidebar hover:bg-green-600 text-green-500 hover:text-white"
          title="Add a Server"
        >
          <Plus size={24} />
        </button>
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create a Server">
        <div className="space-y-4">
          <p className="text-discord-muted text-sm">
            Your server is where you and your friends hang out.
          </p>
          <div>
            <label className="block text-xs font-bold text-discord-muted uppercase mb-1.5">
              Server Name
            </label>
            <input
              value={serverName}
              onChange={(e) => setServerName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              className="w-full bg-discord-dark rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-discord-accent"
              placeholder="My Awesome Server"
              autoFocus
            />
          </div>
          <button
            onClick={handleCreate}
            disabled={creating || !serverName.trim()}
            className="w-full bg-discord-accent hover:bg-discord-accent-hover text-white py-2 rounded disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create"}
          </button>
        </div>
      </Modal>
    </>
  );
}
