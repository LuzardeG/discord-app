import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError } from "@/lib/api";

type Params = { params: Promise<{ code: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { code } = await params;
  const invite = await prisma.invite.findUnique({
    where: { code },
    include: { server: { select: { id: true, name: true, iconUrl: true } } },
  });
  if (!invite) return jsonError("Invite not found", 404);
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return jsonError("Invite expired", 410);
  }
  if (invite.maxUses && invite.uses >= invite.maxUses) {
    return jsonError("Invite max uses reached", 410);
  }
  return jsonOk({ invite });
}

export async function POST(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { code } = await params;
  const invite = await prisma.invite.findUnique({ where: { code } });
  if (!invite) return jsonError("Invite not found", 404);
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return jsonError("Invite expired", 410);
  }
  if (invite.maxUses && invite.uses >= invite.maxUses) {
    return jsonError("Invite max uses reached", 410);
  }

  const existing = await prisma.serverMember.findUnique({
    where: {
      userId_serverId: { userId: session.userId, serverId: invite.serverId },
    },
  });
  if (existing) return jsonError("Already a member", 409);

  await prisma.$transaction([
    prisma.serverMember.create({
      data: { userId: session.userId, serverId: invite.serverId },
    }),
    prisma.invite.update({
      where: { id: invite.id },
      data: { uses: { increment: 1 } },
    }),
  ]);

  const memberRole = await prisma.role.findFirst({
    where: { serverId: invite.serverId, name: "Member" },
  });
  if (memberRole) {
    const member = await prisma.serverMember.findUnique({
      where: {
        userId_serverId: { userId: session.userId, serverId: invite.serverId },
      },
    });
    if (member) {
      await prisma.memberRole.create({
        data: { memberId: member.id, roleId: memberRole.id },
      });
    }
  }

  return jsonOk({ serverId: invite.serverId });
}
