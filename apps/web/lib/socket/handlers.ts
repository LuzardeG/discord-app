import { Server, Socket } from "socket.io";
import { prisma } from "@discord/database";
import { verifyToken } from "../auth";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  MessagePayload,
  DmPayload,
} from "./types";

type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type AppServer = Server<ClientToServerEvents, ServerToClientEvents>;

const voiceRooms = new Map<string, Set<string>>();

async function formatMessage(messageId: string, userId?: string): Promise<MessagePayload | null> {
  const msg = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      author: { select: { id: true, username: true, avatarUrl: true } },
      replyTo: {
        select: {
          id: true,
          content: true,
          author: { select: { username: true } },
        },
      },
      reactions: { include: { user: { select: { id: true } } } },
      attachments: true,
    },
  });
  if (!msg) return null;

  const reactionMap = new Map<string, { count: number; users: string[] }>();
  for (const r of msg.reactions) {
    const existing = reactionMap.get(r.emoji) || { count: 0, users: [] };
    existing.count++;
    existing.users.push(r.user.id);
    reactionMap.set(r.emoji, existing);
  }

  return {
    id: msg.id,
    channelId: msg.channelId,
    content: msg.content,
    replyToId: msg.replyToId,
    editedAt: msg.editedAt?.toISOString() ?? null,
    createdAt: msg.createdAt.toISOString(),
    author: msg.author,
    replyTo: msg.replyTo,
    reactions: Array.from(reactionMap.entries()).map(([emoji, data]) => ({
      emoji,
      count: data.count,
      users: data.users,
      reacted: userId ? data.users.includes(userId) : false,
    })),
    attachments: msg.attachments.map((a) => ({
      id: a.id,
      url: a.url,
      filename: a.filename,
      mimeType: a.mimeType,
    })),
  };
}

async function formatDm(messageId: string): Promise<DmPayload | null> {
  const msg = await prisma.directMessage.findUnique({
    where: { id: messageId },
    include: {
      author: { select: { id: true, username: true, avatarUrl: true } },
    },
  });
  if (!msg) return null;
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    content: msg.content,
    replyToId: msg.replyToId,
    editedAt: msg.editedAt?.toISOString() ?? null,
    createdAt: msg.createdAt.toISOString(),
    author: msg.author,
  };
}

function broadcastVoiceUpdate(io: AppServer, channelId: string) {
  const users = voiceRooms.get(channelId);
  if (!users) return;
  Promise.all(
    Array.from(users).map(async (userId) => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true, avatarUrl: true },
      });
      return user
        ? { userId: user.id, username: user.username, avatarUrl: user.avatarUrl }
        : null;
    })
  ).then((resolved) => {
    io.to(`voice:${channelId}`).emit("voice:update", {
      channelId,
      users: resolved.filter(Boolean) as {
        userId: string;
        username: string;
        avatarUrl: string | null;
      }[],
    });
  });
}

