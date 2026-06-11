import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { createGroupDmSchema } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const body = createGroupDmSchema.parse(await req.json());
    const allUserIds = [...new Set([session.userId, ...body.userIds])];

    const conversation = await prisma.directConversation.create({
      data: {
        isGroup: true,
        name: body.name,
        members: {
          create: allUserIds.map((userId) => ({ userId })),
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
