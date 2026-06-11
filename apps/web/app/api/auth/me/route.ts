import { getSession } from "@/lib/auth";
import { jsonOk, jsonError } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);
  return jsonOk({ user: session });
}
