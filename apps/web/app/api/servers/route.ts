import { NextRequest } from "next/server";
import { prisma } from "@discord/database";
import { createServerSchema, DEFAULT_MEMBER_PERMISSIONS, Permission } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const servers = await prisma.server.findMany({
    where: { members: { some: { userId: session.userId } } },
    include: {
      channels: { orderBy: { position: "asc" } },
      _count: { select: { members: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return jsonOk({ servers });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const body = createServerSchema.parse(await req.json());

    const server = await prisma.$transaction(async (tx) => {
      const s = await tx.server.create({
        data: {
          name: body.name,
          ownerId: session.userId,
          members: { create: { userId: session.userId } },
        },
      });

      const adminRole = await tx.role.create({
        data: {
          serverId: s.id,
          name: "Admin",
          color: "#e74c3c",
          permissions: Object.values(Permission).reduce((a, p) => a | p, 0),
          position: 0,
        },
      });

      const memberRole = await tx.role.create({
        data: {
          serverId: s.id,
          name: "Member",
          color: "#99aab5",
          permissions: DEFAULT_MEMBER_PERMISSIONS,
          position: 1,
        },
      });

      const member = await tx.serverMember.findUnique({
        where: { userId_serverId: { userId: session.userId, serverId: s.id } },
      });

      if (member) {
        await tx.memberRole.create({
          data: { memberId: member.id, roleId: adminRole.id },
        });
        await tx.memberRole.create({
          data: { memberId: member.id, roleId: memberRole.id },
        });
      }

      const category = await tx.channelCategory.create({
        data: { serverId: s.id, name: "Text Channels", position: 0 },
      });

      await tx.channel.createMany({
        data: [
          {
            serverId: s.id,
            categoryId: category.id,
            name: "general",
            type: "TEXT",
            position: 0,
          },
          {
            serverId: s.id,
            name: "General",
            type: "VOICE",
            position: 0,
          },
        ],
      });

      return tx.server.findUnique({
        where: { id: s.id },
        include: {
          channels: { orderBy: { position: "asc" } },
          categories: { include: { channels: true }, orderBy: { position: "asc" } },
        },
      });
    });

    return jsonOk({ server }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
