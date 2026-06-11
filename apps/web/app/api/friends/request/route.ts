import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { friendRequestSchema } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const body = friendRequestSchema.parse(await req.json());
    const target = await prisma.user.findUnique({ where: { username: body.username } });
    if (!target) return jsonError("User not found", 404);
    if (target.id === session.userId) return jsonError("Cannot add yourself", 400);

    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userAId: session.userId, userBId: target.id },
          { userAId: target.id, userBId: session.userId },
        ],
      },
    });
    if (existingFriendship) return jsonError("Already friends", 409);

    const existingRequest = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: session.userId, receiverId: target.id },
          { senderId: target.id, receiverId: session.userId },
        ],
        status: "PENDING",
      },
    });
    if (existingRequest) return jsonError("Request already pending", 409);

    const request = await prisma.friendRequest.create({
      data: { senderId: session.userId, receiverId: target.id },
      include: {
        receiver: { select: { id: true, username: true } },
      },
    });

    return jsonOk({ request }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
