import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@discord/database";
import { loginSchema } from "@discord/shared";
import { signToken, COOKIE_NAME } from "@/lib/auth";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = loginSchema.parse(await req.json());
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      return jsonError("Invalid email or password", 401);
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      username: user.username,
    });

    const res = jsonOk({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        avatarUrl: user.avatarUrl,
        status: user.status,
      },
    });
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
