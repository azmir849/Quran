"use client";
import { useEffect, useMemo, useRef, useState } from "react";

type Reciter = { id: number; name?: string; translatedName?: { name?: string } };

type Props = {
  chapterId: string | number;
  reciters: Reciter[];
  initialReciterId?: number;
  initialAudioUrl?: string;
  selectedReciterId?: number;
  onReciterChange?: (id: number) => void;
  approxDurationSec?: number;
  onPlayAyahByAyah?: () => void;
};

export default function ChapterAudio({ chapterId, reciters, initialReciterId, initialAudioUrl, selectedReciterId, onReciterChange, approxDurationSec, onPlayAyahByAyah }: Props) {
  const firstId = selectedReciterId ?? initialReciterId ?? (reciters[0]?.id ?? 0);
  const [reciterId, setReciterId] = useState<number>(firstId);
  const [audioUrl, setAudioUrl] = useState<string | undefined>(initialAudioUrl);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const controlled = typeof selectedReciterId === "number";
  useEffect(() => {
    if (controlled) {
      setReciterId(selectedReciterId as number);
    }
  }, [controlled, selectedReciterId]);

  const displayName = useMemo(() => {
    const r = reciters.find((x) => x.id === reciterId);
    return r?.translatedName?.name || r?.name || `Reciter ${reciterId}`;
  }, [reciters, reciterId]);

  useEffect(() => {
    if (!reciterId || !chapterId) return;
    if (initialAudioUrl && reciterId === firstId) return;
    let aborted = false;
    (async () => {
      setLoading(true);
      try {
        const u = new URL("/api/audio/chapter", window.location.origin);
        u.searchParams.set("reciter", String(reciterId));
        u.searchParams.set("surah", String(chapterId));
        const res = await fetch(u.toString(), { cache: "no-store" });
        if (!res.ok) throw new Error("audio fetch failed");
        const json = (await res.json()) as { audioUrl?: string; proxyUrl?: string };
        if (!aborted) setAudioUrl(json.proxyUrl || json.audioUrl);
      } catch {
        if (!aborted) setAudioUrl(undefined);
      } finally {
        if (!aborted) setLoading(false);
      }
    })();
    return () => {
      aborted = true;
    };
  }, [reciterId, chapterId]);

  useEffect(() => {
    if (audioRef.current && audioUrl) {
      audioRef.current.pause();
      audioRef.current.src = audioUrl;
      void audioRef.current.load();
    }
  }, [audioUrl]);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm text-zinc-400">Chapter Audio</div>
          <div className="text-base font-medium">{displayName}</div>
          {approxDurationSec != null ? (
            <div className="text-xs text-zinc-500">Approx duration: {new Date(approxDurationSec * 1000).toISOString().substring(11, 19)}</div>
          ) : null}
        </div>
        <select
          className="rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-200"
          value={reciterId}
          onChange={(e) => {
            const val = Number(e.target.value);
            if (controlled && onReciterChange) onReciterChange(val);
            else setReciterId(val);
          }}
          disabled={loading}
        >
          {reciters.map((r) => (
            <option key={r.id} value={r.id}>
              {r.translatedName?.name || r.name || `Reciter ${r.id}`}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-3">
        <div className="mb-2">
          <button
            className="rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-700"
            onClick={() => onPlayAyahByAyah && onPlayAyahByAyah()}
          >
            Play with Highlight (Ayah by Ayah)
          </button>
        </div>
        {audioUrl ? (
          <audio ref={audioRef} controls className="w-full">
            <source src={audioUrl} />
          </audio>
        ) : (
          <div className="text-sm text-zinc-500">Audio unavailable</div>
        )}
      </div>
    </div>
  );
}
