// The staff portal is locked with one shared username and password
// (HTTP Basic auth), set as environment variables:
//   PORTAL_PASSWORD  required on the live site; without it the portal is closed
//   PORTAL_USER      optional, defaults to "staff"
// On localhost (next dev) the portal is open when no password is set.
// A prototype lock, not real sign-in: replace with company sign-in later.

export type StaffCheck = "ok" | "ask" | "closed";

export function checkStaff(authorization: string | null): StaffCheck {
  const password = process.env.PORTAL_PASSWORD;
  if (!password) return process.env.NODE_ENV === "development" ? "ok" : "closed";

  const [scheme, encoded] = (authorization ?? "").split(" ");
  if (scheme !== "Basic" || !encoded) return "ask";
  let decoded: string;
  try {
    decoded = atob(encoded);
  } catch {
    return "ask";
  }
  const split = decoded.indexOf(":");
  const user = decoded.slice(0, split);
  const given = decoded.slice(split + 1);
  return split > 0 && sameText(user, process.env.PORTAL_USER ?? "staff") && sameText(given, password)
    ? "ok"
    : "ask";
}

/** Compares without stopping at the first difference, so timing reveals nothing. */
function sameText(a: string, b: string): boolean {
  let difference = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    difference |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return difference === 0;
}
