import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Staff portal – Unicontrol installation prep",
};

/** The fake order portal for staff. Locked by src/proxy.ts. English only. */
export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="portal" lang="en">
      <header className="portal-header">
        <Link href="/portal" className="portal-brand">
          Unicontrol <span>Installation prep · staff portal (prototype)</span>
        </Link>
        <nav className="portal-nav">
          <Link href="/portal">Orders</Link>
          <Link href="/portal/orders/new" className="btn btn-primary btn-small">
            New order
          </Link>
        </nav>
      </header>
      <main className="portal-main">{children}</main>
    </div>
  );
}
