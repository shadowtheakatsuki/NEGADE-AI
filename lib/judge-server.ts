import { timingSafeEqual } from "node:crypto";
import { BlobNotFoundError, head, put } from "@vercel/blob";

type Env = Record<string, string | undefined>;
export const judgeLimit = 10;
export const poolLimit = 100;
export const deviceName = "__Host-negade-browser";
export const cookieName = "__Host-negade-judge";
const budgetMicros = 1_000_000;
// Includes a margin for the fixed schema and prompt. At standard rates,
// 50,000 input tokens and 1,920 output tokens cost less than this reservation.
export const judgeReservation = 6_000;

export function matches(provided: string, expected: string) {
  const left = Buffer.from(provided),
    right = Buffer.from(expected);
  return (
    right.length > 0 &&
    left.length === right.length &&
    timingSafeEqual(left, right)
  );
}

export function eventConfig(env: Env, now = Date.now()) {
  try {
    const { until, key } = JSON.parse(env.NEGADE_JUDGE_ACCESS || "");
    if (
      !Number.isSafeInteger(until) ||
      until <= now ||
      typeof key !== "string" ||
      !/^[A-Z2-9]{4}(?:-[A-Z2-9]{4}){3}$/.test(key) ||
      key === env.NEGADE_OWNER_CODE ||
      poolLimit * judgeReservation > budgetMicros
    )
      return null;
    return { until: until as number, key };
  } catch {
    return null;
  }
}

function cookie(request: Request, name: string) {
  return (
    request.headers
      .get("cookie")
      ?.split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(name + "="))
      ?.slice(name.length + 1) || ""
  );
}
export function deviceId(request: Request) {
  const id = cookie(request, deviceName);
  return /^[a-f0-9]{32}$/.test(id) ? id : null;
}
export function judgePass(env: Env, code: string) {
  const event = eventConfig(env);
  if (!event || !env.BLOB_READ_WRITE_TOKEN || !matches(code, event.key))
    return null;
  return { until: event.until, token: env.BLOB_READ_WRITE_TOKEN };
}
export function session(request: Request, env: Env) {
  const pass = judgePass(env, cookie(request, cookieName));
  const browser = deviceId(request);
  return pass && browser ? { ...pass, browser } : null;
}
type Pass = NonNullable<ReturnType<typeof session>>;
type Store = Pick<
  typeof import("@vercel/blob"),
  "head" | "put" | "BlobNotFoundError"
>;
const storage = { head, put, BlobNotFoundError };

// The shared counter is authoritative even if a browser clears its cookies.
export async function usage(
  pass: Pass,
  reserve: boolean,
  sdk: Store = storage,
) {
  const prefix = "negade/judges-shared-v1/";
  const read = (path: string, limit: number, write: boolean) =>
    counter(pass.token, prefix + path + ".bin", limit, write, sdk, pass.until);
  // Refresh per-browser allowances without resetting the shared event budget.
  const device = "browser-v2-" + pass.browser;
  const [personal, shared] = await Promise.all([
    read(device, judgeLimit, false),
    read("all", poolLimit, false),
  ]);
  const remaining = Math.min(personal.remaining, shared.remaining);
  if (!reserve || !remaining) return { remaining, reserved: false };
  const local = await read(device, judgeLimit, true);
  if (!local.reserved) return local;
  const pool = await read("all", poolLimit, true);
  return {
    remaining: Math.min(local.remaining, pool.remaining),
    reserved: pool.reserved,
  };
}

// A conditional write reserves one byte before a paid request. Storage errors fail closed.
export async function counter(
  token: string,
  path: string,
  limit: number,
  reserve: boolean,
  sdk: Store,
  until = Infinity,
) {
  const options = { token, abortSignal: AbortSignal.timeout(6000) };
  let prev;
  try {
    prev = await sdk.head(path, options);
  } catch (error) {
    if (!(error instanceof sdk.BlobNotFoundError)) throw error;
  }
  const count = prev ? prev.size : 0;
  if (
    !Number.isSafeInteger(count) ||
    count < 0 ||
    (prev && (!prev.etag || !count))
  )
    throw Error("Invalid reservation counter");
  if (!reserve || count >= limit)
    return { remaining: Math.max(0, limit - count), reserved: false };
  if (Date.now() >= until) throw Error("Pass expired");
  await sdk.put(path, Buffer.alloc(count + 1, 46), {
    ...options,
    access: "private",
    addRandomSuffix: false,
    ...(prev ? { ifMatch: prev.etag } : { allowOverwrite: false }),
  });
  return { remaining: limit - count - 1, reserved: true };
}
