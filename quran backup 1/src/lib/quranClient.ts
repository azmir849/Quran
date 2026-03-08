import { Language, QuranClient } from "@quranjs/api";

type CreateOptions = {
  language?: Language;
};

export const createQuranClient = (opts?: CreateOptions) => {
  const base: any = {
    clientId: process.env.QURAN_CLIENT_ID!,
    clientSecret: process.env.QURAN_CLIENT_SECRET!,
    defaults: { language: opts?.language ?? Language.ENGLISH },
  };
  if (process.env.QURAN_AUTH_BASE_URL) base.authBaseUrl = process.env.QURAN_AUTH_BASE_URL;
  if (process.env.QURAN_CONTENT_BASE_URL) base.contentBaseUrl = process.env.QURAN_CONTENT_BASE_URL;
  return new QuranClient(base);
};
