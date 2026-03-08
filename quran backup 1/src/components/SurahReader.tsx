"use client";
import ChapterAudio from "@/components/ChapterAudio";
import VerseList from "@/components/VerseList";
import { useEffect, useState, useRef } from "react";

type Word = { audioUrl?: string; textUthmani?: string };
type Translation = { text?: string; resourceName?: string };
type Verse = {
  verseKey?: string;
  verseNumber?: number;
  chapterId?: number | string;
  textUthmani?: string;
  textUthmaniSimple?: string;
  words?: Word[];
  translations?: Translation[];
};

type Reciter = { id: number; name?: string; translatedName?: { name?: string } };

type Props = {
  chapterId: string | number;
  reciters: Reciter[];
  initialReciterId?: number;
  initialAudioUrl?: string;
  verses: Verse[];
};

export default function SurahReader({ chapterId, reciters, initialReciterId, initialAudioUrl, verses }: Props) {
  const [reciterId, setReciterId] = useState<number | undefined>(initialReciterId);
  const [playAllSignal, setPlayAllSignal] = useState(0);
  const [approxDurationSec, setApproxDurationSec] = useState<number | undefined>();
  const verseListRef = useRef<{ playAll: () => void }>(null);

  useEffect(() => {
    let aborted = false;
    (async () => {
      try {
        const u = new URL("/api/audio/verses", window.location.origin);
        u.searchParams.set("surah", String(chapterId));
        if (reciterId != null) u.searchParams.set("reciter", String(reciterId));
        const res = await fetch(u.toString(), { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as { items: { segments?: Array<[number, number]> }[] };
        const total = (json.items || []).reduce((acc, item) => {
          if (!Array.isArray(item.segments) || item.segments.length === 0) return acc;
          const last = item.segments[item.segments.length - 1];
          const dur = Math.max(0, (last?.[1] ?? 0));
          return acc + dur;
        }, 0);
        if (!aborted) setApproxDurationSec(Math.round(total));
      } catch {}
    })();
    return () => {
      aborted = true;
    };
  }, [chapterId, reciterId]);

  const triggerPlayAll = () => {
    // First try to use verse list ref for better coordination
    if (verseListRef.current?.playAll) {
      verseListRef.current.playAll();
    } else {
      // Fallback to signal-based approach
      setPlayAllSignal((v) => v + 1);
    }
  };
  return (
    <div className="space-y-3">
      <ChapterAudio
        chapterId={chapterId}
        reciters={reciters}
        initialReciterId={initialReciterId}
        initialAudioUrl={initialAudioUrl}
        selectedReciterId={reciterId}
        onReciterChange={setReciterId}
        approxDurationSec={approxDurationSec}
        onPlayAyahByAyah={triggerPlayAll}
      />
      <VerseList
        ref={verseListRef}
        chapterId={chapterId}
        verses={verses}
        reciters={reciters}
        initialReciterId={initialReciterId}
        selectedReciterId={reciterId}
        onReciterChange={setReciterId}
        playAllSignal={playAllSignal}
      />
    </div>
  );
}
