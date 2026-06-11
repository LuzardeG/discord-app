import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { createDmSchema } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const conversations = await prisma.directConversation.findMany({
    where: { members: { some: { userId: session.userId } } },
    include: {
      members: {
        include: {
          user: { select: { id: true, username: true, avatarUrl: true, status: true } },
        },
      },
      messages: {
        take: 1,
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { id: true, username: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return jsonOk({ conversations });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const body = createDmSchema.parse(await req.json());
    if (body.userId === session.userId) {
      return jsonError("Cannot DM yourself", 400);
    }

    const target = await prisma.user.findUnique({ where: { id: body.userId } });
    if (!target) return jsonError("User not found", 404);

    const existing = await prisma.directConversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { members: { some: { userId: session.userId } } },
          { members: { some: { userId: body.userId } } },
        ],
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, username: true, avatarUrl: true, status: true } },
          },
        },
      },
    });

    if (existing) return jsonOk({ conversation: existing });

    const conversation = await prisma.directConversation.create({
      data: {
        isGroup: false,
        members: {
          create: [{ userId: session.userId }, { userId: body.userId }],
        },
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, username: true, avatarUrl: true, status: true } },
          },
        },
      },
    });

    return jsonOk({ conversation }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
