import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { createCategorySchema, Permission } from "@discord/shared";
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

    const body = createCategorySchema.parse(await req.json());
    const count = await prisma.channelCategory.count({ where: { serverId } });

    const category = await prisma.channelCategory.create({
      data: { serverId, name: body.name, position: count },
    });
    return jsonOk({ category }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
