import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { updateServerSchema } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { checkPermission, isServerMember } from "@/lib/permissions";
import { Permission } from "@discord/shared";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

type Params = { params: Promise<{ serverId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { serverId } = await params;
  if (!(await isServerMember(session.userId, serverId))) {
    return jsonError("Forbidden", 403);
  }

  const server = await prisma.server.findUnique({
    where: { id: serverId },
    include: {
      categories: {
        orderBy: { position: "asc" },
        include: { channels: { orderBy: { position: "asc" } } },
      },
      channels: {
        where: { categoryId: null },
        orderBy: { position: "asc" },
      },
      members: {
        include: {
          user: { select: { id: true, username: true, avatarUrl: true, status: true } },
          roles: { include: { role: true } },
        },
      },
      roles: { orderBy: { position: "asc" } },
    },
  });

  if (!server) return jsonError("Not found", 404);
  return jsonOk({ server });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const { serverId } = await params;
    if (!(await checkPermission(session.userId, serverId, Permission.MANAGE_SERVER))) {
      return jsonError("Forbidden", 403);
    }

    const body = updateServerSchema.parse(await req.json());
    const server = await prisma.server.update({
      where: { id: serverId },
      data: body,
    });
    return jsonOk({ server });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { serverId } = await params;
  const server = await prisma.server.findUnique({ where: { id: serverId } });
  if (!server) return jsonError("Not found", 404);
  if (server.ownerId !== session.userId) return jsonError("Forbidden", 403);

  await prisma.server.delete({ where: { id: serverId } });
  return jsonOk({ success: true });
}
