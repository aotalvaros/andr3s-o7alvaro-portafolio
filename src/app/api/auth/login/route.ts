import { NextRequest, NextResponse } from "next/server";
import { authSchema } from "@/schemas/auth.schema";
import { backendUrl, isSameOrigin, jsonError, setSessionCookies } from "@/lib/session";

interface BackendLoginResponse {
  token?: unknown;
  refreshToken?: unknown;
  message?: string;
  error?: string;
  mustChangePassword?: boolean;
}

// Estados del backend que se reenvían tal cual; el resto se reporta como 502.
const FORWARDED_STATUS = new Set([400, 401, 403, 429]);

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError("Origen no permitido", 403);

  const credentials = authSchema.safeParse(await request.json().catch(() => null));
  if (!credentials.success) return jsonError("Datos de inicio de sesión inválidos", 400);

  try {
    const response = await fetch(backendUrl("auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials.data),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as BackendLoginResponse;

    if (!response.ok) {
      if (!FORWARDED_STATUS.has(response.status)) return jsonError("Servicio no disponible", 502);
      return jsonError(data.error ?? data.message ?? "No se pudo iniciar sesión", response.status);
    }

    if (typeof data.token !== "string" || typeof data.refreshToken !== "string") {
      return jsonError("Servicio no disponible", 502);
    }

    // Los tokens solo viajan en cookies httpOnly, nunca en el cuerpo de la respuesta.
    const result = NextResponse.json({
      message: data.message ?? "Inicio de sesión exitoso",
      mustChangePassword: data.mustChangePassword === true,
    });
    setSessionCookies(result, data.token, data.refreshToken);
    return result;
  } catch {
    return jsonError("Servicio no disponible", 502);
  }
}
