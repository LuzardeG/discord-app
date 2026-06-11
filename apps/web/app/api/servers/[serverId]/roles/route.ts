import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { createRoleSchema, Permission } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { checkPermission } from "@/lib/permissions";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

type Params = { params: Promise<{ serverId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { serverId } = await params;
  const roles = await prisma.role.findMany({
    where: { serverId },
    orderBy: { position: "asc" },
  });
  return jsonOk({ roles });
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const { serverId } = await params;
    if (!(await checkPermission(session.userId, serverId, Permission.MANAGE_ROLES))) {
      return jsonError("Forbidden", 403);
    }

    const body = createRoleSchema.parse(await req.json());
    const count = await prisma.role.count({ where: { serverId } });

    const role = await prisma.role.create({
      data: {
        serverId,
        name: body.name,
        color: body.color || "#99aab5",
        permissions: body.permissions ?? 0,
        position: count,
      },
    });
    return jsonOk({ role }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
