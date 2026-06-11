import { prisma } from "@discord/database";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const friendships = await prisma.friendship.findMany({
    where: {
      OR: [{ userAId: session.userId }, { userBId: session.userId }],
    },
    include: {
      userA: { select: { id: true, username: true, avatarUrl: true, status: true } },
      userB: { select: { id: true, username: true, avatarUrl: true, status: true } },
    },
  });

  const friends = friendships.map((f) =>
    f.userAId === session.userId ? f.userB : f.userA
  );

  const pendingRequests = await prisma.friendRequest.findMany({
    where: { receiverId: session.userId, status: "PENDING" },
    include: {
      sender: { select: { id: true, username: true, avatarUrl: true } },
    },
  });

  return jsonOk({ friends, pendingRequests });
}
