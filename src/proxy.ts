// Locks the staff portal (pages, actions and the photo route under /portal).
// Server actions check again themselves (src/app/portal/actions.ts), because
// an action can be called from any page. The customer pages are not touched.
import { NextResponse, type NextRequest } from "next/server";
import { checkStaff } from "@/lib/staff-auth";

export function proxy(request: NextRequest) {
  const check = checkStaff(request.headers.get("authorization"));
  if (check === "ok") return NextResponse.next();
  if (check === "closed") {
    return new NextResponse("The staff portal is closed: PORTAL_PASSWORD is not set.", { status: 503 });
  }
  return new NextResponse("Staff portal: sign in with the shared username and password.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Unicontrol staff portal", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/portal/:path*"],
};
