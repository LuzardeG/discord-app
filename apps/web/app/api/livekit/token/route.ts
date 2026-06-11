import { NextRequest } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { prisma } from "@discord/database";
import { getSession } from "@/lib/auth";
import { isChannelMember } from "@/lib/permissions";
import { jsonOk, jsonError } from "@/lib/api";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { channelId } = await req.json();
  if (!channelId) return jsonError("channelId required", 400);

  const channel = await prisma.channel.findUnique({ where: { id: channelId } });
  if (!channel || channel.type !== "VOICE") {
    return jsonError("Invalid voice channel", 400);
  }
  if (!(await isChannelMember(session.userId, channelId))) {
    return jsonError("Forbidden", 403);
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!apiKey || !apiSecret) {
    return jsonError("LiveKit not configured", 503);
  }

  const roomName = `voice-${channelId}`;
  const at = new AccessToken(apiKey, apiSecret, {
    identity: session.userId,
    name: session.username,
    ttl: "1h",
  });
  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
  });

  const token = await at.toJwt();
  return jsonOk({ token, roomName });
}
