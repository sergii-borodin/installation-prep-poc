import { Suspense } from "react";
import { io } from "next/cache";
import { Wizard } from "@/app/components/Wizard";
import { I18nProvider } from "@/app/i18n/i18n";
import { initialLang } from "@/app/i18n/strings";
import { pickMissingFields } from "@/app/lib/data";

export default function PrepPage({
  params,
  searchParams,
}: PageProps<"/prep/[token]">) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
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
  // Pick the random questions once, here on the server, so the server render
  // and the browser render show the same ones. io() tells Next.js this value
  // must be fresh for every request, not saved in the prerendered page.
  await io();
  const missingFields = pickMissingFields();
  return (
    <I18nProvider lang={initialLang(search)}>
      <Wizard
        token={token}
        search={search}
        initialMissingFields={missingFields}
      />
    </I18nProvider>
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
