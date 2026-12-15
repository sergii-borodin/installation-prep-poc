import { Suspense } from "react";
import { io } from "next/cache";
import { Loader } from "@/app/components/Loader";
import { Wizard } from "@/app/components/Wizard";
import { I18nProvider } from "@/app/i18n/i18n";
import { copyFor, initialLang, type Locale } from "@/app/i18n/strings";
import { pickMissingFields } from "@/app/lib/data";
import { resolveLink, type CustomerOrder, type LinkLookup } from "@/lib/links";

export default function PrepPage({
  params,
  searchParams,
}: PageProps<"/prep/[token]">) {
  return (
    <Suspense fallback={<Loader label={copyFor("da").loading} />}>
      <PrepWizard params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PrepWizard({
  params,
  searchParams,
}: {
  params: PageProps<"/prep/[token]">["params"];
  searchParams: PageProps<"/prep/[token]">["searchParams"];
}) {
  const { token } = await params;
  const search = toSearch(await searchParams);
  const lang = initialLang(search);
  // io() tells Next.js everything below must be fresh for every request,
  // not saved in the prerendered page: the link check and the random questions.
  await io();

  // The order comes from the token only. Expiry and revocation are checked
  // on every request. Opening the page does not mark the link OPENED
  // (email scanners open links); that happens on the first real action.
  const link = await resolveLink(token);
  if (link.state !== "ok") return <LinkProblem state={link.state} lang={lang} />;

  // Pick the random questions here on the server, so the server render
  // and the browser render show the same ones.
  const missingFields = pickMissingFields();
  return (
    <I18nProvider lang={lang}>
      <Wizard
        order={sketchOrder(link.order)}
        search={search}
        initialMissingFields={missingFields}
      />
    </I18nProvider>
  );
}

// Temporary bridge to the wizard from the sketch, until it is rebuilt around
// the questions in CLAUDE.md. Only machine facts are passed; the order
// decisions stay on the server, so the old wizard still asks its own
// tiltrotator, antenna and screen questions for now.
function sketchOrder(order: CustomerOrder) {
  const { brand, model } = order.facts;
  return {
    ref: order.ref,
    machine: [brand, model].filter(Boolean).join(" "),
    tiltrotator: "",
    antenna: "",
    screen: "",
  };
}

function LinkProblem({
  state,
  lang,
}: {
  state: Exclude<LinkLookup["state"], "ok">;
  lang: Locale;
}) {
  const copy = copyFor(lang);
  const text = copy.linkState[state];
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

function toSearch(
  params: Record<string, string | string[] | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") search.append(key, value);
    else if (Array.isArray(value)) {
      for (const item of value) search.append(key, item);
    }
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}
