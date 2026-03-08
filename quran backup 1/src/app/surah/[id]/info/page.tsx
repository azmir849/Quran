import { parseLanguage } from "@/lib/language";
import { getChapterInfo, getChapterById } from "@/lib/quran";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export const dynamic = "force-dynamic";

export default async function SurahInfoPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const lang = parseLanguage(sp?.lang as string);
  let info: any | null = null;
  let chapter: any | null = null;
  try {
    [info, chapter] = await Promise.all([getChapterInfo(String(id), lang), getChapterById(String(id), lang)]);
  } catch {
    info = null;
  }
  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-10 text-zinc-50">
      <main className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">
            {chapter?.transliteratedName ?? `Surah ${id ?? ""}`} — Info
          </h1>
          <LanguageSwitcher pathname={`/surah/${id}/info`} params={{ id: String(id) }} lang={lang} />
        </div>
        {info ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 space-y-4">
            <div className="text-zinc-300 text-sm">{info.languageName}</div>
            <div className="text-base leading-7 whitespace-pre-line">{info.shortText}</div>
            <div className="text-base leading-7 whitespace-pre-line">{info.text}</div>
            <div className="text-sm text-zinc-400">Source: {info.source}</div>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-zinc-300">
            Unable to load chapter info right now.
          </div>
        )}
      </main>
    </div>
  );
}
