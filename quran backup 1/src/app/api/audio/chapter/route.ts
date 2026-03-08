import { NextRequest } from "next/server";
import { getChapterAudio } from "@/lib/quran";
import { createQuranClient } from "@/lib/quranClient";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chapterId = searchParams.get("surah") || searchParams.get("chapter") || searchParams.get("id");
  const reciterId = searchParams.get("reciter") || searchParams.get("reciterId");
  if (!chapterId || !reciterId) return new Response("Missing params", { status: 400 });
  try {
    const audio = await getChapterAudio(String(reciterId), String(chapterId));
    const origin = new URL(req.url).origin;

    const testPlayable = async (url?: string) => {
      if (!url) return false;
      try {
        const head = await fetch(url, { method: "HEAD" });
        if (head.ok && (head.headers.get("content-type") || "").includes("audio")) return true;
      } catch {}
      try {
        const small = await fetch(url, { headers: { Range: "bytes=0-0" } });
        return small.ok && ((small.headers.get("content-type") || "").includes("audio"));
      } catch {
        return false;
      }
    };

    let chosen = audio?.audioUrl;
    const client = createQuranClient({});
    const numericChapterId = Number(chapterId);
    
    if (!(await testPlayable(chosen))) {
      // Try within the same reciter only, and match the current chapter
      try {
        const allForReciter = await client.audio.findAllChapterRecitations(reciterId as string);
        const match = allForReciter.find((x: any) => x.chapterId === numericChapterId);
        if (match && (await testPlayable(match.audioUrl))) {
          chosen = match.audioUrl;
        }
      } catch (error) {
        console.warn('Failed to get reciter audios:', error);
      }
    }
    
    if (!(await testPlayable(chosen))) {
      // As a last resort, probe other reciters but only for this chapter
      try {
        const recitations = await client.resources.findAllRecitations();
        for (const r of recitations) {
          try {
            const a = await client.audio.findChapterRecitationById(String(r.id), chapterId as any);
            if (await testPlayable(a?.audioUrl)) {
              chosen = a?.audioUrl;
              break;
            }
          } catch {}
        }
      } catch (error) {
        console.warn('Failed to get other reciters:', error);
      }
    }
    
    if (!chosen) {
      return Response.json({ 
        audioUrl: null, 
        proxyUrl: null, 
        id: audio?.id, 
        format: audio?.format ?? "mp3",
        error: "No playable audio found for this chapter"
      });
    }
    
    const proxyUrl = `${origin}/api/audio/proxy?url=${encodeURIComponent(chosen)}`;
    return Response.json({ 
      audioUrl: chosen, 
      id: audio?.id, 
      format: audio?.format ?? "mp3", 
      proxyUrl 
    });
  } catch (error) {
    console.error('Chapter audio fetch error:', error);
    return Response.json({ 
      audioUrl: null, 
      proxyUrl: null, 
      error: "Failed to fetch chapter audio"
    }, { status: 200 }); // Return 200 to prevent client errors
  }
}
