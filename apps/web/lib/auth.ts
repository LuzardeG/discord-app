import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "@discord/database";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-in-production";
const COOKIE_NAME = "discord_token";

export interface JwtPayload {
  userId: string;
  email: string;
  username: string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<
  (JwtPayload & { avatarUrl: string | null; status: string }) | null
> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, username: true, avatarUrl: true, status: true },
  });

  if (!user) return null;
  return {
    userId: user.id,
    email: user.email,
    username: user.username,
    avatarUrl: user.avatarUrl,
    status: user.status,
  };
}

export async function getSessionFromToken(token: string) {
  const payload = verifyToken(token);
  if (!payload) return null;
  return payload;
}

export { COOKIE_NAME, JWT_SECRET };
