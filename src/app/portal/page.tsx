import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { Loader } from "@/app/components/Loader";
import { listOrders } from "@/lib/portal";
import { linkStatus, orderStatus, showDate, submissionStatus } from "./text";

export default function OrdersPage() {
  return (
    <>
      <h1 className="portal-title">Orders</h1>
      <p className="portal-muted">
        In the real process orders come from accepted quotes in Business Central. Here they are fake.
      </p>
      <Suspense fallback={<Loader label="Loading orders…" delayed />}>
        <OrderTable />
      </Suspense>
    </>
  );
}

async function OrderTable() {
  await io(); // always fresh: never prerender or cache order data
  const orders = await listOrders();
  if (orders.length === 0) {
    return (
      <p className="portal-muted">
        No orders yet. <Link href="/portal/orders/new">Create one</Link>.
      </p>
    );
  }

  return (
    <table className="portal-table portal-orders">
      <thead>
        <tr>
          <th>Order</th>
          <th>Customer</th>
          <th>Machine</th>
          <th>Status</th>
          <th>Customer link</th>
          <th>Updated</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => {
          const link = order.links[0];
          const submission = link?.submission;
          const needsReview = submission?.status === "SUBMITTED";
          return (
            <tr key={order.number} className={needsReview ? "needs-review" : undefined}>
              <td>
                {/* The link covers the whole row (see .portal-orders in globals.css). */}
                <Link href={`/portal/orders/${order.number}`} className="portal-strong portal-row-link">
                  {order.number}
                </Link>
              </td>
              <td>{order.customer.displayName}</td>
              <td>{[order.brand, order.model].filter(Boolean).join(" ") || <span className="portal-muted">Not known</span>}</td>
              <td>
                <span className={`badge badge-${order.status.toLowerCase()}`}>{orderStatus[order.status]}</span>
              </td>
              <td>
                {!link ? (
                  <span className="portal-muted">No link</span>
                ) : submission && submission.status !== "DRAFT" ? (
                  submissionStatus[submission.status]
                ) : (
                  linkStatus[link.status]
                )}
              </td>
              <td className="portal-muted">{showDate(order.updatedAt)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
