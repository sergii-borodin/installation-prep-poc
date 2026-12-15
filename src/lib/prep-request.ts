// Shared steps for the customer API routes under /api/prep/[token].
import "server-only";
import type { Answers } from "@/app/lib/data";
import { readDraft } from "@/lib/answers";
import { resolveLink, type LinkLookup } from "@/lib/links";

// The form is a few hundred bytes; anything far bigger is not our form.
const MAX_BODY_BYTES = 20_000;

export type OpenLink = Extract<LinkLookup, { state: "ok" }>;

/**
 * Resolves the token (the only source of the order) and reads the form from
 * the body. Returns either both, or the error response to send back.
 */
export async function readPrepRequest(
  request: Request,
  token: string,
): Promise<{ link: OpenLink; answers: Answers } | { error: Response }> {
  const link = await resolveLink(token);
  if (link.state !== "ok") return { error: linkProblem(link.state) };

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return { error: problem(413, "too-large") };
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return { error: problem(400, "bad-body") };
  }
  const answers = readDraft(json);
  if (!answers) return { error: problem(400, "bad-body") };
  return { link, answers };
}

/** invalid → 404; expired, revoked or already sent → 410, with the state so the page can say why. */
export function linkProblem(state: Exclude<LinkLookup["state"], "ok">): Response {
  return problem(state === "invalid" ? 404 : 410, state);
}

export function problem(status: number, state: string, extra: object = {}): Response {
  return Response.json({ state, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}
