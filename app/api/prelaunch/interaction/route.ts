import type { NextRequest } from "next/server";
import { prelaunchSourceHeaders } from "@/lib/prelaunch-source";
import { getBackendUrl } from "@/lib/server";
import { bodyError, guardMutation, privateJson, readJsonBody } from "@/lib/web-security";

const path = "/prelaunch/interaction";
const events = new Set(["home_cta", "email_visible", "email_focused"]);

export async function POST(request: NextRequest) {
  const rejected = guardMutation(request);
  if (rejected) return rejected;
  let body: string;
  try { body = (await readJsonBody(request, 128))!; }
  catch (error) { return bodyError(error); }
  const payload = JSON.parse(body);
  if (Object.keys(payload).length !== 1 || !events.has(payload.event)) {
    return privateJson({ detail: "Evento non riconosciuto" }, 422);
  }
  const headers = prelaunchSourceHeaders(request, path, body);
  try {
    const response = await fetch(getBackendUrl(path), {
      method: "POST", headers: { "Content-Type": "application/json", ...headers },
      body, cache: "no-store", signal: AbortSignal.timeout(3000),
    });
    if (response.status === 204) return new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
  } catch { /* Event collection is independent of enrollment. */ }
  return privateJson({ detail: "Raccolta non disponibile" }, 503);
}
