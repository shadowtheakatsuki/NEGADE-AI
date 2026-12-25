import { available, clarify } from "@/lib/clarify-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json(
    { available: available(process.env) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export function POST(request: Request) {
  return clarify(request, process.env);
}
