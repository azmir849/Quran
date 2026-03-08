import { Language } from "@quranjs/api";
import { createQuranClient } from "./quranClient";

let chaptersCache: any[] | null = null;

export const getChapters = async (language?: Language) => {
  const client = createQuranClient({ language });
  try {
    const chapters = await client.chapters.findAll({ language });
    chaptersCache = chapters;
    return chapters;
  } catch {
    return [];
  }
};

export const getChapterById = async (id: string, language?: Language) => {
  const client = createQuranClient({ language });
  try {
    const ch = await client.chapters.findById(id as any, { language });
    return ch;
  } catch {
    const fromCache = chaptersCache?.find((c: any) => String(c.id) === String(id));
    if (fromCache) return fromCache;
    try {
      const all = await client.chapters.findAll({ language });
      const found = all.find((c: any) => String(c.id) === String(id));
      if (!found) throw new Error("Chapter not found");
      chaptersCache = all;
      return found;
    } catch {
      throw new Error("Failed to load chapter");
    }
  }
};

export const getChapterInfo = async (id: string, language?: Language) => {
  const client = createQuranClient({ language });
  const info = await client.chapters.findInfoById(id as any, { language });
  return info;
};

export const getVersesByChapter = async (
  id: string,
  language?: Language,
  opts?: { translations?: Array<number | string> }
) => {
  const client = createQuranClient({ language });
  try {
    const verses = await client.verses.findByChapter(id as any, {
      language,
      words: true,
      translations: opts?.translations,
      fields: { textUthmani: true, textIndopak: false, imageUrl: false, textUthmaniTajweed: false },
      wordFields: { textUthmani: true, verseKey: true },
      translationFields: { resourceName: true },
    } as any);
    return verses;
  } catch {
    return [];
  }
};

export const getRecitations = async () => {
  const client = createQuranClient({});
  try {
    const recitations = await client.resources.findAllRecitations();
    return recitations;
  } catch {
    return [];
  }
};

export const getChapterAudio = async (reciterId: string, chapterId: string) => {
  const client = createQuranClient({});
  const audio = await client.audio.findChapterRecitationById(reciterId, chapterId as any);
  return audio;
};

export const getVerseAudio = async (reciterId: string, verseKey: string) => {
  console.log(`getVerseAudio called: reciterId=${reciterId}, verseKey=${verseKey}`);
  const client = createQuranClient({});
  try {
    const res = await client.audio.findVerseRecitationsByKey(verseKey as any, reciterId, {
      fields: { segments: true, format: true },
    } as any);
    console.log(`getVerseAudio result:`, res);
    return res.audioFiles?.[0];
  } catch (error) {
    console.error(`getVerseAudio error:`, error);
    return undefined;
  }
};

export const getVerseAudiosByChapter = async (reciterId: string, chapterId: string) => {
  console.log(`getVerseAudiosByChapter called: reciterId=${reciterId}, chapterId=${chapterId}`);
  const client = createQuranClient({});
  try {
    console.log(`Calling client.audio.findVerseRecitationsByChapter with:`, {
      chapterId: chapterId as any,
      reciterId: reciterId,
      fields: { format: true, segments: true }
    });
    
    const res = await client.audio.findVerseRecitationsByChapter(chapterId as any, reciterId, {
      fields: { format: true, segments: true },
    } as any);
    
    console.log(`Raw API response:`, JSON.stringify(res, null, 2));
    
    // Check if the response has the expected structure
    if (res && Array.isArray(res.audioFiles)) {
      console.log(`Found ${res.audioFiles.length} audio files`);
      res.audioFiles.forEach((file, index) => {
        console.log(`Audio file ${index}:`, {
          verseKey: file.verseKey,
          url: file.url,
          audioUrl: file.audioUrl,
          segments: file.segments,
          format: file.format
        });
      });
      return res.audioFiles;
    } else {
      console.warn('Unexpected API response structure:', res);
      return [];
    }
  } catch (error) {
    console.error(`getVerseAudiosByChapter error:`, error);
    return [];
  }
};
