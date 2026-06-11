import { COOKIE_NAME } from "@/lib/auth";
import { jsonOk } from "@/lib/api";

export async function POST() {
  const res = jsonOk({ success: true });
  res.cookies.set(COOKIE_NAME, "", { httpOnly: true, maxAge: 0, path: "/" });
  return res;
}
