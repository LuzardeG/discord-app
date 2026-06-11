import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { assignRoleSchema, Permission } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { checkPermission } from "@/lib/permissions";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

type Params = { params: Promise<{ serverId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const { serverId } = await params;
    if (!(await checkPermission(session.userId, serverId, Permission.MANAGE_ROLES))) {
      return jsonError("Forbidden", 403);
    }

    const body = assignRoleSchema.parse(await req.json());
    const member = await prisma.serverMember.findFirst({
      where: { id: body.memberId, serverId },
    });
    const role = await prisma.role.findFirst({
      where: { id: body.roleId, serverId },
    });
    if (!member || !role) return jsonError("Not found", 404);

    const existing = await prisma.memberRole.findUnique({
      where: { memberId_roleId: { memberId: body.memberId, roleId: body.roleId } },
    });

    if (existing) {
      await prisma.memberRole.delete({ where: { id: existing.id } });
      return jsonOk({ assigned: false });
    }

    await prisma.memberRole.create({
      data: { memberId: body.memberId, roleId: body.roleId },
    });
    return jsonOk({ assigned: true });
  } catch (error) {
    return handleApiError(error);
  }
}
