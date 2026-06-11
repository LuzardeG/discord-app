import { NextRequest } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@discord/database";
import { updateProfileSchema, updateStatusSchema } from "@discord/shared";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError, handleApiError } from "@/lib/api";

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return jsonError("Unauthorized", 401);

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const avatar = formData.get("avatar") as File | null;
      if (!avatar) return jsonError("No avatar provided", 400);

      await mkdir(UPLOAD_DIR, { recursive: true });
      const ext = path.extname(avatar.name) || ".png";
      const filename = `avatar-${uuidv4()}${ext}`;
      const buffer = Buffer.from(await avatar.arrayBuffer());
      await writeFile(path.join(UPLOAD_DIR, filename), buffer);

      const user = await prisma.user.update({
        where: { id: session.userId },
        data: { avatarUrl: `/uploads/${filename}` },
        select: { id: true, email: true, username: true, avatarUrl: true, status: true },
      });
      return jsonOk({ user });
    }

    const body = await req.json();
    if (body.status) {
      const statusBody = updateStatusSchema.parse(body);
      const user = await prisma.user.update({
        where: { id: session.userId },
        data: { status: statusBody.status },
        select: { id: true, email: true, username: true, avatarUrl: true, status: true },
      });
      return jsonOk({ user });
    }

    const profileBody = updateProfileSchema.parse(body);
    const user = await prisma.user.update({
      where: { id: session.userId },
      data: profileBody,
      select: { id: true, email: true, username: true, avatarUrl: true, status: true },
    });
    return jsonOk({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
