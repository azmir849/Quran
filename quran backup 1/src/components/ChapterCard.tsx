import { Language } from "@quranjs/api";

export type ChapterCardProps = {
  chapter: {
    id: number;
    transliteratedName: string;
    nameSimple: string;
    nameArabic: string;
    translatedName?: { name: string; languageName?: string };
    versesCount: number;
  };
  lang?: Language;
};

export default function ChapterCard({ chapter, lang }: ChapterCardProps) {
  const langParam = lang ?? Language.ENGLISH;
  return (
    <a href={`/surah/${chapter.id}?lang=${langParam}`} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-4 hover:bg-zinc-800 transition-colors">
      <div className="flex items-center gap-4">
        <div className="relative h-10 w-10">
          <div className="absolute inset-0 rotate-45 rounded-md border border-zinc-700 bg-zinc-800"></div>
          <div className="relative flex h-full w-full items-center justify-center text-sm font-semibold -rotate-45">
            {chapter.id}
          </div>
        </div>
        <div className="flex flex-col">
          <div className="text-lg font-semibold">{chapter.transliteratedName ?? chapter.nameSimple}</div>
          <div className="text-sm text-zinc-400">{chapter.translatedName?.name}</div>
        </div>
      </div>
      <div className="text-right">
        <div className="text-lg font-medium">{chapter.nameArabic}</div>
        <div className="text-sm text-zinc-400">{chapter.versesCount} Ayahs</div>
      </div>
    </a>
  );
}
