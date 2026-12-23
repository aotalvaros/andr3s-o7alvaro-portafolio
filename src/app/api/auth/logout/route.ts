import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookies, isSameOrigin, jsonError } from "@/lib/session";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError("Origen no permitido", 403);

  const response = NextResponse.json({ ok: true });
  clearSessionCookies(response);
  return response;
}
