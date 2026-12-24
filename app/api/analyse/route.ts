import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";
import { z } from "zod";
import { messages, output } from "../../../lib/engine";
import { instruction, ocr, version } from "../../../lib/prompt";
export const runtime = "nodejs";
export const maxDuration = 60;
const serverKey = () =>
  process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";
const format = z.enum(["image/jpeg", "image/png", "image/webp"]);
const body = z.union([
  z.object({ messages }).strict(),
  z
    .object({
      image: z
        .string()
        .max(4000000)
        .regex(/^[A-Za-z0-9+/]+={0,2}$/),
      mime: format,
    })
    .strict(),
]);
const transcript = z
  .object({
    lines: z
      .array(
        z
          .object({
            role: z.enum(["Customer", "Seller", "Unknown"]),
            text: z.string().min(1).max(1500),
            uncertain: z.boolean(),
          })
          .strict(),
      )
      .max(60),
  })
  .strict();
const limits = new Map<string, number[]>();
const failure = (error: string, status: number) =>
  Response.json({ error }, { status });
export async function GET() {
  return Response.json(
    { available: !!serverKey(), model, version },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(req: Request) {
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.includes("application/json")
  )
    return failure("Use the workspace to send JSON.", 403);
  const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      "local",
    now = Date.now();
  const hits = (limits.get(ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= 10)
    return failure("Rate limit reached. Retry in one minute.", 429);
  if (limits.size > 5000) limits.clear();
  limits.set(ip, [...hits, now]);
  const reader = req.body?.getReader();
  let raw = "";
  try {
    const decoder = new TextDecoder();
    if (!reader) throw Error();
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 4100000) {
        await reader.cancel();
        return failure("Please crop the image or shorten the chat.", 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } catch {
    return failure("Incomplete request. Please retry.", 400);
  }
  const parsed = body.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(raw))
      .catch(() => null),
  );
  if (!parsed.success)
    return failure(
      "Check the image or use 1–60 unique messages, up to 16,000 characters.",
      400,
    );
  const data = parsed.data,
    key = serverKey();
  if (!key)
    return failure(
      "Gemini is not configured. Use a sample or edit the order manually.",
      503,
    );
  if ("image" in data) {
    try {
      const meta = await sharp(Buffer.from(data.image, "base64"), {
        limitInputPixels: 20000000,
      }).metadata();
      if (
        "image/" + meta.format !== data.mime ||
        !meta.width ||
        !meta.height ||
        meta.width > 4096 ||
        meta.height > 4096 ||
        (meta.pages || 1) > 1
      )
        throw Error();
    } catch {
      return failure(
        "Unsupported image. Use a smaller PNG, JPEG or WebP.",
        400,
      );
    }
  }
  const ai = new GoogleGenAI({
    apiKey: key,
    httpOptions: { timeout: 21000, retryOptions: { attempts: 1 } },
  });
  const image = "image" in data;
  const schema = image ? transcript : output;
  const json = z.toJSONSchema(schema, { target: "draft-7" });
  delete json.$schema;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents:
          "image" in data
            ? [
                { inlineData: { mimeType: data.mime, data: data.image } },
                "Transcribe chat.",
              ]
            : JSON.stringify(data.messages),
        config: {
          temperature: 0,
          systemInstruction: image ? ocr : instruction,
          responseMimeType: "application/json",
          responseJsonSchema: json,
          abortSignal: AbortSignal.timeout(23000),
        },
      });
      const result = schema.parse(JSON.parse(response.text || ""));
      if (
        "events" in result &&
        "messages" in data &&
        result.events.some((e) => !data.messages.some((m) => m.id === e.source))
      )
        throw Error();
      return Response.json(
        { ...result, model: response.modelVersion || model, version },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 429)
        return failure("Gemini quota reached. Try again later.", 429);
      if (attempt === 0 && status && status >= 500) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
      if (/timeout|abort/i.test(String(e)))
        return failure("Gemini timed out. Retry with fewer messages.", 504);
      return failure(
        "Gemini could not return a validated result. Retry or edit manually.",
        502,
      );
    }
  }
  return failure("Retry later.", 503);
}