export function setupSocketHandlers(io: AppServer) {
  io.use(async (socket, next) => {
    let token =
      socket.handshake.auth.token ||
      socket.handshake.headers.authorization?.replace("Bearer ", "");

    if (!token && socket.handshake.headers.cookie) {
      const match = socket.handshake.headers.cookie.match(/discord_token=([^;]+)/);
      token = match?.[1];
    }

    if (!token) return next(new Error("Unauthorized"));

    const payload = verifyToken(token as string);
    if (!payload) return next(new Error("Unauthorized"));

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, username: true, avatarUrl: true },
    });
    if (!user) return next(new Error("Unauthorized"));

    socket.data.user = user;
    next();
  });

  io.on("connection", (socket: AppSocket) => {
    const user = socket.data.user as {
      id: string;
      username: string;
      avatarUrl: string | null;
    };

    prisma.user
      .update({ where: { id: user.id }, data: { status: "ONLINE" } })
      .then(() => {
        io.emit("presence:sync", { userId: user.id, status: "ONLINE" });
      });

    socket.on("channel:join", async ({ channelId }) => {
      const channel = await prisma.channel.findUnique({
        where: { id: channelId },
        select: { serverId: true },
      });
      if (!channel) return;

      const member = await prisma.serverMember.findUnique({
        where: { userId_serverId: { userId: user.id, serverId: channel.serverId } },
      });
      if (!member) return;

      socket.join(`channel:${channelId}`);
    });

    socket.on("channel:leave", ({ channelId }) => {
      socket.leave(`channel:${channelId}`);
    });

    socket.on("conversation:join", async ({ conversationId }) => {
      const member = await prisma.directConversationMember.findUnique({
        where: {
          conversationId_userId: { conversationId, userId: user.id },
        },
      });
      if (!member) return;
      socket.join(`dm:${conversationId}`);
    });

    socket.on("conversation:leave", ({ conversationId }) => {
      socket.leave(`dm:${conversationId}`);
    });

    socket.on("message:send", async ({ channelId, content, replyToId, attachmentIds }) => {
      const channel = await prisma.channel.findUnique({
        where: { id: channelId },
        select: { serverId: true, type: true },
      });
      if (!channel || channel.type !== "TEXT") return;

      const member = await prisma.serverMember.findUnique({
        where: { userId_serverId: { userId: user.id, serverId: channel.serverId } },
      });
      if (!member) return;

      const message = await prisma.message.create({
        data: {
          channelId,
          authorId: user.id,
          content,
          replyToId: replyToId || null,
        },
      });

      if (attachmentIds?.length) {
        await prisma.attachment.updateMany({
          where: {
            id: { in: attachmentIds },
            uploaderId: user.id,
            messageId: null,
          },
          data: { messageId: message.id },
        });
      }

      const formatted = await formatMessage(message.id, user.id);
      if (formatted) {
        io.to(`channel:${channelId}`).emit("message:new", formatted);
      }
    });

    socket.on("dm:send", async ({ conversationId, content, replyToId }) => {
      const member = await prisma.directConversationMember.findUnique({
        where: {
          conversationId_userId: { conversationId, userId: user.id },
        },
      });
      if (!member) return;

      const message = await prisma.directMessage.create({
        data: {
          conversationId,
          authorId: user.id,
          content,
          replyToId: replyToId || null,
        },
      });

      const formatted = await formatDm(message.id);
      if (formatted) {
        io.to(`dm:${conversationId}`).emit("dm:new", formatted);
      }
    });

    socket.on("typing:start", async ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit("typing:update", {
        channelId,
        userId: user.id,
        username: user.username,
      });
    });

    socket.on("typing:stop", ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit("typing:stop", {
        channelId,
        userId: user.id,
        username: user.username,
      });
    });

    socket.on("presence:update", async ({ status }) => {
      await prisma.user.update({
        where: { id: user.id },
        data: { status: status as "ONLINE" | "IDLE" | "DND" | "OFFLINE" },
      });
      io.emit("presence:sync", { userId: user.id, status });
    });

    socket.on("voice:join", async ({ channelId }) => {
      const channel = await prisma.channel.findUnique({
        where: { id: channelId },
        select: { serverId: true, type: true },
      });
      if (!channel || channel.type !== "VOICE") return;

      const member = await prisma.serverMember.findUnique({
        where: { userId_serverId: { userId: user.id, serverId: channel.serverId } },
      });
      if (!member) return;

      socket.join(`voice:${channelId}`);
      if (!voiceRooms.has(channelId)) voiceRooms.set(channelId, new Set());
      voiceRooms.get(channelId)!.add(user.id);
      broadcastVoiceUpdate(io, channelId);
    });

    socket.on("voice:leave", ({ channelId }) => {
      socket.leave(`voice:${channelId}`);
      voiceRooms.get(channelId)?.delete(user.id);
      broadcastVoiceUpdate(io, channelId);
    });

    socket.on("disconnect", async () => {
      await prisma.user.update({
        where: { id: user.id },
        data: { status: "OFFLINE" },
      });
      io.emit("presence:sync", { userId: user.id, status: "OFFLINE" });

      for (const [channelId, users] of voiceRooms.entries()) {
        if (users.delete(user.id)) {
          broadcastVoiceUpdate(io, channelId);
        }
      }
    });
  });
}

export { formatMessage, formatDm, voiceRooms };
