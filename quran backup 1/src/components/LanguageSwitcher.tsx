import Link from "next/link";
import { Language } from "@quranjs/api";

type Props = {
  pathname: string;
  params?: Record<string, string | number>;
  lang?: Language;
};

export default function LanguageSwitcher({ pathname, params, lang }: Props) {
  const makeHref = (l: Language) => {
    const query = new URLSearchParams({ ...Object.fromEntries(Object.entries(params ?? {}).map(([k, v]) => [k, String(v)])), lang: l }).toString();
    return `${pathname}?${query}`;
  };
  const languages: Array<{ key: Language; label: string }> = [
    { key: Language.ENGLISH, label: "EN" },
    { key: Language.ARABIC, label: "AR" },
    { key: Language.URDU, label: "UR" },
  ];
  return (
    <div className="flex gap-2">
      {languages.map(({ key, label }) => (
        <Link
          key={key}
          href={makeHref(key)}
          className={`rounded-md border px-3 py-1 text-sm ${lang === key ? "border-zinc-200 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"}`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}
