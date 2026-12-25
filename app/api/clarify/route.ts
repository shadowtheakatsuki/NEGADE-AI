import { available, clarify } from "@/lib/clarify-server";
import { session } from "@/lib/judge-server";
export const maxDuration = 60;
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return Response.json(
    {
      available: available(process.env),
      judge: !!session(request, process.env),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export function POST(request: Request) {
  return clarify(request, process.env);
}
