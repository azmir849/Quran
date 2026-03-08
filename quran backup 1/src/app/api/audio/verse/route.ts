import { NextRequest } from "next/server";
import { getVerseAudio, getChapterAudio } from "@/lib/quran";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key") || searchParams.get("verseKey");
  const reciter = searchParams.get("reciter") || searchParams.get("reciterId");
  if (!key || !reciter) return new Response("Missing params", { status: 400 });
  
  console.log(`Fetching verse audio for key ${key}, reciter ${reciter}`);
  
  try {
    // Try to get individual verse audio first
    const verseAudio = await getVerseAudio(String(reciter), String(key));
    console.log(`Verse audio response:`, verseAudio);
    
    const origin = new URL(req.url).origin;
    let audioUrl: string | undefined;
    let segments: Array<[number, number]> | undefined;
    
    if (verseAudio?.url) {
      // Use individual verse audio if available
      audioUrl = verseAudio.url;
      segments = verseAudio.segments;
      
      // Convert relative paths to full URLs
      if (audioUrl && !audioUrl.startsWith('http')) {
        // Convert the path pattern from the API to the correct URL format
        const parts = audioUrl.split('/');
        if (parts.length >= 4) {
          const reciterName = parts[0].toLowerCase();
          const recitationType = parts[1].toLowerCase();
          const verseFile = parts[3];
          
          let formattedReciter = reciterName;
          if (reciterName === 'abdulbaset') {
            formattedReciter = 'abdul_baset';
          }
          
          audioUrl = `https://download.quranicaudio.com/qdc/${formattedReciter}/${recitationType}/${verseFile}`;
        } else {
          audioUrl = `https://download.quranicaudio.com/qdc/${audioUrl}`;
        }
      }
    } else {
      // Fallback: Use chapter audio and create virtual segments
      console.log(`Individual verse audio not found, falling back to chapter audio for ${key}`);
      
      // Extract chapter from verse key (e.g., "114:1" -> "114")
      const [chapterStr] = key.split(':');
      const chapterAudio = await getChapterAudio(String(reciter), chapterStr);
      console.log(`Chapter audio response:`, chapterAudio);
      
      if (chapterAudio?.audioUrl) {
        audioUrl = chapterAudio.audioUrl;
        
        // Convert chapter audio URL if needed
        if (audioUrl && !audioUrl.startsWith('http')) {
          audioUrl = `https://download.quranicaudio.com/qdc/${audioUrl}`;
        }
        
        // Create virtual segments for this verse (approximate timing)
        // This is a simplified approach - in production you'd want actual timing data
        const verseNumber = parseInt(key.split(':')[1]);
        const estimatedStart = (verseNumber - 1) * 10; // Rough estimate: 10 seconds per verse
        const estimatedEnd = verseNumber * 10;
        segments = [[estimatedStart, estimatedEnd]];
        
        console.log(`Created virtual segments for verse ${key}: start=${estimatedStart}, end=${estimatedEnd}`);
      }
    }
    
    const proxyUrl = audioUrl ? `${origin}/api/audio/proxy?url=${encodeURIComponent(audioUrl)}` : undefined;
    
    console.log(`Verse ${key}: final URL = ${audioUrl}, proxy URL = ${proxyUrl}, has segments = ${!!segments}`);
    
    return Response.json({ 
      audioUrl: audioUrl, 
      proxyUrl, 
      verseKey: key, 
      segments: segments, 
      format: 'mp3',
      fallback: !verseAudio?.url // Indicate this is a fallback
    });
  } catch (error) {
    console.error(`Error fetching verse audio for ${key}:`, error);
    return new Response("Failed to fetch verse audio", { status: 502 });
  }
}
