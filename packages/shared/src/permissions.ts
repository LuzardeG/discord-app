export const Permission = {
  ADMINISTRATOR: 1 << 0,
  MANAGE_SERVER: 1 << 1,
  MANAGE_CHANNELS: 1 << 2,
  MANAGE_ROLES: 1 << 3,
  KICK_MEMBERS: 1 << 4,
  BAN_MEMBERS: 1 << 5,
  SEND_MESSAGES: 1 << 6,
  MANAGE_MESSAGES: 1 << 7,
  ATTACH_FILES: 1 << 8,
  CONNECT: 1 << 9,
  SPEAK: 1 << 10,
  CREATE_INVITE: 1 << 11,
} as const;

export const DEFAULT_MEMBER_PERMISSIONS =
  Permission.SEND_MESSAGES |
  Permission.ATTACH_FILES |
  Permission.CONNECT |
  Permission.SPEAK |
  Permission.CREATE_INVITE;

export const ADMIN_PERMISSIONS = Object.values(Permission).reduce(
  (acc, p) => acc | p,
  0
);

export function hasPermission(
  userPermissions: number,
  required: number
): boolean {
  if (userPermissions & Permission.ADMINISTRATOR) return true;
  return (userPermissions & required) === required;
}

export function combinePermissions(permissions: number[]): number {
  return permissions.reduce((acc, p) => acc | p, 0);
}
