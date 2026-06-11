import { prisma } from "@discord/database";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError } from "@/lib/api";

type Params = { params: Promise<{ requestId: string }> };

export async function POST(_req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { requestId } = await params;
  const request = await prisma.friendRequest.findUnique({ where: { id: requestId } });
  if (!request || request.receiverId !== session.userId) {
    return jsonError("Not found", 404);
  }
  if (request.status !== "PENDING") return jsonError("Already processed", 400);

  await prisma.$transaction([
    prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: "ACCEPTED" },
    }),
    prisma.friendship.create({
      data: { userAId: request.senderId, userBId: request.receiverId },
    }),
  ]);

  return jsonOk({ success: true });
}
