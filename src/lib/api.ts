import "server-only";
import { jsonError } from "@/lib/access";

type Handler = (request: Request) => Promise<Response>;

/** Wraps a route handler so unexpected failures return clean JSON instead of an HTML error page. */
export function route(handler: Handler): Handler {
  return async (request) => {
    try {
      return await handler(request);
    } catch (err) {
      console.error("[api]", new URL(request.url).pathname, err);
      return jsonError(err instanceof Error ? err.message : "Unexpected server error.", 500);
    }
  };
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

export function cleanString(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}
