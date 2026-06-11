import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { createInviteSchema, Permission } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { checkPermission } from "@/lib/permissions";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";
import { randomBytes } from "crypto";

type Params = { params: Promise<{ serverId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { serverId } = await params;
  if (!(await checkPermission(session.userId, serverId, Permission.CREATE_INVITE))) {
    return jsonError("Forbidden", 403);
  }

  const invites = await prisma.invite.findMany({
    where: { serverId },
    orderBy: { createdAt: "desc" },
  });
  return jsonOk({ invites });
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const { serverId } = await params;
    if (!(await checkPermission(session.userId, serverId, Permission.CREATE_INVITE))) {
      return jsonError("Forbidden", 403);
    }

    const body = createInviteSchema.parse(await req.json());
    const code = randomBytes(4).toString("hex");

    const invite = await prisma.invite.create({
      data: {
        serverId,
        code,
        createdBy: session.userId,
        maxUses: body.maxUses,
        expiresAt: body.expiresInHours
          ? new Date(Date.now() + body.expiresInHours * 3600000)
          : null,
      },
    });
    return jsonOk({ invite }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
