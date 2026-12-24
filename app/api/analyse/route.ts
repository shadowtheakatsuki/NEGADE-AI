// Preserve a read-only capability check for previously opened clients.
export function GET() {
  return Response.json({
    available: false,
    mode: "local",
    input: "text",
    languages: ["am", "en"],
  });
}
