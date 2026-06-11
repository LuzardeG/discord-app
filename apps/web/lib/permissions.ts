import { prisma } from "@discord/database";
import { hasPermission, Permission } from "@discord/shared";

export async function getMemberPermissions(
  userId: string,
  serverId: string
): Promise<number> {
  const server = await prisma.server.findUnique({
    where: { id: serverId },
    select: { ownerId: true },
  });

  if (!server) return 0;
  if (server.ownerId === userId) {
    return Object.values(Permission).reduce((acc, p) => acc | p, 0);
  }

  const member = await prisma.serverMember.findUnique({
    where: { userId_serverId: { userId, serverId } },
    include: { roles: { include: { role: true } } },
  });

  if (!member) return 0;

  return member.roles.reduce((acc, mr) => acc | mr.role.permissions, 0);
}

export async function checkPermission(
  userId: string,
  serverId: string,
  required: number
): Promise<boolean> {
  const perms = await getMemberPermissions(userId, serverId);
  return hasPermission(perms, required);
}

export async function isServerMember(
  userId: string,
  serverId: string
): Promise<boolean> {
  const member = await prisma.serverMember.findUnique({
    where: { userId_serverId: { userId, serverId } },
  });
  return !!member;
}

export async function isChannelMember(
  userId: string,
  channelId: string
): Promise<boolean> {
  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    select: { serverId: true },
  });
  if (!channel) return false;
  return isServerMember(userId, channel.serverId);
}
