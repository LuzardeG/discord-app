import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@discord/database";
import { registerSchema } from "@discord/shared";
import { signToken, COOKIE_NAME } from "@/lib/auth";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = registerSchema.parse(await req.json());
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: body.email }, { username: body.username }] },
    });
    if (existing) {
      return jsonError(
        existing.email === body.email ? "Email already in use" : "Username taken",
        409
      );
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await prisma.user.create({
      data: { email: body.email, username: body.username, passwordHash },
      select: { id: true, email: true, username: true, avatarUrl: true, status: true },
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      username: user.username,
    });

    const res = jsonOk({ user });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    return res;
  } catch (error) {
    return handleApiError(error);
  }
}
