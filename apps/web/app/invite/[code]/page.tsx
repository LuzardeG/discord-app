"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

export default function InvitePage() {
  const params = useParams();
  const router = useRouter();
  const code = params.code as string;
  const [invite, setInvite] = useState<{
    server: { id: string; name: string; iconUrl: string | null };
  } | null>(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    fetch(`/api/invites/${code}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setInvite(d.invite);
      });
  }, [code]);

  async function handleJoin() {
    setJoining(true);
    const res = await fetch(`/api/invites/${code}`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      router.push(`/channels/${data.serverId}`);
    } else if (res.status === 401) {
      router.push(`/login?redirect=/invite/${code}`);
    } else {
      setError(data.error);
      setJoining(false);
    }
  }

  if (error && !invite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-discord-darker">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Invite Invalid</h1>
          <p className="text-discord-muted mb-4">{error}</p>
          <Link href="/login" className="text-discord-accent hover:underline">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  if (!invite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-discord-darker text-discord-muted">
        Loading invite...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-discord-darker">
      <div className="bg-discord-sidebar rounded-lg p-8 max-w-md w-full text-center shadow-2xl">
        <div className="w-20 h-20 bg-discord-accent rounded-full flex items-center justify-center text-2xl font-bold text-white mx-auto mb-4">
          {invite.server.name.slice(0, 2).toUpperCase()}
        </div>
        <p className="text-discord-muted text-sm mb-1">You&apos;ve been invited to join</p>
        <h1 className="text-2xl font-bold text-white mb-6">{invite.server.name}</h1>
        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
        <button
          onClick={handleJoin}
          disabled={joining}
          className="w-full bg-discord-accent hover:bg-discord-accent-hover text-white font-medium py-3 rounded transition-colors disabled:opacity-50"
        >
          {joining ? "Joining..." : "Accept Invite"}
        </button>
      </div>
    </div>
  );
}
