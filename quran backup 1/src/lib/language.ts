import { Language } from "@quranjs/api";

export const parseLanguage = (lang?: string): Language | undefined => {
  const v = (Array.isArray(lang) ? lang[0] : lang)?.toLowerCase();
  if (!v) return undefined;
  switch (v) {
    case "ar":
    case "arabic":
      return Language.ARABIC;
    case "en":
    case "english":
      return Language.ENGLISH;
    case "ur":
    case "urdu":
      return Language.URDU;
    default:
      return undefined;
  }
};

export const toLangParam = (l?: Language): string | undefined => {
  if (!l) return undefined;
  return l;
};
