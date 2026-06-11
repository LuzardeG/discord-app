import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { getSession } from "@/lib/auth";
import { isChannelMember } from "@/lib/permissions";
import { jsonOk, jsonError } from "@/lib/api";

type Params = { params: Promise<{ channelId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { channelId } = await params;
  if (!(await isChannelMember(session.userId, channelId))) {
    return jsonError("Forbidden", 403);
  }

  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor");
  const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);

  const messages = await prisma.message.findMany({
    where: { channelId },
    take: limit,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: { createdAt: "desc" },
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

  const formatted = messages.reverse().map((msg) => {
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
        reacted: data.users.includes(session.userId),
      })),
      attachments: msg.attachments,
    };
  });

  return jsonOk({
    messages: formatted,
    nextCursor: messages.length === limit ? messages[0]?.id : null,
  });
}
