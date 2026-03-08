import { Language } from "@quranjs/api";
import { parseLanguage } from "@/lib/language";
import { getChapters } from "@/lib/quran";
import ChapterCard from "@/components/ChapterCard";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default async function Home(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const missingCreds =
    !process.env.QURAN_CLIENT_ID ||
    !process.env.QURAN_CLIENT_SECRET ||
    process.env.QURAN_CLIENT_ID === "your_client_id" ||
    process.env.QURAN_CLIENT_SECRET === "your_client_secret";
  if (missingCreds) {
    return (
      <div className="min-h-screen bg-white px-6 py-10 text-black dark:bg-black dark:text-zinc-50">
        <main className="mx-auto max-w-2xl space-y-4">
          <h1 className="text-2xl font-semibold">QuranJS API Demo</h1>
          <p>Set QURAN_CLIENT_ID and QURAN_CLIENT_SECRET in .env.local</p>
        </main>
      </div>
    );
  }

  const sp = await props.searchParams;
  const lang = parseLanguage(sp?.lang as string) ?? Language.ENGLISH;
  const list = await getChapters(lang);

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-10 text-zinc-50">
      <main className="mx-auto max-w-6xl space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-semibold">Surahs</h1>
          <LanguageSwitcher pathname="/" lang={lang} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((ch) => <ChapterCard key={ch.id} chapter={ch} lang={lang} />)}
        </div>
      </main>
    </div>
  );
}
