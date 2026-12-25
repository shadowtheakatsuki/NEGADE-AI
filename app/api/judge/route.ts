import { randomBytes } from "node:crypto";
import { available } from "@/lib/clarify-server";
import {
  cookieName,
  deviceId,
  deviceName,
  eventConfig,
  judgeLimit,
  judgePass,
  matches,
  session,
  usage,
} from "@/lib/judge-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function respond(
  status: number,
  data: object = {},
  cookie?: string,
  browser?: string,
) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if (cookie !== undefined)
    headers.set(
      "Set-Cookie",
      cookieName +
        "=" +
        cookie +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
        (cookie ? 7200 : 0),
    );
  if (browser)
    headers.append(
      "Set-Cookie",
      deviceName +
        "=" +
        browser +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000",
    );
  return Response.json(data, { status, headers });
}

export async function GET(request: Request) {
  const pass = session(request, process.env);
  if (new URL(request.url).searchParams.get("status") === "1")
    return respond(200, { signedIn: !!pass });
  if (!pass) return respond(401);
  if (!available(process.env)) return respond(503);
  try {
    const { remaining } = await usage(pass, false);
    return respond(200, {
      remaining,
      limit: judgeLimit,
      until: pass.until,
    });
  } catch {
    return respond(503);
  }
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return respond(403);
  if (!available(process.env) || !process.env.BLOB_READ_WRITE_TOKEN)
    return respond(503);
  const owner = request.headers.get("x-negade-code");
  if (owner) {
    if (!matches(owner, process.env.NEGADE_OWNER_CODE || ""))
      return respond(403);
    const event = eventConfig(process.env);
    if (!event) return respond(410);
    return respond(200, {
      key: event.key,
      until: event.until,
    });
  }
  const code = (request.headers.get("x-judge-invite") || "")
    .trim()
    .toUpperCase();
  if (!judgePass(process.env, code)) return respond(403);
  return respond(
    200,
    { ok: true },
    code,
    deviceId(request) || randomBytes(16).toString("hex"),
  );
}

export function DELETE(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return respond(403);
  return respond(200, { ok: true }, "");
}
