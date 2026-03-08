import { parseLanguage } from "@/lib/language";
import { getChapterById, getVersesByChapter, getRecitations, getChapterAudio } from "@/lib/quran";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Language } from "@quranjs/api";
import { sanitizeTranslationHtml } from "@/lib/html";
import SurahReader from "@/components/SurahReader";

export const dynamic = "force-dynamic";

export default async function SurahPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const lang = parseLanguage(sp?.lang as string);
  let chapter: any | null = null;
  let verses: any[] = [];
  let reciters: any[] = [];
  let initialReciterId: number | undefined = undefined;
  let initialAudioUrl: string | undefined = undefined;
  try {
    chapter = await getChapterById(String(id), lang);
    const defaultTranslations =
      lang === Language.ENGLISH ? [20] : undefined;
    verses = await getVersesByChapter(String(id), lang, { translations: defaultTranslations });
    reciters = await getRecitations();
    if (Array.isArray(reciters) && reciters.length > 0) {
      const prefer = reciters.find((r: any) => r.id === 2) ?? reciters.find((r: any) => r.id === 7) ?? reciters[0];
      initialReciterId = prefer?.id;
      if (initialReciterId != null) {
        const audio = await getChapterAudio(String(initialReciterId), String(id));
        if (audio?.audioUrl) {
          initialAudioUrl = `/api/audio/proxy?url=${encodeURIComponent(audio.audioUrl)}`;
        }
      }
    }
  } catch (e) {
    console.log(e);
    chapter = null;
  }
  const headerTitle = chapter?.transliteratedName ?? `Surah ${id ?? ""}`;

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-10 text-zinc-50">
      <main className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-semibold">{headerTitle}</h1>
          <LanguageSwitcher pathname={`/surah/${id}`} params={{ id }} lang={lang} />
        </div>
        {chapter ? (
          <>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="text-2xl font-semibold">{chapter.nameArabic}</div>
                  <div className="text-zinc-400">{chapter.translatedName?.name}</div>
                </div>
                <div className="text-right text-zinc-300">
                  <div>{chapter.versesCount} Ayahs</div>
                  <div className="capitalize">{chapter.revelationPlace}</div>
                </div>
              </div>
            </div>
            <SurahReader
              chapterId={id}
              reciters={reciters}
              initialReciterId={initialReciterId}
              initialAudioUrl={initialAudioUrl}
              verses={verses as any}
            />
          </>
        ) : (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-zinc-300">
            Unable to load this surah right now.
          </div>
        )}
        <div>
          <a
            href={`/surah/${id}/info${lang ? `?lang=${lang}` : ""}`}
            className="inline-block rounded-md border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm hover:bg-zinc-800"
          >
            View Info
          </a>
        </div>
      </main>
    </div>
  );
}
