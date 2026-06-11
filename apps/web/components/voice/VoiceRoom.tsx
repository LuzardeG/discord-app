"use client";

import { useEffect, useState, useCallback } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useTracks,
  useRoomContext,
} from "@livekit/components-react";
import "@livekit/components-styles";
import {
  Mic,
  MicOff,
  Headphones,
  HeadphoneOff,
  Video,
  VideoOff,
  Monitor,
  PhoneOff,
  Volume2,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { Avatar } from "@/components/ui/Avatar";
import { Track } from "livekit-client";

interface VoiceRoomProps {
  channelId: string;
  channelName: string;
  serverId: string;
}

function VoiceControls({ onLeave }: { onLeave: () => void }) {
  const room = useRoomContext();
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);

  async function toggleMute() {
    await room.localParticipant.setMicrophoneEnabled(muted);
    setMuted(!muted);
  }

  async function toggleDeafen() {
    setDeafened(!deafened);
    room.remoteParticipants.forEach((p) => {
      p.audioTrackPublications.forEach((pub) => {
        if (pub.track) pub.track.mediaStreamTrack.enabled = deafened;
      });
    });
  }

  async function toggleCamera() {
    await room.localParticipant.setCameraEnabled(!cameraOn);
    setCameraOn(!cameraOn);
  }

  async function toggleScreenShare() {
    if (screenSharing) {
      await room.localParticipant.setScreenShareEnabled(false);
    } else {
      await room.localParticipant.setScreenShareEnabled(true);
    }
    setScreenSharing(!screenSharing);
  }

  return (
    <div className="flex items-center justify-center gap-3 p-4 bg-discord-dark">
      <button
        onClick={toggleMute}
        className={`p-3 rounded-full ${muted ? "bg-red-500" : "bg-discord-sidebar hover:bg-discord-hover"}`}
        title={muted ? "Unmute" : "Mute"}
      >
        {muted ? <MicOff size={20} /> : <Mic size={20} />}
      </button>
      <button
        onClick={toggleDeafen}
        className={`p-3 rounded-full ${deafened ? "bg-red-500" : "bg-discord-sidebar hover:bg-discord-hover"}`}
        title={deafened ? "Undeafen" : "Deafen"}
      >
        {deafened ? <HeadphoneOff size={20} /> : <Headphones size={20} />}
      </button>
      <button
        onClick={toggleCamera}
        className={`p-3 rounded-full ${cameraOn ? "bg-discord-accent" : "bg-discord-sidebar hover:bg-discord-hover"}`}
        title={cameraOn ? "Turn Off Camera" : "Turn On Camera"}
      >
        {cameraOn ? <Video size={20} /> : <VideoOff size={20} />}
      </button>
      <button
        onClick={toggleScreenShare}
        className={`p-3 rounded-full ${screenSharing ? "bg-discord-accent" : "bg-discord-sidebar hover:bg-discord-hover"}`}
        title="Share Screen"
      >
        <Monitor size={20} />
      </button>
      <button
        onClick={onLeave}
        className="p-3 rounded-full bg-red-600 hover:bg-red-700"
        title="Disconnect"
      >
        <PhoneOff size={20} />
      </button>
    </div>
  );
}

function ParticipantGrid() {
  const tracks = useTracks([
    { source: Track.Source.Camera, withPlaceholder: true },
    { source: Track.Source.ScreenShare, withPlaceholder: false },
  ]);

  if (tracks.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-discord-muted">
        <div className="text-center">
          <Volume2 size={48} className="mx-auto mb-4 opacity-50" />
          <p className="text-lg">Voice Connected</p>
          <p className="text-sm">Others will appear here when they join</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 grid grid-cols-2 gap-2 p-4 overflow-auto">
      {tracks.map((track) => (
        <div key={track.participant.identity} className="relative bg-discord-dark rounded-lg overflow-hidden aspect-video">
          {track.publication?.track ? (
            <video
              ref={(el) => {
                if (el && track.publication?.track) {
                  track.publication.track.attach(el);
                }
              }}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <Avatar
                name={track.participant.name || track.participant.identity}
                size="lg"
              />
            </div>
          )}
          <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-0.5 rounded text-sm">
            {track.participant.name || track.participant.identity}
          </div>
        </div>
      ))}
    </div>
  );
}

export function VoiceRoom({ channelId, channelName, serverId }: VoiceRoomProps) {
  const { socket } = useApp();
  const [token, setToken] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [voiceUsers, setVoiceUsers] = useState<
    { userId: string; username: string; avatarUrl: string | null }[]
  >([]);

  const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;

  const connect = useCallback(async () => {
    const res = await fetch("/api/livekit/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId }),
    });
    if (res.ok) {
      const data = await res.json();
      setToken(data.token);
      setConnected(true);
      socket?.emit("voice:join", { channelId });
    }
  }, [channelId, socket]);

  const disconnect = useCallback(() => {
    socket?.emit("voice:leave", { channelId });
    setToken(null);
    setConnected(false);
  }, [channelId, socket]);

  useEffect(() => {
    connect();
    return () => {
      socket?.emit("voice:leave", { channelId });
    };
  }, [connect, channelId, socket]);

  useEffect(() => {
    if (!socket) return;
    const onVoiceUpdate = (data: {
      channelId: string;
      users: { userId: string; username: string; avatarUrl: string | null }[];
    }) => {
      if (data.channelId === channelId) setVoiceUsers(data.users);
    };
    socket.on("voice:update", onVoiceUpdate);
    return () => {
      socket.off("voice:update", onVoiceUpdate);
    };
  }, [socket, channelId]);

  if (!livekitUrl) {
    return (
      <div className="flex-1 flex flex-col bg-discord-channel">
        <div className="h-12 px-4 flex items-center gap-2 shadow-md border-b border-black/20">
          <Volume2 size={20} className="text-discord-muted" />
          <span className="font-semibold text-white">{channelName}</span>
        </div>
        <div className="flex-1 flex items-center justify-center text-discord-muted p-8 text-center">
          <div>
            <p className="text-lg mb-2">Voice channels require LiveKit configuration</p>
            <p className="text-sm">
              Set LIVEKIT_API_KEY, LIVEKIT_API_SECRET, and NEXT_PUBLIC_LIVEKIT_URL in your .env file.
            </p>
            <p className="text-sm mt-4">
              {voiceUsers.length} user(s) in channel (socket presence only)
            </p>
            <div className="flex justify-center gap-4 mt-4">
              {voiceUsers.map((u) => (
                <div key={u.userId} className="text-center">
                  <Avatar src={u.avatarUrl} name={u.username} size="lg" />
                  <p className="text-sm mt-1">{u.username}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex-1 flex items-center justify-center bg-discord-channel text-discord-muted">
        Connecting to voice...
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-discord-channel min-w-0">
      <div className="h-12 px-4 flex items-center gap-2 shadow-md border-b border-black/20 flex-shrink-0">
        <Volume2 size={20} className="text-discord-muted" />
        <span className="font-semibold text-white">{channelName}</span>
        <span className="text-sm text-discord-muted ml-2">
          {voiceUsers.length} connected
        </span>
      </div>

      <LiveKitRoom
        serverUrl={livekitUrl}
        token={token}
        connect={true}
        audio={true}
        video={false}
        onDisconnected={disconnect}
        className="flex-1 flex flex-col"
      >
        <RoomAudioRenderer />
        <ParticipantGrid />
        <VoiceControls onLeave={disconnect} />
      </LiveKitRoom>
    </div>
  );
}
