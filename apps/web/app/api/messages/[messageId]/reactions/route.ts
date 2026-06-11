import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { reactionSchema } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { isChannelMember } from "@/lib/permissions";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

type Params = { params: Promise<{ messageId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const { messageId } = await params;
    const message = await prisma.message.findUnique({ where: { id: messageId } });
    if (!message) return jsonError("Not found", 404);
    if (!(await isChannelMember(session.userId, message.channelId))) {
      return jsonError("Forbidden", 403);
    }

    const body = reactionSchema.parse(await req.json());
    const existing = await prisma.reaction.findUnique({
      where: {
        messageId_userId_emoji: {
          messageId,
          userId: session.userId,
          emoji: body.emoji,
        },
      },
    });

    if (existing) {
      await prisma.reaction.delete({ where: { id: existing.id } });
    } else {
      await prisma.reaction.create({
        data: { messageId, userId: session.userId, emoji: body.emoji },
      });
    }

    const reactions = await prisma.reaction.findMany({
      where: { messageId },
      include: { user: { select: { id: true } } },
    });

    const grouped = reactions.reduce(
      (acc, r) => {
        if (!acc[r.emoji]) acc[r.emoji] = [];
        acc[r.emoji].push(r.user.id);
        return acc;
      },
      {} as Record<string, string[]>
    );

    return jsonOk({
      reactions: Object.entries(grouped).map(([emoji, users]) => ({
        emoji,
        count: users.length,
        users,
        reacted: users.includes(session.userId),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
