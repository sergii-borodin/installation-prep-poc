import { Suspense } from "react";
import { io } from "next/cache";
import { Loader } from "@/app/components/Loader";
import { PrintButton } from "@/app/components/PrintButton";
import { copyFor, fill } from "@/app/i18n/strings";
import { resolveLink } from "@/lib/links";

/**
 * The printable measuring mark: a black square, 180 mm along each outer
 * edge, that the customer tapes on the boom before the left-side photo.
 * Staff click its corners in the portal to get the scale in the arm's plane.
 * Shows only the order number, like the rest of the customer app.
 */
export default function MarkPage({ params, searchParams }: PageProps<"/prep/[token]/mark">) {
  return (
    <Suspense fallback={<Loader label={copyFor("da").loading} />}>
      <Mark params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Mark({
  params,
  searchParams,
}: {
  params: PageProps<"/prep/[token]/mark">["params"];
  searchParams: PageProps<"/prep/[token]/mark">["searchParams"];
}) {
  const { token } = await params;
  const { lang: langParam } = await searchParams;
  const copy = copyFor(langParam === "en" ? "en" : "da");
  await io();
  const link = await resolveLink(token);
  if (link.state !== "ok") {
    const text = copy.linkState[link.state];
    return (
      <div className="app">
        <main className="main">
          <div className="card">
            <h1>{text.title}</h1>
            <p>{text.text}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="mark-page">
      <div className="mark-screen-only">
        <h1>{copy.mark.title}</h1>
        <ol>
          {copy.mark.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <PrintButton label={copy.mark.print} />
      </div>
      <div className="mark-sheet">
        <div className="mark-square" aria-hidden="true">
          <div className="mark-inner">
            <span>{link.plan.company}</span>
          </div>
        </div>
        <p className="mark-caption">{fill(copy.mark.caption, { company: link.plan.company })}</p>
        <div className="mark-check">
          <span className="mark-check-line" />
          <p>{copy.mark.check}</p>
        </div>
      </div>
    </div>
  );
}
