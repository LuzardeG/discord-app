import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError } from "@/lib/api";

type Params = { params: Promise<{ conversationId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { conversationId } = await params;
  const member = await prisma.directConversationMember.findUnique({
    where: {
      conversationId_userId: { conversationId, userId: session.userId },
    },
  });
  if (!member) return jsonError("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor");
  const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);

  const messages = await prisma.directMessage.findMany({
    where: { conversationId },
    take: limit,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { id: true, username: true, avatarUrl: true } },
    },
  });

  return jsonOk({
    messages: messages.reverse().map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
      editedAt: m.editedAt?.toISOString() ?? null,
    })),
    nextCursor: messages.length === limit ? messages[0]?.id : null,
  });
}
