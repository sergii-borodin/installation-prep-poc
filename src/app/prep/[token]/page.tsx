import { Suspense } from "react";
import { Wizard } from "@/app/components/Wizard";
import { I18nProvider } from "@/app/i18n/i18n";
import { initialLang } from "@/app/i18n/strings";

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
  return (
    <I18nProvider lang={initialLang(search)}>
      <Wizard token={token} search={search} />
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
