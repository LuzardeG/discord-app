"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Check, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";

interface Friend {
  id: string;
  username: string;
  avatarUrl: string | null;
  status: string;
}

interface PendingRequest {
  id: string;
  sender: { id: string; username: string; avatarUrl: string | null };
}

export function FriendsPanel() {
  const router = useRouter();
  const [tab, setTab] = useState<"online" | "all" | "pending">("online");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pending, setPending] = useState<PendingRequest[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadFriends();
  }, []);

  async function loadFriends() {
    const res = await fetch("/api/friends");
    if (res.ok) {
      const data = await res.json();
      setFriends(data.friends || []);
      setPending(data.pendingRequests || []);
    }
  }

  async function sendRequest() {
    setError("");
    const res = await fetch("/api/friends/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setUsername("");
    setShowAdd(false);
  }

  async function acceptRequest(requestId: string) {
    await fetch(`/api/friends/${requestId}/accept`, { method: "POST" });
    loadFriends();
  }

  async function startDm(friendId: string) {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: friendId }),
    });
    if (res.ok) {
      const data = await res.json();
      router.push(`/channels/dm/${data.conversation.id}`);
    }
  }

  const onlineFriends = friends.filter((f) => f.status !== "OFFLINE");
  const displayFriends = tab === "online" ? onlineFriends : friends;

  return (
    <div className="flex-1 flex flex-col bg-discord-channel min-w-0">
      <div className="h-12 px-4 flex items-center shadow-md border-b border-black/20 flex-shrink-0">
        <span className="font-semibold text-white">Friends</span>
      </div>

      <div className="px-4 py-2 flex gap-2 border-b border-black/20">
        {(["online", "all", "pending"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1 rounded text-sm font-medium ${
              tab === t
                ? "bg-discord-hover text-white"
                : "text-discord-muted hover:text-discord-text"
            }`}
          >
            {t === "online" ? `Online (${onlineFriends.length})` : t === "all" ? "All" : `Pending (${pending.length})`}
          </button>
        ))}
        <button
          onClick={() => setShowAdd(true)}
          className="ml-auto flex items-center gap-1 bg-discord-accent hover:bg-discord-accent-hover text-white text-sm px-3 py-1 rounded"
        >
          <UserPlus size={16} />
          Add Friend
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === "pending" ? (
          pending.length === 0 ? (
            <p className="text-discord-muted text-center mt-8">No pending requests</p>
          ) : (
            pending.map((req) => (
              <div
                key={req.id}
                className="flex items-center gap-3 p-3 rounded hover:bg-discord-hover"
              >
                <Avatar src={req.sender.avatarUrl} name={req.sender.username} size="md" />
                <span className="flex-1 font-semibold text-white">{req.sender.username}</span>
                <button
                  onClick={() => acceptRequest(req.id)}
                  className="p-2 bg-discord-accent rounded-full hover:bg-discord-accent-hover"
                >
                  <Check size={16} />
                </button>
              </div>
            ))
          )
        ) : displayFriends.length === 0 ? (
          <p className="text-discord-muted text-center mt-8">
            {tab === "online" ? "No friends online" : "No friends yet — add some!"}
          </p>
        ) : (
          <>
            <p className="text-xs font-semibold text-discord-muted uppercase mb-2">
              {tab === "online" ? `Online — ${displayFriends.length}` : `All Friends — ${displayFriends.length}`}
            </p>
            {displayFriends.map((friend) => (
              <div
                key={friend.id}
                className="flex items-center gap-3 p-3 rounded hover:bg-discord-hover cursor-pointer"
                onClick={() => startDm(friend.id)}
              >
                <Avatar
                  src={friend.avatarUrl}
                  name={friend.username}
                  size="md"
                  status={friend.status}
                />
                <div>
                  <p className="font-semibold text-white">{friend.username}</p>
                  <p className="text-xs text-discord-muted capitalize">
                    {friend.status.toLowerCase()}
                  </p>
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Friend">
        <div className="space-y-4">
          <p className="text-discord-muted text-sm">
            Enter your friend&apos;s username to send a request.
          </p>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendRequest()}
            className="w-full bg-discord-dark rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-discord-accent"
            placeholder="username"
            autoFocus
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            onClick={sendRequest}
            disabled={!username.trim()}
            className="w-full bg-discord-accent hover:bg-discord-accent-hover text-white py-2 rounded disabled:opacity-50"
          >
            Send Friend Request
          </button>
        </div>
      </Modal>
    </div>
  );
}
