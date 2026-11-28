"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Maximize,
  Minimize,
  Play,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  VideoOff,
} from "lucide-react";
import type { VideoChapter, VideoProvider } from "@/types/database";
import ProtectedHlsPlayer, {
  DynamicStudentWatermark,
  type WatermarkData,
} from "./ProtectedHlsPlayer";

interface VideoPlayerProps {
  provider: VideoProvider;
  videoId: string | null;
  title: string;
  courseCode?: string;
  lessonNum?: string;
  chapters?: VideoChapter[];
  durationMinutes?: number | null;
  lessonId?: string;
  courseId?: string;
  isPaidCourse?: boolean;
  hasProtectedVideo?: boolean;
  watermarkFallback?: { label: string; sublabel?: string };
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

function extractYouTubeId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (YOUTUBE_ID_REGEX.test(trimmed)) return trimmed;

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(withProtocol);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const hostname = url.hostname.replace(/^www\./i, "").toLowerCase();

    if (hostname === "youtu.be") {
      const candidate = url.pathname.split("/").filter(Boolean)[0] ?? "";
      return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
    }

    if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      const vParam = url.searchParams.get("v");
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) return vParam;
      const segments = url.pathname.split("/").filter(Boolean);
      const prefix = segments[0];
      const candidate = segments[1] ?? "";
      if (
        (prefix === "embed" ||
          prefix === "shorts" ||
          prefix === "live" ||
          prefix === "v") &&
        YOUTUBE_ID_REGEX.test(candidate)
      ) {
        return candidate;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function parseTimestampToSeconds(raw: string): number {
  const parts = raw
    .trim()
    .split(":")
    .map((p) => Number.parseInt(p, 10))
    .filter((n) => !Number.isNaN(n) && n >= 0);

  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }
  return 0;
}

function buildBunnyEmbedUrl(raw: string, autoplay = false): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9-]+$/.test(trimmed)) {
    return `https://iframe.mediadelivery.net/embed/${trimmed}?autoplay=${autoplay ? "true" : "false"}&preload=true`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (autoplay) parsed.searchParams.set("autoplay", "true");
    return parsed.toString();
  } catch {
    return null;
  }
}

