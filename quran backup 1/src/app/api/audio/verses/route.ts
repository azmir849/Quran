import { NextRequest } from "next/server";
import { getVerseAudiosByChapter, getChapterAudio } from "@/lib/quran";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chapterId = searchParams.get("surah") || searchParams.get("chapter") || searchParams.get("id");
  const reciter = searchParams.get("reciter") || searchParams.get("reciterId");
  if (!chapterId || !reciter) return new Response("Missing params", { status: 400 });
  
  console.log(`Fetching verse audios for chapter ${chapterId}, reciter ${reciter}`);
  
  try {
    // Try to get individual verse audios first
    const list = await getVerseAudiosByChapter(String(reciter), String(chapterId));
    console.log(`Found ${list.length} verse audios`);
    
    const origin = new URL(req.url).origin;
    
    // Always use chapter audio and create virtual segments for each verse
    // since individual verse audio files don't exist on the server
    console.log(`Using chapter audio and creating virtual segments for verses`);
    
    const chapterAudio = await getChapterAudio(String(reciter), String(chapterId));
    console.log(`Chapter audio response:`, chapterAudio);
    
    if (!chapterAudio?.audioUrl) {
      return Response.json({ items: [] });
    }
    
    let chapterAudioUrl = chapterAudio.audioUrl;
    if (chapterAudioUrl && !chapterAudioUrl.startsWith('http')) {
      chapterAudioUrl = `https://download.quranicaudio.com/qdc/${chapterAudioUrl}`;
    }
    
    // Get verses for this chapter to create virtual segments
    const { getVersesByChapter } = await import("@/lib/quran");
    const verses = await getVersesByChapter(String(chapterId));
    
    // Create virtual segments for each verse (approximate timing)
    const items = verses.map((verse: any, index: number) => {
      const verseKey = verse.verseKey || `${chapterId}:${index + 1}`;
      const estimatedStart = index * 15; // Rough estimate: 15 seconds per verse
      const estimatedEnd = (index + 1) * 15;
      
      return {
        verseKey: verseKey,
        url: chapterAudioUrl,
        segments: [[estimatedStart, estimatedEnd]],
        proxyUrl: `${origin}/api/audio/proxy?url=${encodeURIComponent(chapterAudioUrl)}`,
        virtual: true // Mark as virtual/fallback
      };
    });
    
    console.log(`Created ${items.length} virtual verse audios from chapter audio`);
    return Response.json({ items });
  } catch (error) {
    console.error('Error fetching verse audios:', error);
    return Response.json({ items: [] }, { status: 200 });
  }
}
