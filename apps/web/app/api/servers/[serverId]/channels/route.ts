import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { createChannelSchema, Permission } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { checkPermission } from "@/lib/permissions";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

type Params = { params: Promise<{ serverId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const { serverId } = await params;
    if (!(await checkPermission(session.userId, serverId, Permission.MANAGE_CHANNELS))) {
      return jsonError("Forbidden", 403);
    }

    const body = createChannelSchema.parse(await req.json());
    const count = await prisma.channel.count({
      where: { serverId, categoryId: body.categoryId ?? null },
    });

    const channel = await prisma.channel.create({
      data: {
        serverId,
        name: body.name,
        type: body.type,
        categoryId: body.categoryId ?? null,
        position: count,
      },
    });
    return jsonOk({ channel }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