function ProtectedBunnyEmbed({
  embedUrl,
  title,
  watermark,
}: {
  embedUrl: string;
  title: string;
  watermark: WatermarkData;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const activeEl =
        document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      setIsFullscreen(activeEl === wrapperRef.current);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  const toggleWrapperFullscreen = useCallback(async () => {
    const el = wrapperRef.current as
      | (HTMLDivElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        })
      | null;
    if (!el) return;

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    try {
      const currentFs =
        document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      if (currentFs === el) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore rejected fullscreen request
    }
  }, []);

  return (
    <div
      ref={wrapperRef}
      onContextMenu={(e) => e.preventDefault()}
      className={`group relative w-full overflow-hidden bg-[#0b0d13] select-none ${
        isFullscreen
          ? "h-screen w-screen rounded-none border-0"
          : "aspect-video max-h-[58vh] rounded-[20px] border shadow-[0_18px_46px_rgba(0,0,0,0.42)]"
      }`}
      style={{
        borderColor: isFullscreen
          ? "transparent"
          : "var(--atelier-border-mid)",
      }}
    >
      <iframe
        key={embedUrl}
        src={embedUrl}
        title={title}
        className="absolute inset-0 h-full w-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
      />

      <DynamicStudentWatermark
        watermark={watermark}
        containerRef={wrapperRef}
        isActive
      />

      <div className="pointer-events-none absolute top-3 right-3 left-3 z-30 flex items-center justify-between gap-2 opacity-90 transition-opacity group-hover:opacity-100">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090b10]/80 px-2.5 py-0.5 text-[10.5px] font-bold text-[#e8c796] backdrop-blur-md">
          <ShieldCheck className="h-3.5 w-3.5 text-[#d8b07a]" />
          <span>بث محمي · HD</span>
        </span>

        <button
          type="button"
          onClick={() => void toggleWrapperFullscreen()}
          title={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة مع الحماية"}
          aria-label={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}
          className="pointer-events-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-[#090b10]/80 text-white backdrop-blur-md transition hover:border-[#d8b07a] hover:text-[#d8b07a]"
        >
          {isFullscreen ? (
            <Minimize className="h-4 w-4" />
          ) : (
            <Maximize className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}

export default function VideoPlayer({
  provider,
  videoId,
  title,
  courseCode,
  lessonNum,
  chapters = [],
  durationMinutes = null,
  lessonId,
  isPaidCourse = false,
  hasProtectedVideo = false,
  watermarkFallback,
}: VideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [startSeconds, setStartSeconds] = useState<number>(0);
  const [playNonce, setPlayNonce] = useState<number>(0);

  const ytId = useMemo(() => {
    if (!videoId || provider !== "youtube") return null;
    return extractYouTubeId(videoId);
  }, [videoId, provider]);

  const embedUrl = useMemo(() => {
    if (!videoId) return null;
    if (provider === "youtube" && ytId) {
      const params = new URLSearchParams({
        rel: "0",
        modestbranding: "1",
        playsinline: "1",
        autoplay: isPlaying ? "1" : "0",
      });
      if (startSeconds > 0) {
        params.set("start", String(startSeconds));
      }
      return `https://www.youtube-nocookie.com/embed/${ytId}?${params.toString()}`;
    }
    if (provider === "bunny") return buildBunnyEmbedUrl(videoId, isPlaying);
    return null;
  }, [provider, videoId, ytId, isPlaying, startSeconds]);

  const bunnyWatermark = useMemo<WatermarkData>(
    () => ({
      label: watermarkFallback?.label || "طالب بوابة حاسبات",
      sublabel: watermarkFallback?.sublabel || "CS Portal · Protected",
    }),
    [watermarkFallback]
  );

  const handleSelectChapter = useCallback(
    (idx: number, chapter: VideoChapter) => {
      const secs = parseTimestampToSeconds(chapter.time);
      setActiveChapterIdx(idx);
      setStartSeconds(secs);
      setIsPlaying(true);
      setPlayNonce((n) => n + 1);
    },
    []
  );

  const activeChapter = chapters[activeChapterIdx] ?? chapters[0] ?? null;
  const durationLabel =
    durationMinutes && durationMinutes > 0 ? `${durationMinutes} دقيقة` : null;

  const renderChaptersStrip = () => {
    if (!chapters || chapters.length === 0) return null;

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span
            className="text-[11.5px] font-extrabold"
            style={{ color: "var(--text-muted)" }}
          >
            فواصل الشرح الزمنية
          </span>
          {durationLabel ? (
            <span
              className="font-mono-code inline-flex items-center gap-1 text-[10.5px] font-bold"
              style={{ color: "var(--text-muted)" }}
            >
              <Clock className="h-3 w-3" />
              <span>{durationLabel}</span>
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {chapters.map((ch, idx) => {
            const isActive = idx === activeChapterIdx;
            return (
              <button
                key={`${ch.time}-${idx}`}
                type="button"
                onClick={() => handleSelectChapter(idx, ch)}
                className="group flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-right transition-all duration-200 hover:-translate-y-0.5"
                style={
                  isActive
                    ? {
                        background: "var(--accent-warm-soft)",
                        borderColor:
                          "color-mix(in srgb, var(--accent-warm) 42%, transparent)",
                      }
                    : {
                        background: "var(--bg-canvas)",
                        borderColor: "var(--border-soft)",
                      }
                }
              >
                <span
                  dir="ltr"
                  className="font-mono-code shrink-0 rounded-lg border px-2 py-0.5 text-[10.5px] font-extrabold"
                  style={
                    isActive
                      ? {
                          background: "var(--bg-surface)",
                          borderColor:
                            "color-mix(in srgb, var(--accent-warm) 36%, transparent)",
                          color: "var(--accent-warm-text)",
                        }
                      : {
                          background: "var(--bg-surface)",
                          borderColor: "var(--border-soft)",
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  {ch.time}
                </span>

                <span
                  className="min-w-0 flex-1 truncate text-[12px] font-bold transition-colors group-hover:text-[var(--text-primary)]"
                  style={{
                    color: isActive
                      ? "var(--accent-warm-text)"
                      : "var(--text-secondary)",
                  }}
                >
                  {ch.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // Route HLS or protected video streams to the token-signed ProtectedHlsPlayer
  if (provider === "hls" || hasProtectedVideo) {
    return (
      <div className="space-y-4">
        <div className="mx-auto w-full max-w-[960px]">
          <ProtectedHlsPlayer
            lessonId={lessonId}
            title={title}
            watermarkFallback={watermarkFallback}
          />
        </div>
        {renderChaptersStrip()}
      </div>
    );
  }

  if (!embedUrl) {
    return (
      <div className="space-y-4">
        <div
          className="flex aspect-video max-h-[54vh] w-full flex-col items-center justify-center gap-3 rounded-[20px] border p-6 text-center"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl border"
            style={{
              background: videoId
                ? "var(--accent-warm-soft)"
                : "var(--bg-subtle)",
              borderColor: "var(--border-soft)",
              color: videoId ? "var(--accent-warm-text)" : "var(--text-muted)",
            }}
          >
            {videoId ? (
              <VideoOff className="h-6 w-6" />
            ) : (
              <PlayCircle className="h-6 w-6" />
            )}
          </div>
          <h2
            className="text-[15px] font-extrabold"
            style={{ color: "var(--text-primary)" }}
          >
            {videoId
              ? "تعذّر تحميل رابط الفيديو لهذا الفصل"
              : "لا يوجد فيديو مرفق لهذا الفصل حالياً"}
          </h2>
          <p
            className="max-w-sm text-[12.5px] leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            يمكنك دراسة الفصل بالكامل من تبويب «اقرأ الفصل» والملخص السريع
            والكويزات.
          </p>
        </div>
        {renderChaptersStrip()}
      </div>
    );
  }

  // Paid Bunny iframe embeds get the dynamic moving anti-leak student watermark
  if (provider === "bunny" && isPaidCourse) {
    return (
      <div className="space-y-4">
        <div className="mx-auto w-full max-w-[960px]">
          <ProtectedBunnyEmbed
            embedUrl={embedUrl}
            title={title}
            watermark={bunnyWatermark}
          />
        </div>
        {renderChaptersStrip()}
      </div>
    );
  }

  // Obsidian & Champagne Atelier Theater Stage (Click-to-Play Poster -> Crisp Viewport-Fitted Player)
  return (
    <div className="space-y-4">
      <div className="mx-auto w-full max-w-[960px]">
        <div
          className="relative aspect-video max-h-[56vh] w-full overflow-hidden rounded-[20px] border bg-[#0b0d13] shadow-[0_18px_46px_rgba(0,0,0,0.42)]"
          style={{
            borderColor: "var(--atelier-border-mid)",
          }}
        >
          {isPlaying ? (
            <iframe
              key={`${embedUrl}-${playNonce}`}
              src={embedUrl}
              title={title}
              className="absolute inset-0 h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsPlaying(true)}
              aria-label={`تشغيل فيديو ${title}`}
              className="group relative flex h-full w-full cursor-pointer flex-col justify-between p-4 text-right transition-colors sm:p-6"
              style={{
                background:
                  "radial-gradient(circle at 50% 42%, rgba(216, 176, 122, 0.16) 0%, transparent 56%), linear-gradient(155deg, #161b26 0%, #0b0d13 58%, #12151f 100%)",
              }}
            >
              {/* Subtle Architectural Rings Watermark */}
              <svg
                aria-hidden="true"
                viewBox="0 0 260 260"
                fill="none"
                className="pointer-events-none absolute top-1/2 left-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 opacity-20 transition-transform duration-500 group-hover:scale-105 sm:h-[280px] sm:w-[280px]"
              >
                <circle
                  cx="130"
                  cy="130"
                  r="114"
                  stroke="#d8b07a"
                  strokeWidth="1"
                  strokeDasharray="4 7"
                />
                <circle
                  cx="130"
                  cy="130"
                  r="82"
                  stroke="#6ec4a3"
                  strokeWidth="1"
                  opacity="0.7"
                />
              </svg>

              {/* Top Theater Bar */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="font-mono-code inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/45 px-3 py-1 text-[10.5px] font-bold text-[#e8c796] backdrop-blur-md">
                  <Sparkles className="h-3 w-3 text-[#d8b07a]" />
                  <span>HD 1080p · بدون إعلانات</span>
                </span>

                <span
                  dir="ltr"
                  className="font-mono-code text-[10.5px] font-bold tracking-wider text-white/45"
                >
                  {[courseCode, lessonNum ? `CH${lessonNum}` : null]
                    .filter(Boolean)
                    .join(" · ") || "VIDEO"}
                </span>
              </div>

              {/* Center Golden Play Orb */}
              <div className="relative z-10 flex flex-col items-center justify-center gap-3 self-center text-center">
                <span
                  className="flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] transition-all duration-300 group-hover:scale-108 sm:h-[74px] sm:w-[74px]"
                  style={{
                    background: "rgba(216, 176, 122, 0.16)",
                    borderColor: "#d8b07a",
                    color: "#f2d6a7",
                    boxShadow: "0 0 44px rgba(216, 176, 122, 0.28)",
                  }}
                >
                  <Play className="mr-[-3px] h-7 w-7 fill-current sm:h-8 sm:w-8" />
                </span>

                <div className="space-y-1 px-2">
                  <div className="text-[13.5px] font-extrabold text-[#f5f2eb] sm:text-[15.5px]">
                    {title}
                  </div>
                  {activeChapter ? (
                    <div className="text-[11.5px] font-semibold text-[#a8a49c] sm:text-[12.5px]">
                      {activeChapter.name} —{" "}
                      <span dir="ltr" className="font-mono-code text-[#e8c796]">
                        {activeChapter.time}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Bottom Theater Scrubber Bar */}
              <div className="relative z-10 space-y-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: "26%",
                      background: "linear-gradient(90deg, #6ec4a3, #d8b07a)",
                    }}
                  />
                </div>
                <div
                  dir="ltr"
                  className="font-mono-code flex items-center justify-between text-[10.5px] font-semibold text-white/60"
                >
                  <span>
                    {activeChapter?.time || "00:00"}
                    {durationLabel ? ` / ${durationMinutes}:00` : ""}
                  </span>
                  <span>اضغط للتشغيل · 1.25x · HD</span>
                </div>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Video Chapters Strip */}
      {renderChaptersStrip()}
    </div>
  );
}
