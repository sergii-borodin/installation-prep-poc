import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Loader } from "@/app/components/Loader";
import { readMeasurePoints } from "@/lib/measure";
import { getOrder, measurePhoto, sentSubmission } from "@/lib/portal";
import { Measurer } from "./Measurer";

export default function MeasurePage({ params }: PageProps<"/portal/orders/[number]/measure">) {
  return (
    <Suspense fallback={<Loader label="Loading photo…" delayed />}>
      <Measure params={params} />
    </Suspense>
  );
}

async function Measure({ params }: { params: PageProps<"/portal/orders/[number]/measure">["params"] }) {
  const { number } = await params;
  await io();
  const order = await getOrder(number);
  if (!order) notFound();
  const photo = measurePhoto(sentSubmission(order));

  return (
    <div className="portal-stack">
      <p>
        <Link href={`/portal/orders/${order.number}`} className="portal-muted">
          ← {order.number}
        </Link>
      </p>
      <h1 className="portal-title">Measure boom and stick · {order.number}</h1>
      {photo ? (
        <Measurer
          number={order.number}
          photoUrl={`/portal/photos/${photo.id}`}
          saved={photo.measurement ? readMeasurePoints(photo.measurement.points) : null}
          real={
            photo.measurement?.realBoomMeters || photo.measurement?.realStickMeters
              ? { boom: photo.measurement.realBoomMeters, stick: photo.measurement.realStickMeters }
              : null
          }
        />
      ) : (
        <p className="portal-muted">The customer has not sent a left-side photo yet.</p>
      )}
    </div>
  );
}
