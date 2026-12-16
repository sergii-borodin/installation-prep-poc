import { Suspense } from "react";
import { io } from "next/cache";
import { brands, modelsByBrand, tiltrotatorBrands } from "@/app/lib/data";
import { db } from "@/lib/db";
import { weekOptions } from "@/lib/plan";
import { CreateOrderForm } from "./CreateOrderForm";

export default function NewOrderPage() {
  return (
    <>
      <h1 className="portal-title">New order</h1>
      <p className="portal-muted">
        Stands in for an accepted quote from Business Central. The five order decisions are required; machine facts
        are optional, and anything left empty is asked in the customer form.
      </p>
      <Suspense fallback={<p className="portal-muted">Loading…</p>}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  await io(); // fresh customer list and weeks counted from today
  const customers = await db.customer.findMany({
    orderBy: { displayName: "asc" },
    select: { id: true, number: true, displayName: true },
  });
  return (
    <CreateOrderForm
      customers={customers}
      brands={brands}
      models={[...new Set(Object.values(modelsByBrand).flat())]}
      tiltrotatorBrands={tiltrotatorBrands}
      weeks={weekOptions(new Date())}
    />
  );
}
