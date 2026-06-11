import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  username: z
    .string()
    .min(2)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createServerSchema = z.object({
  name: z.string().min(1).max(100),
});

export const updateServerSchema = z.object({
  name: z.string().min(1).max(100).optional(),
});

export const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
});

export const createChannelSchema = z.object({
  name: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-_]+$/),
  type: z.enum(["TEXT", "VOICE"]),
  categoryId: z.string().optional().nullable(),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1).max(4000),
  replyToId: z.string().optional(),
  attachmentIds: z.array(z.string()).optional(),
});

export const editMessageSchema = z.object({
  content: z.string().min(1).max(4000),
});

export const createInviteSchema = z.object({
  maxUses: z.number().int().positive().optional(),
  expiresInHours: z.number().int().positive().optional(),
});

export const createRoleSchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  permissions: z.number().int().optional(),
});

export const assignRoleSchema = z.object({
  roleId: z.string(),
  memberId: z.string(),
});

export const createDmSchema = z.object({
  userId: z.string(),
});

export const createGroupDmSchema = z.object({
  userIds: z.array(z.string()).min(1),
  name: z.string().min(1).max(100).optional(),
});

export const reactionSchema = z.object({
  emoji: z.string().min(1).max(32),
});

export const friendRequestSchema = z.object({
  username: z.string().min(1),
});

export const updateStatusSchema = z.object({
  status: z.enum(["ONLINE", "IDLE", "DND", "OFFLINE"]),
});

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(2)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateServerInput = z.infer<typeof createServerSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
