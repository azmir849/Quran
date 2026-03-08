"use client";
import { useEffect, useMemo, useRef, useState, forwardRef, useImperativeHandle, useCallback } from "react";
import { sanitizeTranslationHtml } from "@/lib/html";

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
  verses: Verse[];
  reciters: Reciter[];
  initialReciterId?: number;
  selectedReciterId?: number;
  onReciterChange?: (id: number) => void;
  playAllSignal?: number;
};

const VerseList = forwardRef<{ playAll: () => void }, Props>(
  ({ chapterId, verses, reciters, initialReciterId, selectedReciterId, onReciterChange, playAllSignal }: Props, ref) => {
  const firstId = selectedReciterId ?? initialReciterId ?? (reciters[0]?.id ?? 0);
  const [reciterId, setReciterId] = useState<number>(firstId);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const displayName = useMemo(() => {
    const r = reciters.find((x) => x.id === reciterId);
    return r?.translatedName?.name || r?.name || `Reciter ${reciterId}`;
  }, [reciterId, reciters]);

  const listRef = useRef<HTMLDivElement>(null);
  const [currentVerseKey, setCurrentVerseKey] = useState<string | undefined>();
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState<number | undefined>();
  const [sequence, setSequence] = useState<{ verseKey: string; url?: string; proxyUrl?: string; segments?: Array<[number, number]> }[] | null>(null);
  const [seqIndex, setSeqIndex] = useState<number>(-1);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const interactionHandlerRef = useRef<(() => void) | null>(null);



  const controlled = typeof selectedReciterId === "number";
  useEffect(() => {
    if (controlled) setReciterId(selectedReciterId as number);
  }, [controlled, selectedReciterId]);

  const lastSignal = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (playAllSignal == null) return;
    if (lastSignal.current === playAllSignal) return;
    lastSignal.current = playAllSignal;
    void playAll();
  }, [playAllSignal]);

  const playUrl = async (url?: string) => {
    if (!url || !audioRef.current) return false;
    try {
      audioRef.current.pause();
      audioRef.current.src = url;
      await audioRef.current.load();
      await audioRef.current.play();
      setNeedsInteraction(false);
      return true;
    } catch (error) {
      console.warn('Audio playback failed:', error);
      setNeedsInteraction(true);
      
      // Store the interaction handler in ref for cleanup
      const playOnInteraction = async () => {
        if (audioRef.current && audioRef.current.src) {
          try {
            await audioRef.current.play();
            setNeedsInteraction(false);
            cleanupInteractionHandlers();
          } catch (e) {
            console.warn('Interaction playback failed:', e);
          }
        }
      };
      
      interactionHandlerRef.current = playOnInteraction;
      
      // Add interaction listeners
      document.addEventListener('click', playOnInteraction);
      document.addEventListener('keydown', playOnInteraction);
      
      return false;
    }
  };
  
  const cleanupInteractionHandlers = () => {
    if (interactionHandlerRef.current) {
      document.removeEventListener('click', interactionHandlerRef.current);
      document.removeEventListener('keydown', interactionHandlerRef.current);
      interactionHandlerRef.current = null;
    }
  };

  const playVerse = async (key: string, segmentIndex?: number) => {
    setLoading(true);
    try {
      console.log(`Playing verse ${key}, segment ${segmentIndex}, reciter ${reciterId}`);
      
      const u = new URL("/api/audio/verse", window.location.origin);
      u.searchParams.set("key", key);
      u.searchParams.set("reciter", String(reciterId));
      
      console.log(`Fetching verse audio from: ${u.toString()}`);
      const res = await fetch(u.toString(), { cache: "no-store" });
      console.log(`Verse audio API response status: ${res.status}`);
      
      if (!res.ok) {
        console.error(`Failed to fetch verse audio: ${res.status} ${res.statusText}`);
        return;
      }
      
      const json = (await res.json()) as { audioUrl?: string; proxyUrl?: string; segments?: Array<[number, number]> };
      console.log(`Verse audio API response:`, json);
      
      if (!audioRef.current) {
        console.error('Audio ref not available');
        return;
      }
      
      const el = audioRef.current;
      el.onended = null;
      el.ontimeupdate = null;
      setCurrentVerseKey(key);
      
      const src = json.proxyUrl || json.audioUrl;
      console.log(`Audio source selected: ${src} (proxy: ${json.proxyUrl}, original: ${json.audioUrl})`);
      
      if (!src) {
        console.error('No audio source available');
        return;
      }
      
      el.src = src;
      console.log(`Audio element src set to: ${src}`);
      
      // Add event listeners for debugging
      el.onloadedmetadata = () => {
        console.log(`Audio metadata loaded: duration=${el.duration}, readyState=${el.readyState}`);
      };
      
      el.onerror = (e) => {
        console.error(`Audio element error:`, {
          error: e,
          src: el.src,
          errorCode: el.error?.code,
          errorMessage: el.error?.message,
          networkState: el.networkState,
          readyState: el.readyState,
          currentSrc: el.currentSrc
        });
      };
      
      if (segmentIndex != null && Array.isArray(json.segments) && json.segments[segmentIndex]) {
        // Play specific word segment
        const [start, end] = json.segments[segmentIndex];
        console.log(`Playing segment ${segmentIndex}: start=${start}, end=${end}`);
        setCurrentSegmentIndex(segmentIndex);
        el.currentTime = Math.max(0, start);
        el.ontimeupdate = () => {
          if (el.currentTime >= end) {
            console.log(`Segment playback complete at ${el.currentTime}`);
            el.pause();
            el.ontimeupdate = null;
            setCurrentSegmentIndex(undefined);
          }
        };
      } else {
        // Play full verse
        console.log(`Playing full verse (no segment)`);
        setCurrentSegmentIndex(undefined);
      }
      
      try {
        console.log(`Attempting to play audio...`);
        await el.play();
        console.log(`Audio playback started successfully`);
      } catch (error) {
        console.error('Verse playback failed:', error);
        setNeedsInteraction(true);
        // Fallback: Play after user interaction
        const playVerseOnInteraction = async () => {
          if (el.src) {
            try {
              await el.play();
              document.removeEventListener('click', playVerseOnInteraction);
            } catch {}
          }
        };
        document.addEventListener('click', playVerseOnInteraction);
      }
    } finally {
      setLoading(false);
    }
  };

  const playAll = useCallback(async () => {
    console.log(`Starting playAll for chapter ${chapterId}, reciter ${reciterId}`);
    setLoading(true);
    try {
      const u = new URL("/api/audio/verses", window.location.origin);
      u.searchParams.set("surah", String(chapterId));
      u.searchParams.set("reciter", String(reciterId));
      
      console.log(`Fetching verse audios from: ${u.toString()}`);
      const res = await fetch(u.toString(), { cache: "no-store" });
      console.log(`Verse audios API response status: ${res.status}`);
      
      if (!res.ok) {
        console.error(`Failed to fetch verse audios: ${res.status} ${res.statusText}`);
        return;
      }
      
      const json = (await res.json()) as { items: { verseKey: string; url: string; proxyUrl?: string; segments?: Array<[number, number]> }[] };
      console.log(`Verse audios API response:`, json);
      
      const list = json.items || [];
      console.log(`Found ${list.length} verse audios`);
      
      let idx = 0;
      if (!audioRef.current || list.length === 0) {
        console.error('No audio ref or no items found');
        return;
      }
      
      const el = audioRef.current;
      setSequence(list);
      setSeqIndex(0);
      
      // Set up verse transition handler
      el.onended = async () => {
        console.log(`Verse ${idx} ended, moving to next`);
        idx += 1;
        if (idx < list.length) {
          const nextSrc = list[idx].proxyUrl || list[idx].url;
          console.log(`Next verse source: ${nextSrc}`);
          if (!nextSrc) {
            el.onended = null;
            return;
          }
          setSeqIndex(idx);
          setCurrentVerseKey(list[idx].verseKey);
          setCurrentSegmentIndex(undefined);
          el.src = nextSrc;
          try {
            console.log(`Playing next verse ${list[idx].verseKey}`);
            await el.play();
          } catch (error) {
            console.warn('Next verse playback failed:', error);
            // Fallback: Play after user interaction
            const playNextOnInteraction = async () => {
              if (el.src) {
                try {
                  await el.play();
                  document.removeEventListener('click', playNextOnInteraction);
                } catch {}
              }
            };
            document.addEventListener('click', playNextOnInteraction);
          }
        } else {
          el.onended = null;
        }
      };
      
      // Set up word-level highlighting during playback
      el.ontimeupdate = () => {
        const cur = list[idx];
        if (!cur) return;
        const segs = cur.segments;
        if (!Array.isArray(segs) || segs.length === 0) return;
        const t = el.currentTime;
        const found = segs.findIndex(([s, e]) => t >= s && t < e);
        if (found >= 0 && found !== currentSegmentIndex) {
          setCurrentVerseKey(cur.verseKey);
          setCurrentSegmentIndex(found);
        }
      };
      
      // Start playing the first verse
      const firstSrc = list[0].proxyUrl || list[0].url;
      console.log(`First verse source: ${firstSrc}`);
      if (!firstSrc) {
        console.error('No first verse source available');
        return;
      }
      setCurrentVerseKey(list[0].verseKey);
      setCurrentSegmentIndex(undefined);
      el.src = firstSrc;
      console.log(`Set audio src to: ${firstSrc}`);
      
      try {
        console.log(`Attempting to play first verse ${list[0].verseKey}`);
        await el.play();
        console.log('First verse playback started successfully');
      } catch (error) {
        console.warn('Initial playback failed:', error);
        setNeedsInteraction(true);
        // Fallback: Play after user interaction
        const playInitialOnInteraction = async () => {
          if (el.src) {
            try {
              await el.play();
              document.removeEventListener('click', playInitialOnInteraction);
            } catch {}
          }
        };
        document.addEventListener('click', playInitialOnInteraction);
      }
    } finally {
      setLoading(false);
    }
  }, [chapterId, reciterId, currentSegmentIndex]);

  // Expose playAll method via ref
  useImperativeHandle(ref, () => ({
    playAll: () => {
      void playAll();
    }
  }), [playAll]);

  useEffect(() => {
    if (!listRef.current) return;
    if (!currentVerseKey) return;
    const verseEl = listRef.current.querySelector<HTMLDivElement>(`[data-verse-key="${CSS.escape(currentVerseKey)}"]`);
    if (verseEl) {
      verseEl.scrollIntoView({ behavior: "smooth", block: "center" });
      if (currentSegmentIndex != null) {
        const wordEl = verseEl.querySelector<HTMLSpanElement>(`[data-word-index="${currentSegmentIndex}"]`);
        if (wordEl) {
          wordEl.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
        }
      }
    }
  }, [currentVerseKey, currentSegmentIndex]);

  // Cleanup interaction handlers on unmount
  useEffect(() => {
    return () => {
      cleanupInteractionHandlers();
    };
  }, []);

  return (
    <div className="space-y-3" ref={listRef}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={playAll}
            disabled={loading}
            className="rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
          >
            Play with Highlight (Ayah by Ayah)
          </button>
          <select
            className="rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-200"
            value={reciterId}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (controlled && onReciterChange) onReciterChange(val);
              else setReciterId(val);
            }}
          >
            {reciters.map((r) => (
              <option key={r.id} value={r.id}>
                {r.translatedName?.name || r.name || `Reciter ${r.id}`}
              </option>
            ))}
          </select>
        </div>
        <div className="text-sm text-zinc-400">{displayName}</div>
      </div>
      {needsInteraction && (
        <div 
          className="text-xs text-amber-400 bg-amber-900/20 border border-amber-800 rounded-md p-2 cursor-pointer hover:bg-amber-900/30"
          onClick={() => {
            // Try to resume playback when user clicks the warning
            if (audioRef.current && audioRef.current.src) {
              audioRef.current.play().catch(() => {});
            }
          }}
        >
          ⚠️ Click here or anywhere on the page to enable audio playback
        </div>
      )}
      <audio 
        ref={audioRef} 
        className="w-full h-8 rounded-md"
        controls
        onPlay={() => setNeedsInteraction(false)}
        onPause={() => setNeedsInteraction(false)}
      />
      {verses.map((v) => {
        const key = v.verseKey || `${v.chapterId}:${v.verseNumber}`;
        return (
          <div key={key} data-verse-key={key} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-zinc-400">{key}</div>
              <button
                onClick={() => key && playVerse(key)}
                disabled={loading}
                className="rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
              >
                Play Ayah
              </button>
            </div>
            <div className="mt-2 text-right text-xl font-medium leading-9">
              {Array.isArray(v.words) && v.words.length > 0 ? (
                <span dir="rtl" lang="ar" className="flex flex-wrap gap-x-1 justify-end">
                  {v.words.map((w, idx) => {
                    const isActive = currentVerseKey === key && currentSegmentIndex === idx;
                    const isDone = currentVerseKey === key && currentSegmentIndex != null && idx < currentSegmentIndex;
                    return (
                    <span
                      key={idx}
                      data-word-index={idx}
                      onClick={() => key && playVerse(key, idx)}
                      className={[
                        "cursor-pointer rounded px-0.5 hover:bg-zinc-800",
                        isActive ? "bg-emerald-600/30 text-emerald-200" : "",
                        !isActive && isDone ? "text-emerald-300/80" : ""
                      ].join(" ")}
                      title="Play word"
                    >
                      {w.textUthmani}
                    </span>
                  )})}
                </span>
              ) : (
                <span dir="rtl" lang="ar">{v.textUthmani || v.textUthmaniSimple || ""}</span>
              )}
            </div>
            {Array.isArray(v.translations) && v.translations.length > 0 ? (
              <div className="mt-2 text-zinc-300 text-base leading-7">
                <span dangerouslySetInnerHTML={{ __html: sanitizeTranslationHtml(v.translations[0]?.text) }} />
                <div className="mt-1 text-xs text-zinc-500">{v.translations[0]?.resourceName}</div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
});

VerseList.displayName = "VerseList";

export default VerseList;
