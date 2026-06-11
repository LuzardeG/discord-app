import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { editMessageSchema, Permission } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { checkPermission } from "@/lib/permissions";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";
import { getIO } from "@/lib/socket/server";
import { formatMessage } from "@/lib/socket/handlers";

type Params = { params: Promise<{ messageId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const { messageId } = await params;
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: { channel: true },
    });
    if (!message) return jsonError("Not found", 404);

    const isAuthor = message.authorId === session.userId;
    const canManage = await checkPermission(
      session.userId,
      message.channel.serverId,
      Permission.MANAGE_MESSAGES
    );
    if (!isAuthor && !canManage) return jsonError("Forbidden", 403);

    const body = editMessageSchema.parse(await req.json());
    const updated = await prisma.message.update({
      where: { id: messageId },
      data: { content: body.content, editedAt: new Date() },
      include: {
        author: { select: { id: true, username: true, avatarUrl: true } },
        attachments: true,
        reactions: true,
      },
    });

    const io = getIO();
    if (io) {
      const formatted = await formatMessage(updated.id, session.userId);
      if (formatted) {
        io.to(`channel:${message.channelId}`).emit("message:updated", formatted);
      }
    }

    return jsonOk({ message: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { messageId } = await params;
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: { channel: true },
  });
  if (!message) return jsonError("Not found", 404);

  const isAuthor = message.authorId === session.userId;
  const canManage = await checkPermission(
    session.userId,
    message.channel.serverId,
    Permission.MANAGE_MESSAGES
  );
  if (!isAuthor && !canManage) return jsonError("Forbidden", 403);

  await prisma.message.delete({ where: { id: messageId } });

  const io = getIO();
  if (io) {
    io.to(`channel:${message.channelId}`).emit("message:deleted", {
      id: messageId,
      channelId: message.channelId,
    });
  }

  return jsonOk({ success: true, channelId: message.channelId });
}
