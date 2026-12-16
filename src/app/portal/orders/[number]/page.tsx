import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { io } from "next/cache";
import { Loader } from "@/app/components/Loader";
import { copyFor, fill } from "@/app/i18n/strings";
import { checklistIds } from "@/app/lib/data";
import type { SubmittedAnswers } from "@/lib/answers";
import { kitFor } from "@/lib/cables";
import {
  answerValue,
  factFields,
  getOrder,
  measurePhoto,
  missingFacts,
  orderValue,
  sentSubmission,
  type PortalOrder,
  type PortalSubmission,
} from "@/lib/portal";
import {
  applyAnswers,
  createLink,
  markInstalled,
  markReady,
  markReviewed,
  revokeLink,
} from "../../actions";
import { CopyButton } from "../../CopyButton";
import {
  antennaPositions,
  checklistLabels,
  decisionLabels,
  factLabels,
  linkStatus,
  oldSystemLabels,
  orderStatus,
  orderStatusHelp,
  screens,
  showDate,
  showFact,
  submissionStatus,
  systemTypes,
} from "../../text";

export default function OrderPage({ params }: PageProps<"/portal/orders/[number]">) {
  return (
    <Suspense fallback={<Loader label="Loading order…" delayed />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: PageProps<"/portal/orders/[number]">["params"] }) {
  const { number } = await params;
  await io(); // always fresh: never prerender or cache order data
  const order = await getOrder(number);
  if (!order) notFound();

  const submission = sentSubmission(order);
  const missing = missingFacts(order);
  const canBeReady = order.status !== "READY" && order.status !== "INSTALLED" && submission?.status === "REVIEWED" && missing.length === 0;

  return (
    <div className="portal-stack">
      <p>
        <Link href="/portal" className="portal-muted">
          ← Orders
        </Link>
      </p>

      <section className="portal-head">
        <div>
          <h1 className="portal-title">
            {order.number} <span className={`badge badge-${order.status.toLowerCase()}`}>{orderStatus[order.status]}</span>
          </h1>
          <p className="portal-muted">
            {order.customer.displayName} · {order.customer.number} · {orderStatusHelp[order.status]}
          </p>
        </div>
        <div className="portal-actions">
          {canBeReady ? (
            <form action={markReady.bind(null, order.number)}>
              <button className="btn btn-primary">Mark order ready</button>
            </form>
          ) : null}
          {order.status === "READY" ? (
            <form action={markInstalled.bind(null, order.number)}>
              <button className="btn btn-secondary">Mark installed</button>
            </form>
          ) : null}
        </div>
      </section>

      {order.status !== "READY" && order.status !== "INSTALLED" ? (
        <ReadyCheck order={order} submission={submission} missing={missing} />
      ) : null}

      <div className="portal-columns">
        <section className="portal-card">
          <h2>Order decisions</h2>
          <p className="portal-muted">Set by sales at the quote stage. Never shown to the customer.</p>
          <dl className="portal-facts">
            <dt>{decisionLabels.systemType}</dt>
            <dd>{systemTypes[order.systemType]}</dd>
            <dt>{decisionLabels.screen}</dt>
            <dd>{screens[order.screen]}</dd>
            <dt>{decisionLabels.antennaPosition}</dt>
            <dd>{antennaPositions[order.antennaPosition]}</dd>
            <dt>{decisionLabels.tiltrotator}</dt>
            <dd>{order.tiltrotator ? "Yes" : "No"}</dd>
            <dt>{decisionLabels.swingBoom}</dt>
            <dd>{order.swingBoom ? "Yes" : "No"}</dd>
          </dl>
          {order.internalNote ? <p className="portal-note">Internal note: {order.internalNote}</p> : null}
        </section>

        <section className="portal-card">
          <h2>Machine facts on the order</h2>
          <p className="portal-muted">Empty facts are asked in the customer form.</p>
          <dl className="portal-facts">
            {factFields(order).map((field) => {
              const value = showFact(field, orderValue(order, field));
              return (
                <FactRow key={field} label={factLabels[field]}>
                  {value || <span className="portal-missing">Not known</span>}
                </FactRow>
              );
            })}
          </dl>
        </section>
      </div>

      <Cables order={order} submission={submission} />

      <Links order={order} />

      {submission ? (
        <Review order={order} submission={submission} />
      ) : (
        <DraftNote order={order} />
      )}
    </div>
  );
}

function FactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

/** Why the order cannot be marked ready yet. */
function ReadyCheck({
  order,
  submission,
  missing,
}: {
  order: PortalOrder;
  submission: PortalSubmission | null;
  missing: ReturnType<typeof missingFacts>;
}) {
  const steps: { done: boolean; text: string }[] = [
    { done: order.links.length > 0, text: "Customer link created" },
    { done: submission !== null, text: "Customer sent their answers" },
    { done: submission?.status === "REVIEWED", text: "Answers reviewed" },
    {
      done: missing.length === 0,
      text:
        missing.length === 0
          ? "All machine facts known"
          : `Machine facts missing: ${missing.map((field) => factLabels[field]).join(", ")}`,
    },
  ];
  return (
    <section className="portal-card">
      <h2>Ready for installation?</h2>
      <ul className="portal-checks">
        {steps.map((step) => (
          <li key={step.text} className={step.done ? "is-done" : undefined}>
            {step.done ? "✓" : "○"} {step.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Links({ order }: { order: PortalOrder }) {
  const origin = await siteOrigin();
  const hasActive = order.links.some((link) => link.status === "SENT" || link.status === "OPENED");
  return (
    <section className="portal-card">
      <div className="portal-head">
        <div>
          <h2>Customer link</h2>
          <p className="portal-muted">
            Send it yourself, for example by email. No login; anyone with the link can answer. Valid 30 days.
          </p>
          <p className="portal-muted">
            &quot;Copy email&quot; copies a ready email with the link, in Danish or English. Attach the{" "}
            <a href="/measuring-mark.pdf" download>
              measuring mark (PDF)
            </a>
            : the customer prints it and tapes it on the boom before the left-side photo, so the boom and stick can be
            measured.
          </p>
        </div>
        <form action={createLink.bind(null, order.number)}>
          <button className={hasActive ? "btn btn-secondary" : "btn btn-primary"}>
            {hasActive ? "Create another link" : "Create link"}
          </button>
        </form>
      </div>
      {order.links.length === 0 ? (
        <p className="portal-muted">No link yet.</p>
      ) : (
        <table className="portal-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Created</th>
              <th>Opened</th>
              <th>Sent</th>
              <th>Expires</th>
              <th>Link</th>
            </tr>
          </thead>
          <tbody>
            {order.links.map((link) => {
              const active = link.status === "SENT" || link.status === "OPENED";
              const url = `${origin}/prep/${link.token}`;
              return (
                <tr key={link.id}>
                  <td>{linkStatus[link.status]}</td>
                  <td>{showDate(link.createdAt)}</td>
                  <td>{showDate(link.openedAt)}</td>
                  <td>{showDate(link.submittedAt)}</td>
                  <td>{showDate(link.expiresAt)}</td>
                  <td>
                    {active ? (
                      <div className="portal-link">
                        <a href={url} target="_blank" rel="noreferrer" className="portal-url">
                          {url}
                        </a>
                        <CopyButton text={url} />
                        <form action={revokeLink.bind(null, order.number, link.id)}>
                          <button className="btn btn-secondary btn-small">Revoke</button>
                        </form>
                        <CopyButton text={fill(copyFor("da").email, { url })} label="Copy email (DA)" />
                        <CopyButton text={fill(copyFor("en").email, { url })} label="Copy email (EN)" />
                      </div>
                    ) : (
                      <span className="portal-muted">Closed</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** The cable kit for the machine's weight, and the boom and stick measured on the photo. */
function Cables({ order, submission }: { order: PortalOrder; submission: PortalSubmission | null }) {
  const kit = kitFor(order.operatingWeight);
  const photo = measurePhoto(submission);
  const measurement = photo?.measurement ?? null;
  const measureHref = `/portal/orders/${order.number}/measure`;

  return (
    <section id="cables" className="portal-card">
      <h2>Cables</h2>
      <div className="portal-columns">
        <div>
          <h3>Kit by operating weight</h3>
          {kit ? (
            <dl className="portal-facts">
              <dt>Kit</dt>
              <dd>
                {kit.number} ({kit.fromTonnes}–{kit.toTonnes} t)
              </dd>
              <dt>M12 sensor cables</dt>
              <dd>{kit.sensorCables.map((meters) => `${meters} m`).join(", ")}</dd>
              <dt>GNSS antenna cable</dt>
              <dd>{kit.antennaCable}</dd>
            </dl>
          ) : order.operatingWeight === null ? (
            <p className="portal-missing">Operating weight not known yet, so no kit can be chosen.</p>
          ) : (
            <p className="portal-missing">
              No standard kit for {order.operatingWeight} t (kits cover 0–35 t). Plan the cables by hand.
            </p>
          )}
        </div>
        <div>
          <h3>Boom and stick, measured on the left-side photo</h3>
          {!photo ? (
            <p className="portal-muted">Measured on the customer&apos;s left-side photo once they send it.</p>
          ) : measurement ? (
            <>
              <dl className="portal-facts">
                <dt>Boom (pin to pin)</dt>
                <dd>{measurement.boomMeters.toFixed(2)} m</dd>
                <dt>Stick (pin to pin)</dt>
                <dd>{measurement.stickMeters.toFixed(2)} m</dd>
                <dt>Scale from</dt>
                <dd>
                  {measurement.reference === "mark"
                    ? "Printed mark on the boom"
                    : `Two points, ${measurement.referenceMeters} m (can be ~10% short)`}
                </dd>
              </dl>
              <p>
                <Link href={measureHref} className="btn btn-secondary btn-small">
                  Open measurement
                </Link>
              </p>
            </>
          ) : (
            <p>
              <Link href={measureHref} className="btn btn-primary btn-small">
                Measure boom and stick
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/** The customer has started but not sent yet. */
function DraftNote({ order }: { order: PortalOrder }) {
  const draft = order.links.find((link) => link.submission?.status === "DRAFT")?.submission;
  if (!draft) return null;
  return (
    <section className="portal-card">
      <h2>Customer answers</h2>
      <p className="portal-muted">
        The customer is filling in the form ({draft.photos.length} photos so far, last saved {showDate(draft.updatedAt)}).
        Answers show here once they press Send.
      </p>
    </section>
  );
}

function Review({ order, submission }: { order: PortalOrder; submission: PortalSubmission }) {
  const answers = submission.answers as SubmittedAnswers;
  const photoText = copyFor("en").photosText as Record<string, { title: string } | undefined>;
  const rows = factFields(order).map((field) => {
    const current = orderValue(order, field);
    const answer = answerValue(answers, field);
    const same = answer === null || showFact(field, answer) === showFact(field, current);
    return { field, current, answer, same };
  });
  const toApply = rows.filter((row) => !row.same);

  return (
    <section className="portal-card portal-stack">
      <div className="portal-head">
        <div>
          <h2>Customer answers</h2>
          <p className="portal-muted">
            {submissionStatus[submission.status]} · sent {showDate(submission.submittedAt)}
            {submission.reviewedAt ? ` · reviewed ${showDate(submission.reviewedAt)}` : ""}
          </p>
        </div>
        {submission.status === "SUBMITTED" ? (
          <form action={markReviewed.bind(null, order.number)}>
            <button className="btn btn-primary">Mark answers reviewed</button>
          </form>
        ) : null}
      </div>

      <form action={applyAnswers.bind(null, order.number)} className="portal-stack">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Fact</th>
              <th>On the order</th>
              <th>Customer answer</th>
              <th>Apply</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.field} className={row.same ? undefined : "is-different"}>
                <td>{factLabels[row.field]}</td>
                <td>{showFact(row.field, row.current) || <span className="portal-missing">Not known</span>}</td>
                <td>
                  {row.answer === null ? (
                    <span className="portal-muted">Not asked</span>
                  ) : (
                    <>
                      {showFact(row.field, row.answer)}
                      {row.same ? <span className="portal-muted"> · confirmed</span> : null}
                    </>
                  )}
                </td>
                <td>
                  {row.same ? null : (
                    <input type="checkbox" name="field" value={row.field} defaultChecked aria-label={`Apply ${factLabels[row.field]}`} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {toApply.length > 0 ? (
          <div>
            <button className="btn btn-primary">Apply ticked answers to the order</button>
          </div>
        ) : (
          <p className="portal-muted">Every answer matches the order.</p>
        )}
      </form>

      <div className="portal-columns">
        <div>
          <h3>On site</h3>
          <dl className="portal-facts">
            <dt>Filled in by</dt>
            <dd>{answers.filledBy || <span className="portal-muted">Not asked (sent before this was added)</span>}</dd>
            <dt>Meets the technician</dt>
            <dd>{answers.contact?.firstName || <span className="portal-muted">Not given</span>}</dd>
            <dt>Phone</dt>
            <dd>
              {answers.contact?.phone ? (
                <a href={`tel:${answers.contact.phone.replace(/[^\d+]/g, "")}`}>{answers.contact.phone}</a>
              ) : (
                <span className="portal-muted">Not given</span>
              )}
            </dd>
            <dt>Old machine control fitted</dt>
            <dd>{oldSystemLabels[answers.oldSystem] ?? <span className="portal-muted">Not given</span>}</dd>
          </dl>
        </div>
        <div>
          <h3>Readiness checklist</h3>
          <ul className="portal-checks">
            {checklistIds.map((id) => (
              <li key={id} className={answers.checklist?.[id] ? "is-done" : undefined}>
                {answers.checklist?.[id] ? "✓" : "○"} {checklistLabels[id]}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div>
        <h3>Photos ({submission.photos.length})</h3>
        <div className="portal-photos">
          {submission.photos.map((photo) => (
            <figure key={photo.id}>
              <a href={`/portal/photos/${photo.id}`} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- private photo streamed by our route */}
                <img src={`/portal/photos/${photo.id}`} alt={photoText[photo.slot]?.title ?? photo.slot} loading="lazy" />
              </a>
              <figcaption>{photoText[photo.slot]?.title ?? photo.slot}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The address customers open, taken from this request (localhost, preview or live). */
async function siteOrigin(): Promise<string> {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const protocol = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}
