import { NextRequest } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@discord/database";
import { getSession } from "@/lib/auth";
import { jsonOk, jsonError } from "@/lib/api";

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return jsonError("No file provided", 400);
  if (file.size > MAX_SIZE) return jsonError("File too large (max 10MB)", 400);

  await mkdir(UPLOAD_DIR, { recursive: true });

  const ext = path.extname(file.name) || "";
  const filename = `${uuidv4()}${ext}`;
  const filepath = path.join(UPLOAD_DIR, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filepath, buffer);

  const url = `/uploads/${filename}`;
  const attachment = await prisma.attachment.create({
    data: {
      uploaderId: session.userId,
      url,
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
    },
  });

  return jsonOk({ attachment }, 201);
}
