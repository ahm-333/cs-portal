"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  BookOpen,
  BookOpenText,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  CircuitBoard,
  Clock,
  Cpu,
  Database,
  FileText,
  GitFork,
  HelpCircle,
  Lock,
  LogIn,
  LogOut,
  MessageSquarePlus,
  Moon,
  PlayCircle,
  Search,
  Shield,
  Sparkles,
  Star,
  Sun,
  User,
  Workflow,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { FounderSignature } from "@/components/layout/BrandName";
import { BroadcastBanner } from "@/components/layout/BroadcastBanner";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomDock } from "@/components/layout/MobileBottomDock";
import { toggleTheme, useTheme } from "@/components/layout/themeStore";
import { logoutCloudAccount, useAuthState } from "@/lib/stores/authStore";
import {
  emitToast,
  openCommandPalette,
  openFeedbackModal,
  openUnlockModal,
} from "@/lib/stores/events";
import { usePortalState } from "@/lib/stores/portalStore";
import type { CourseWithStats } from "@/types/database";

export interface CourseLessonPreview {
  id: string;
  title: string;
  title_en?: string;
  duration_minutes: number | null;
  is_free_preview: boolean;
  order_index: number;
  questionsCount: number;
}

export interface CoursesHubClientProps {
  courses: CourseWithStats[];
  courseLessonIdsMap: Record<string, string[]>;
  courseLessonsMap?: Record<string, CourseLessonPreview[]>;
  totalLessons: number;
}

type FilterMode =
  | "all"
  | "my-year"
  | "in-progress"
  | "free"
  | "paid"
  | `year-${number}`;

function CourseIcon({
  icon,
  className = "w-[18px] h-[18px]",
}: {
  icon: string;
  className?: string;
}) {
  switch (icon) {
    case "git-fork":
      return <GitFork className={className} />;
    case "workflow":
      return <Workflow className={className} />;
    case "cpu":
      return <Cpu className={className} />;
    case "circuit-board":
      return <CircuitBoard className={className} />;
    case "database":
      return <Database className={className} />;
    case "box":
      return <Box className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}

function getChaptersUnit(total: number): string {
  if (total === 1) return "فصل";
  if (total === 2) return "فصلان";
  if (total >= 3 && total <= 10) return "فصول";
  return "فصل";
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ط";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

function truncateChapterTitle(title: string, maxLen = 22): string {
  const trimmed = title.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen).trim()}…`;
}

interface ProgressRingProps {
  pct: number;
  isSoon: boolean;
  isSelected: boolean;
  isDark: boolean;
}

function MiniSwissProgressRing({
  pct,
  isSoon,
  isSelected,
  isDark,
}: ProgressRingProps) {
  const size = 40;
  const strokeWidth = 2.6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = isSoon ? 0 : Math.min(100, Math.max(0, pct));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const isComplete = !isSoon && clampedPct === 100;

  const trackColor = isDark
    ? "rgba(255, 245, 230, 0.09)"
    : "rgba(22, 40, 71, 0.1)";

  const arcColor = isComplete
    ? isDark
      ? "#6ec4a3"
      : "#15664b"
    : isDark
      ? "#d8b07a"
      : isSelected
        ? "#162847"
        : "#c25e33";

  const labelColor = isSoon
    ? isDark
      ? "#d8b07a"
      : "#c25e33"
    : isComplete
      ? isDark
        ? "#6ec4a3"
        : "#15664b"
      : isSelected
        ? isDark
          ? "#f6f4ef"
          : "#162847"
        : "var(--text-muted)";

  return (
    <div
      className="relative w-10 h-10 shrink-0 flex items-center justify-center"
      aria-label={isSoon ? "قريباً" : `نسبة الإنجاز ${clampedPct}%`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        {clampedPct > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={arcColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        )}
      </svg>
      <span
        dir="ltr"
        className="absolute inset-0 flex items-center justify-center font-mono-code font-extrabold select-none"
        style={{
          color: labelColor,
          fontSize: isSoon ? "8px" : isComplete ? "13px" : "9.5px",
          letterSpacing: isSoon ? "0.04em" : undefined,
        }}
      >
        {isSoon ? "SOON" : isComplete ? "✓" : `${clampedPct}%`}
      </span>
    </div>
  );
}

interface CourseInspectorContentProps {
  course: CourseWithStats;
  lessons: CourseLessonPreview[];
  completedLessons: string[];
  isUnlocked: boolean;
  lastVisitedLessonId: string | null;
  isDark: boolean;
  onNavigate?: () => void;
}

function CourseInspectorContent({
  course,
  lessons,
  completedLessons,
  isUnlocked,
  lastVisitedLessonId,
  isDark,
  onNavigate,
}: CourseInspectorContentProps) {
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const totalLessons = lessons.length > 0 ? lessons.length : course.lesson_count;
  const isPreparedShell = totalLessons === 0;

  const completedCount =
    lessons.length > 0
      ? lessons.filter((l) => completedLessons.includes(l.id)).length
      : (course.completed_count ?? 0);

  const pct =
    totalLessons > 0
      ? Math.min(100, Math.round((completedCount / totalLessons) * 100))
      : 0;

  const totalQuestions = lessons.reduce((sum, l) => sum + l.questionsCount, 0);

  const isLessonAccessible = (lesson: CourseLessonPreview) =>
    !course.is_paid || isUnlocked || lesson.is_free_preview;

  // Pick smart primary target chapter: lastVisited in this course -> first uncompleted accessible -> first accessible
  const lastVisitedInCourse = lastVisitedLessonId
    ? lessons.find((l) => l.id === lastVisitedLessonId && isLessonAccessible(l))
    : undefined;

  const firstUncompletedAccessible = lessons.find(
    (l) => !completedLessons.includes(l.id) && isLessonAccessible(l)
  );

  const firstAccessible = lessons.find((l) => isLessonAccessible(l));

  const targetLesson =
    lastVisitedInCourse ?? firstUncompletedAccessible ?? firstAccessible ?? null;

  const primaryHref = targetLesson
    ? `/courses/${course.slug}/${targetLesson.id}`
    : `/courses/${course.slug}`;

  const summaryHref = targetLesson
    ? `/courses/${course.slug}/${targetLesson.id}?tab=summary`
    : `/courses/${course.slug}`;

  const primaryCtaLabel = (() => {
    if (isPreparedShell) return "استعراض صفحة المادة";
    if (lastVisitedInCourse) {
      return `استكمال: ${truncateChapterTitle(lastVisitedInCourse.title, 20)}`;
    }
    if (completedCount > 0 && targetLesson) {
      const idx = lessons.findIndex((l) => l.id === targetLesson.id) + 1;
      return `استكمال الفصل ${String(idx).padStart(2, "0")}`;
    }
    if (course.is_paid && !isUnlocked && firstAccessible) {
      return "ابدأ الفصل المجاني";
    }
    return "ابدأ المادة";
  })();

  const handleOpenSubscribe = () => {
    onNavigate?.();
    openUnlockModal({
      courseId: course.id,
      courseTitle: course.title,
      courseCode: course.code,
      unlockCode: course.unlock_code ?? "",
    });
  };

  // Both Dark (Brushed Obsidian) and Light (Deep Architectural Navy Focal Jewel)
  // render crisp luminous ink over a rich architectural dark surface.
  const accentGold = isDark ? "#d8b07a" : "#ebd0a2";
  const accentMint = isDark ? "#6ec4a3" : "#80dec0";
  const subtleSurface = isDark
    ? "rgba(255, 245, 230, 0.04)"
    : "rgba(255, 255, 255, 0.065)";
  const subtleBorder = isDark
    ? "rgba(255, 245, 230, 0.09)"
    : "rgba(255, 255, 255, 0.12)";
  const chapterHoverBg = isDark
    ? "hover:bg-white/[0.06] hover:border-[#d8b07a]/35"
    : "hover:bg-white/[0.11] hover:border-[#ebd0a2]/45";

  const pillars = [
    {
      icon: PlayCircle,
      label: "فيديو",
      value: isPreparedShell ? "قريباً" : `${lessons.length}`,
    },
    {
      icon: BookOpenText,
      label: "مقروء",
      value: isPreparedShell ? "قريباً" : `${lessons.length}`,
    },
    {
      icon: FileText,
      label: "ملخص",
      value: isPreparedShell ? "قريباً" : `${lessons.length}`,
    },
    {
      icon: HelpCircle,
      label: "أسئلة",
      value:
        totalQuestions > 0
          ? `${totalQuestions}`
          : isPreparedShell
            ? "قريباً"
            : "✓",
    },
  ] as const;

  return (
    <div className="space-y-3.5">
      {/* Header Row: Code + Year + Completion Badge */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            dir="ltr"
            className="font-mono-code text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg border"
            style={{
              background: isDark
                ? "rgba(216, 176, 122, 0.13)"
                : "rgba(235, 208, 162, 0.16)",
              borderColor: isDark
                ? "rgba(216, 176, 122, 0.32)"
                : "rgba(235, 208, 162, 0.32)",
              color: accentGold,
            }}
          >
            {course.code}
          </span>
          <span className="text-[11.5px] font-bold text-white/70">
            الفرقة <span className="font-en">{course.year_level}</span> · الترم{" "}
            <span className="font-en">{course.term}</span>
          </span>
        </div>

        <span
          dir="ltr"
          className="font-mono-code text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full"
          style={{
            background: isPreparedShell
              ? "rgba(216, 176, 122, 0.14)"
              : pct === 100
                ? "rgba(110, 196, 163, 0.18)"
                : "rgba(255, 255, 255, 0.08)",
            color: isPreparedShell
              ? accentGold
              : pct > 0
                ? accentMint
                : "rgba(255, 255, 255, 0.78)",
          }}
        >
          {isPreparedShell ? "SOON" : `${pct}% DONE`}
        </span>
      </div>

      {/* Course Title & Compact 2-Line Description */}
      <div className="space-y-1">
        <h2 className="font-en text-right text-[19px] sm:text-[21px] font-black tracking-tight text-white leading-snug">
          {course.title_en}
        </h2>
        <div
          className="flex items-center gap-2 text-[12.5px] font-extrabold"
          style={{ color: accentGold }}
        >
          <span>{course.title}</span>
          {!isPreparedShell && (
            <>
              <span className="opacity-40">·</span>
              <span className="text-[11.5px] font-semibold text-white/70 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {course.duration_minutes} دقيقة
              </span>
            </>
          )}
        </div>
        {course.description && (
          <p className="text-[12px] leading-relaxed text-white/72 line-clamp-2 pt-0.5">
            {course.description}
          </p>
        )}
      </div>

      {/* Ultra-Compact Single-Row 4-Pillar Strip */}
      <div className="grid grid-cols-4 gap-1.5">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.label}
              className="rounded-xl px-2 py-2 border flex flex-col items-center justify-center text-center gap-1"
              style={{
                background: subtleSurface,
                borderColor: subtleBorder,
              }}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: accentGold }} />
              <div className="font-mono-code text-[12px] font-black text-white leading-none">
                {pillar.value}
              </div>
              <div className="text-[10px] font-bold text-white/60 leading-none">
                {pillar.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Immediate Above-the-Fold Primary CTAs (Zero Scrolling Required!) */}
      <div className="space-y-2 pt-0.5">
        <div className="flex items-center gap-2">
          <Link
            href={primaryHref}
            onClick={onNavigate}
            className="group/cta flex-1 min-h-[42px] px-4 py-2 rounded-xl text-[13px] font-extrabold inline-flex items-center justify-center gap-2 transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98]"
            style={{
              background: "linear-gradient(135deg, #d8b07a 0%, #b9894b 100%)",
              color: "#101115",
              boxShadow:
                "0 10px 24px rgba(216, 176, 122, 0.25), inset 0 1px 0 rgba(255, 250, 240, 0.35)",
            }}
          >
            <span className="truncate">{primaryCtaLabel}</span>
            <ArrowLeft className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover/cta:-translate-x-0.5" />
          </Link>

          {!isPreparedShell && (
            <Link
              href={summaryHref}
              onClick={onNavigate}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border text-[12px] font-extrabold text-white/90 inline-flex items-center justify-center gap-1.5 transition-colors duration-200 hover:bg-white/[0.1] active:scale-[0.98] shrink-0"
              style={{
                background: subtleSurface,
                borderColor: subtleBorder,
              }}
            >
              <FileText
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: accentGold }}
              />
              <span>الملخص السريع</span>
            </Link>
          )}
        </div>

        {course.is_paid && !isUnlocked && !isPreparedShell && (
          <button
            type="button"
            onClick={handleOpenSubscribe}
            className="w-full min-h-[36px] px-3.5 py-1.5 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-2 transition-colors hover:bg-white/[0.08] cursor-pointer"
            style={{
              background: "rgba(216, 176, 122, 0.08)",
              borderColor: "rgba(216, 176, 122, 0.26)",
              color: accentGold,
            }}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              اشترك لفتح كل الفصول ({course.price} ج.م · فودافون كاش / InstaPay)
            </span>
          </button>
        )}
      </div>

      {/* Collapsible On-Demand Chapter List (Tucked Away by Default so Card Fits Above the Fold) */}
      <div
        className="pt-2.5 border-t"
        style={{ borderColor: subtleBorder }}
      >
        {lessons.length === 0 ? (
          <div
            className="rounded-xl border border-dashed px-3.5 py-3 text-center space-y-1"
            style={{
              background: subtleSurface,
              borderColor: subtleBorder,
            }}
          >
            <div className="text-[12px] font-extrabold text-white">
              جاري تجهيز فصول هذه المادة قريباً
            </div>
            <p className="text-[11px] text-white/60 leading-relaxed">
              تقدر تقترح أولوية رفعها عشان نبدأ بيها في الدفعة الجاية.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setChaptersOpen((prev) => !prev)}
              aria-expanded={chaptersOpen}
              className="w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors hover:bg-white/[0.08] cursor-pointer"
              style={{
                background: subtleSurface,
                borderColor: chaptersOpen
                  ? "rgba(216, 176, 122, 0.34)"
                  : subtleBorder,
              }}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <BookOpen className="w-3.5 h-3.5 shrink-0" style={{ color: accentGold }} />
                <span className="text-[12px] font-extrabold text-white/90 truncate">
                  {chaptersOpen
                    ? "إخفاء فصول المادة"
                    : `استعراض فصول المادة (${totalLessons} ${getChaptersUnit(totalLessons)})`}
                </span>
              </span>
              <span className="inline-flex items-center gap-2 shrink-0">
                <span className="font-mono-code text-[10.5px] font-bold text-white/55">
                  {completedCount}/{totalLessons}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-white/70 transition-transform duration-200 ${
                    chaptersOpen ? "rotate-180" : ""
                  }`}
                />
              </span>
            </button>

            <AnimatePresence initial={false}>
              {chaptersOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <div
                    data-lenis-prevent
                    className="space-y-1.5 max-h-[210px] overflow-y-auto pl-0.5 pt-1"
                  >
                    {lessons.map((lesson, idx) => {
                      const num = String(idx + 1).padStart(2, "0");
                      const isCompleted = completedLessons.includes(lesson.id);
                      const isLastVisited = lastVisitedLessonId === lesson.id;
                      const isLocked =
                        course.is_paid && !isUnlocked && !lesson.is_free_preview;
                      const showFreeTag =
                        course.is_paid && !isUnlocked && lesson.is_free_preview;

                      const rowInner = (
                        <>
                          <span
                            className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 font-mono-code text-[10.5px] font-extrabold transition-colors"
                            style={
                              isCompleted
                                ? {
                                    background: "rgba(110, 196, 163, 0.2)",
                                    color: accentMint,
                                    border: "1px solid rgba(110, 196, 163, 0.35)",
                                  }
                                : isLocked
                                  ? {
                                      background: "rgba(255, 255, 255, 0.05)",
                                      color: "rgba(255, 255, 255, 0.42)",
                                      border: "1px solid rgba(255, 255, 255, 0.08)",
                                    }
                                  : isLastVisited
                                    ? {
                                        background: "rgba(216, 176, 122, 0.22)",
                                        color: accentGold,
                                        border: "1px solid rgba(216, 176, 122, 0.55)",
                                      }
                                    : {
                                        background: "rgba(255, 255, 255, 0.07)",
                                        color: "rgba(255, 255, 255, 0.8)",
                                        border: "1px solid rgba(255, 255, 255, 0.1)",
                                      }
                            }
                          >
                            {isCompleted ? (
                              <Check className="w-3 h-3 stroke-[2.6]" />
                            ) : isLocked ? (
                              <Lock className="w-2.5 h-2.5" />
                            ) : (
                              num
                            )}
                          </span>

                          <div className="min-w-0 flex-1 text-right">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`text-[12px] font-bold truncate ${
                                  isLocked ? "text-white/55" : "text-white/95"
                                }`}
                              >
                                {lesson.title}
                              </span>
                              {showFreeTag && (
                                <span
                                  className="shrink-0 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md"
                                  style={{
                                    background: "rgba(110, 196, 163, 0.18)",
                                    color: accentMint,
                                  }}
                                >
                                  مجاني
                                </span>
                              )}
                              {isLastVisited && !isCompleted && (
                                <span
                                  className="shrink-0 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md"
                                  style={{
                                    background: "rgba(216, 176, 122, 0.2)",
                                    color: accentGold,
                                  }}
                                >
                                  آخر فصل
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="shrink-0 text-white/45 group-hover/ch:text-white transition-transform duration-200 group-hover/ch:-translate-x-0.5">
                            {isLocked ? (
                              <span
                                className="text-[10px] font-extrabold px-2 py-0.5 rounded-md"
                                style={{
                                  background: "rgba(216, 176, 122, 0.14)",
                                  color: accentGold,
                                }}
                              >
                                اشتراك
                              </span>
                            ) : (
                              <ChevronLeft className="w-3.5 h-3.5" />
                            )}
                          </span>
                        </>
                      );

                      const sharedClass = `group/ch w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors duration-150 ${chapterHoverBg}`;

                      if (isLocked) {
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={handleOpenSubscribe}
                            className={`${sharedClass} cursor-pointer`}
                            style={{
                              background: "rgba(255, 255, 255, 0.025)",
                              borderColor: "rgba(255, 255, 255, 0.065)",
                            }}
                          >
                            {rowInner}
                          </button>
                        );
                      }

                      return (
                        <Link
                          key={lesson.id}
                          href={`/courses/${course.slug}/${lesson.id}`}
                          onClick={onNavigate}
                          className={sharedClass}
                          style={{
                            background: isLastVisited
                              ? "rgba(216, 176, 122, 0.1)"
                              : subtleSurface,
                            borderColor: isLastVisited
                              ? "rgba(216, 176, 122, 0.34)"
                              : subtleBorder,
                          }}
                        >
                          {rowInner}
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

export function CoursesHubClient({
  courses,
  courseLessonIdsMap,
  courseLessonsMap = {},
}: CoursesHubClientProps) {
  const router = useRouter();
  const portal = usePortalState();
  const auth = useAuthState();
  const theme = useTheme();
  const isDark = theme === "dark";
  const prefersReducedMotion = useReducedMotion();

  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [mobileSearch, setMobileSearch] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(null);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const avatarMenuRef = useRef<HTMLDivElement | null>(null);

  const displayName =
    auth.status === "authenticated" && auth.user?.fullName
      ? auth.user.fullName
      : portal.profile.saved && portal.profile.name
        ? portal.profile.name
        : "";

  const displayYear =
    auth.status === "authenticated" && auth.user?.yearLevel
      ? auth.user.yearLevel
      : portal.profile.saved
        ? portal.profile.year
        : null;

  const displayDept =
    auth.status === "authenticated" && auth.user?.department
      ? auth.user.department
      : portal.profile.saved
        ? portal.profile.dept
        : null;

  const hasProfileYear = typeof displayYear === "number" && displayYear >= 1 && displayYear <= 4;

  // Close avatar popover on outside click or Escape
  useEffect(() => {
    if (!avatarMenuOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (
        avatarMenuRef.current &&
        !avatarMenuRef.current.contains(event.target as Node)
      ) {
        setAvatarMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAvatarMenuOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [avatarMenuOpen]);

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(courses.map((c) => c.year_level))).sort(
      (a, b) => a - b
    );
    return years.length > 0 ? years : [2, 3];
  }, [courses]);

  const getCourseProgress = (course: CourseWithStats) => {
    const lessons = courseLessonsMap[course.id] ?? [];
    const lessonIds =
      lessons.length > 0
        ? lessons.map((l) => l.id)
        : (courseLessonIdsMap[course.id] ?? []);
    const total = lessonIds.length > 0 ? lessonIds.length : course.lesson_count;
    const completed =
      lessonIds.length > 0
        ? lessonIds.filter((id) => portal.completedLessons.includes(id)).length
        : (course.completed_count ?? 0);
    const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
    const isUnlocked =
      !course.is_paid ||
      Boolean(course.is_enrolled) ||
      portal.unlockedCourses.includes(course.id);
    return { lessons, total, completed, pct, isUnlocked };
  };

  const filteredCourses = useMemo(() => {
    const q = mobileSearch.trim().toLowerCase();
    return courses.filter((course) => {
      if (filterMode === "my-year" && hasProfileYear) {
        if (course.year_level !== displayYear) return false;
      } else if (filterMode === "in-progress") {
        const ids = courseLessonIdsMap[course.id] ?? [];
        const done = ids.filter((id) =>
          portal.completedLessons.includes(id)
        ).length;
        const isLastVisitedCourse = portal.lastVisited?.courseSlug === course.slug;
        const isInProgress =
          (done > 0 && done < ids.length) || isLastVisitedCourse;
        if (!isInProgress) return false;
      } else if (filterMode === "free") {
        if (course.is_paid) return false;
      } else if (filterMode === "paid") {
        if (!course.is_paid) return false;
      } else if (filterMode.startsWith("year-")) {
        const targetYear = Number(filterMode.replace("year-", ""));
        if (course.year_level !== targetYear) return false;
      }

      if (q) {
        const haystack =
          `${course.title} ${course.title_en} ${course.code} ${course.description ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    courses,
    filterMode,
    hasProfileYear,
    displayYear,
    mobileSearch,
    courseLessonIdsMap,
    portal.completedLessons,
    portal.lastVisited?.courseSlug,
  ]);

  // Smart default selection: explicit selection if still visible -> lastVisited course -> first filtered course
  const activeCourse = useMemo(() => {
    if (filteredCourses.length === 0) return null;
    if (selectedCourseId) {
      const found = filteredCourses.find((c) => c.id === selectedCourseId);
      if (found) return found;
    }
    if (portal.lastVisited?.courseSlug) {
      const visited = filteredCourses.find(
        (c) => c.slug === portal.lastVisited?.courseSlug
      );
      if (visited) return visited;
    }
    return filteredCourses[0];
  }, [filteredCourses, selectedCourseId, portal.lastVisited?.courseSlug]);

  const effectiveMobileExpandedId = useMemo(() => {
    if (mobileExpandedId === "__none__") return null;
    if (
      mobileExpandedId &&
      filteredCourses.some((c) => c.id === mobileExpandedId)
    ) {
      return mobileExpandedId;
    }
    return activeCourse?.id ?? null;
  }, [mobileExpandedId, filteredCourses, activeCourse]);

  const handleToggleMobileCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setMobileExpandedId((prev) => {
      const current = prev === null ? (activeCourse?.id ?? null) : prev;
      return current === courseId ? "__none__" : courseId;
    });
  };

  const handleLogout = async () => {
    setSigningOut(true);
    setAvatarMenuOpen(false);
    await logoutCloudAccount();
    setSigningOut(false);
    emitToast("تم تسجيل الخروج بنجاح");
    router.refresh();
  };

  // Dual Atelier Topbar Tokens
  const topbarBg = isDark
    ? "rgba(9, 10, 13, 0.86)"
    : "rgba(255, 253, 249, 0.88)";
  const topbarBorder = isDark
    ? "rgba(255, 244, 226, 0.085)"
    : "rgba(20, 39, 74, 0.12)";
  const utilBg = isDark
    ? "rgba(255, 245, 230, 0.055)"
    : "rgba(255, 255, 255, 0.86)";
  const utilBorder = isDark
    ? "rgba(255, 245, 230, 0.1)"
    : "rgba(20, 39, 74, 0.14)";

  const filterPillStyle = (isActive: boolean, warm = false) => {
    if (isActive) {
      if (warm) {
        return {
          background: isDark
            ? "rgba(216, 176, 122, 0.18)"
            : "linear-gradient(135deg, #fdece3 0%, #f9dfd1 100%)",
          borderColor: isDark
            ? "rgba(216, 176, 122, 0.45)"
            : "rgba(200, 92, 45, 0.44)",
          color: isDark ? "#eed2a4" : "#943a15",
          boxShadow: isDark
            ? "none"
            : "0 6px 16px -4px rgba(200, 92, 45, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.85)",
        };
      }
      return {
        background: isDark
          ? "#d8b07a"
          : "linear-gradient(135deg, #1d3c70 0%, #102344 100%)",
        borderColor: isDark ? "#d8b07a" : "rgba(238, 206, 155, 0.42)",
        color: isDark ? "#101115" : "#ffffff",
        boxShadow: isDark
          ? "0 6px 18px rgba(216, 176, 122, 0.22)"
          : "0 10px 22px -6px rgba(16, 35, 68, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.22)",
      };
    }
    return {
      background: isDark
        ? "rgba(18, 20, 27, 0.85)"
        : "linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(250, 246, 238, 0.92) 100%)",
      borderColor: "var(--border-soft)",
      color: "var(--text-secondary)",
      boxShadow: isDark ? "none" : "var(--shadow-pill)",
    };
  };

  return (
    <div
      className="relative flex-1 flex flex-col w-full min-h-screen"
      style={{ background: "var(--atelier-bg)" }}
    >
      {/* Pure GPU Sunlit Atmospheric Canvas + Crisp Dot Matrix (Zero Blur Repaint Cost) */}
      <div aria-hidden="true" className="atelier-page-backdrop" />
      <div
        aria-hidden="true"
        className="atelier-blueprint-grid pointer-events-none fixed inset-0 z-0 opacity-90"
      />

      {/* Global Broadcast Announcement Strip */}
      <div className="relative z-30">
        <BroadcastBanner />
      </div>

      {/* ULTRA-CLEAN TOPBAR: Sticky on Desktop (>= md), Non-Sticky on Mobile (< md) */}
      <header
        className="relative md:sticky md:top-0 z-40 w-full border-b md:backdrop-blur-xl transition-colors duration-200"
        style={{
          background: topbarBg,
          borderColor: topbarBorder,
          boxShadow: "var(--atelier-topbar-shadow)",
        }}
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3">
          {/* Right (RTL Start): A² Crest | Eng. Ahmed Amir signature */}
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 group"
            title="العودة للرئيسية"
            aria-label="منصة A² — العودة للرئيسية"
          >
            <BrandLogo size="sm" />

            <span
              className="hidden lg:inline-block w-px h-4 shrink-0"
              style={{ background: "var(--atelier-border-mid)" }}
              aria-hidden="true"
            />
            <FounderSignature size="sm" className="hidden lg:inline-flex" />
          </Link>

          {/* Center (Desktop >= md): Clean Segmented Tabs ('الرئيسية' | 'المواد') */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-1 p-1 rounded-full border"
            style={{
              background: utilBg,
              borderColor: utilBorder,
            }}
          >
            <Link
              href="/"
              className="px-4 py-1.5 rounded-full text-[12.5px] font-bold transition-colors hover:text-[var(--text-primary)]"
              style={{ color: "var(--text-secondary)" }}
            >
              الرئيسية
            </Link>
            <span
              aria-current="page"
              className="px-4 py-1.5 rounded-full text-[12.5px] font-extrabold shadow-xs"
              style={{
                background: isDark
                  ? "rgba(216, 176, 122, 0.16)"
                  : "#162847",
                color: isDark ? "#f6f4ef" : "#ffffff",
                border: isDark
                  ? "1px solid rgba(216, 176, 122, 0.3)"
                  : "1px solid #162847",
              }}
            >
              المواد
            </span>
          </nav>

          {/* Left (RTL End): Clean Utility Cluster ONLY (Search + Theme + Icon-Only User Avatar Popover on Desktop) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Desktop Quick Search Pill ('بحث سريع ⌘K') */}
            <button
              type="button"
              onClick={openCommandPalette}
              className="hidden md:inline-flex h-9 px-3.5 rounded-full border items-center gap-2.5 text-[12px] font-bold transition-all duration-200 hover:border-[var(--border-strong)] cursor-pointer"
              style={{
                background: utilBg,
                borderColor: utilBorder,
                color: "var(--text-secondary)",
              }}
              title="بحث سريع في المواد والفصول (⌘K)"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span>بحث سريع</span>
              <kbd
                dir="ltr"
                className="font-mono-code text-[10px] font-bold px-1.5 py-0.5 rounded-md border"
                style={{
                  background: isDark
                    ? "rgba(255, 255, 255, 0.06)"
                    : "rgba(255, 255, 255, 0.85)",
                  borderColor: utilBorder,
                  color: "var(--text-muted)",
                }}
              >
                ⌘K
              </kbd>
            </button>

            {/* Mobile Quick Search Icon Button (< md) */}
            <button
              type="button"
              onClick={openCommandPalette}
              className="md:hidden w-9 h-9 rounded-full border inline-flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0"
              style={{
                background: utilBg,
                borderColor: utilBorder,
                color: "var(--text-secondary)",
              }}
              title="بحث سريع"
              aria-label="بحث سريع"
            >
              <Search className="w-4 h-4 shrink-0" />
            </button>

            {/* Theme Toggle Circular Button (36px) */}
            <button
              type="button"
              onClick={() => toggleTheme()}
              className="w-9 h-9 rounded-full border inline-flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shrink-0"
              style={{
                background: utilBg,
                borderColor: utilBorder,
                color: "var(--text-primary)",
              }}
              title={isDark ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي"}
              aria-label={isDark ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي"}
            >
              {isDark ? (
                <Sun className="w-4 h-4 shrink-0" style={{ color: "#d8b07a" }} />
              ) : (
                <Moon className="w-4 h-4 shrink-0" style={{ color: "#162847" }} />
              )}
            </button>

            {/* Desktop Clean Circular User Avatar Button (36px) + Glass Popover Menu */}
            <div ref={avatarMenuRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setAvatarMenuOpen((prev) => !prev)}
                aria-expanded={avatarMenuOpen}
                aria-haspopup="menu"
                title={displayName || "حسابي"}
                aria-label="قائمة الحساب"
                className="w-9 h-9 rounded-full border inline-flex items-center justify-center text-[12px] font-extrabold transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shrink-0"
                style={
                  auth.status === "authenticated"
                    ? {
                        background: isDark
                          ? "rgba(216, 176, 122, 0.16)"
                          : "#162847",
                        borderColor: isDark
                          ? "rgba(216, 176, 122, 0.42)"
                          : "#162847",
                        color: isDark ? "#eed2a4" : "#ffffff",
                      }
                    : {
                        background: utilBg,
                        borderColor: utilBorder,
                        color: "var(--text-primary)",
                      }
                }
              >
                {displayName ? (
                  <span className="leading-none">{getUserInitials(displayName)}</span>
                ) : (
                  <User className="w-4 h-4 shrink-0" />
                )}
              </button>

              <AnimatePresence>
                {avatarMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 8, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6, scale: 0.96 }
                    }
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className="absolute left-0 mt-2.5 w-60 rounded-2xl border backdrop-blur-2xl p-2 shadow-2xl z-50"
                    style={{
                      background: isDark
                        ? "rgba(17, 19, 25, 0.96)"
                        : "rgba(255, 255, 255, 0.96)",
                      borderColor: isDark
                        ? "rgba(216, 176, 122, 0.22)"
                        : "rgba(22, 40, 71, 0.14)",
                      boxShadow: "var(--shadow-modal)",
                    }}
                  >
                    {/* User Identity Header */}
                    <div
                      className="px-3 py-2.5 mb-1 border-b"
                      style={{ borderColor: "var(--border-soft)" }}
                    >
                      <div
                        className="text-[13px] font-extrabold truncate"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {displayName || "مرحباً بك"}
                      </div>
                      <div
                        className="text-[11px] font-semibold mt-0.5 truncate"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {hasProfileYear
                          ? `الفرقة ${displayYear}${displayDept ? ` · ${displayDept}` : ""}`
                          : auth.user?.email || "سجّل دخولك لحفظ تقدمك"}
                      </div>
                    </div>

                    {/* Menu Actions */}
                    <div className="space-y-0.5">
                      <Link
                        href="/login"
                        role="menuitem"
                        onClick={() => setAvatarMenuOpen(false)}
                        className="w-full px-3 py-2 rounded-xl text-[12.5px] font-bold flex items-center gap-2.5 transition-colors hover:bg-[var(--bg-hover)]"
                        style={{ color: "var(--text-primary)" }}
                      >
                        <User
                          className="w-4 h-4 shrink-0"
                          style={{ color: "var(--brand-primary)" }}
                        />
                        <span>حسابي</span>
                      </Link>

                      {auth.status === "authenticated" &&
                        auth.user?.role === "admin" && (
                          <Link
                            href="/admin"
                            role="menuitem"
                            onClick={() => setAvatarMenuOpen(false)}
                            className="w-full px-3 py-2 rounded-xl text-[12.5px] font-bold flex items-center gap-2.5 transition-colors hover:bg-[var(--bg-hover)]"
                            style={{ color: "var(--accent-warm-text)" }}
                          >
                            <Shield
                              className="w-4 h-4 shrink-0"
                              style={{ color: "var(--accent-warm)" }}
                            />
                            <span>لوحة التحكم</span>
                          </Link>
                        )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAvatarMenuOpen(false);
                          openFeedbackModal();
                        }}
                        className="w-full px-3 py-2 rounded-xl text-[12.5px] font-bold flex items-center gap-2.5 transition-colors hover:bg-[var(--bg-hover)] cursor-pointer text-right"
                        style={{ color: "var(--text-primary)" }}
                      >
                        <MessageSquarePlus
                          className="w-4 h-4 shrink-0"
                          style={{ color: "var(--success-fg)" }}
                        />
                        <span>اقتراح مادة / تواصل</span>
                      </button>

                      <div
                        className="my-1 border-t"
                        style={{ borderColor: "var(--border-soft)" }}
                      />

                      {auth.status === "authenticated" ? (
                        <button
                          type="button"
                          role="menuitem"
                          disabled={signingOut}
                          onClick={handleLogout}
                          className="w-full px-3 py-2 rounded-xl text-[12.5px] font-bold flex items-center gap-2.5 transition-colors hover:bg-[var(--danger-soft)] cursor-pointer text-right disabled:opacity-50"
                          style={{ color: "var(--danger-fg)" }}
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>
                            {signingOut ? "جاري الخروج..." : "تسجيل الخروج"}
                          </span>
                        </button>
                      ) : (
                        <Link
                          href="/login"
                          role="menuitem"
                          onClick={() => setAvatarMenuOpen(false)}
                          className="w-full px-3 py-2 rounded-xl text-[12.5px] font-extrabold flex items-center gap-2.5 transition-colors hover:bg-[var(--brand-soft)]"
                          style={{ color: "var(--brand-primary)" }}
                        >
                          <LogIn className="w-4 h-4 shrink-0" />
                          <span>تسجيل الدخول</span>
                        </Link>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="relative z-10 flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-9 pb-24 md:pb-12 space-y-6">
        {/* Page Header + Subtle Academic Kicker */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
            <div className="space-y-1.5">
              {hasProfileYear && (
                <div
                  className="inline-flex items-center gap-2 text-[12px] font-extrabold tracking-wide"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      background: isDark ? "#6ec4a3" : "#15664b",
                      boxShadow: isDark
                        ? "0 0 8px rgba(110, 196, 163, 0.55)"
                        : "0 0 6px rgba(21, 102, 75, 0.35)",
                    }}
                    aria-hidden="true"
                  />
                  <span>
                    الفرقة <span className="font-en">{displayYear}</span> ·
                    حاسبات والذكاء الاصطناعي
                  </span>
                </div>
              )}

              <h1
                className="text-[26px] sm:text-[34px] font-black tracking-tight leading-tight"
                style={{ color: "var(--text-primary)" }}
              >
                استكشف المواد المتاحة
              </h1>
            </div>

            <div
              className="text-[12px] font-bold flex items-center gap-2"
              style={{ color: "var(--text-muted)" }}
            >
              <span>
                عرض{" "}
                <strong
                  className="font-mono-code"
                  style={{ color: "var(--text-primary)" }}
                >
                  {filteredCourses.length}
                </strong>{" "}
                من أصل{" "}
                <strong className="font-mono-code">{courses.length}</strong>{" "}
                مواد
              </span>
            </div>
          </div>

          {/* Mobile Subtle Inline Search Input */}
          <div className="md:hidden relative">
            <Search
              className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              dir="rtl"
              value={mobileSearch}
              onChange={(e) => setMobileSearch(e.target.value)}
              placeholder="ابحث باسم المادة أو الكود..."
              className="w-full h-10 pr-10 pl-9 rounded-xl border text-[13px] outline-none transition-colors focus:border-[var(--border-strong)]"
              style={{
                background: isDark
                  ? "rgba(18, 20, 27, 0.9)"
                  : "rgba(255, 255, 255, 0.92)",
                borderColor: "var(--border-soft)",
                color: "var(--text-primary)",
              }}
            />
            {mobileSearch.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileSearch("")}
                aria-label="مسح البحث"
                className="w-6 h-6 rounded-lg absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center cursor-pointer"
                style={{
                  background: "var(--bg-subtle)",
                  color: "var(--text-muted)",
                }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sleek Single-Row Filter Pills (Horizontal Scroll on Mobile, Zero Multi-Row Wrap) */}
          <div
            role="tablist"
            aria-label="تصفية المواد"
            className="flex items-center gap-2 overflow-x-auto flex-nowrap pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {hasProfileYear && (
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === "my-year"}
                onClick={() =>
                  setFilterMode((prev) =>
                    prev === "my-year" ? "all" : "my-year"
                  )
                }
                className="h-9 px-3.5 rounded-full border text-[12px] font-extrabold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-all duration-150 cursor-pointer"
                style={filterPillStyle(filterMode === "my-year", true)}
              >
                <Star className="w-3.5 h-3.5 shrink-0" />
                <span>فرقتي</span>
              </button>
            )}

            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "all"}
              onClick={() => setFilterMode("all")}
              className="h-9 px-3.5 rounded-full border text-[12px] font-bold shrink-0 whitespace-nowrap transition-all duration-150 cursor-pointer"
              style={filterPillStyle(filterMode === "all")}
            >
              كل الفرق
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "in-progress"}
              onClick={() => setFilterMode("in-progress")}
              className="h-9 px-3.5 rounded-full border text-[12px] font-bold shrink-0 whitespace-nowrap transition-all duration-150 cursor-pointer"
              style={filterPillStyle(filterMode === "in-progress")}
            >
              قيد المذاكرة
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "free"}
              onClick={() => setFilterMode("free")}
              className="h-9 px-3.5 rounded-full border text-[12px] font-bold shrink-0 whitespace-nowrap transition-all duration-150 cursor-pointer"
              style={filterPillStyle(filterMode === "free")}
            >
              مجاني
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "paid"}
              onClick={() => setFilterMode("paid")}
              className="h-9 px-3.5 rounded-full border text-[12px] font-bold shrink-0 whitespace-nowrap transition-all duration-150 cursor-pointer"
              style={filterPillStyle(filterMode === "paid", true)}
            >
              مدفوع
            </button>

            <span
              className="h-4 w-px mx-1 shrink-0"
              style={{ background: "var(--border-strong)" }}
              aria-hidden="true"
            />

            {availableYears.map((yr) => {
              const mode: FilterMode = `year-${yr}`;
              return (
                <button
                  key={yr}
                  type="button"
                  role="tab"
                  aria-selected={filterMode === mode}
                  onClick={() => setFilterMode(mode)}
                  className="h-9 px-3.5 rounded-full border text-[12px] font-bold shrink-0 whitespace-nowrap transition-all duration-150 cursor-pointer"
                  style={filterPillStyle(filterMode === mode)}
                >
                  الفرقة <span className="font-en">{yr}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* CONCEPT A — SPLIT EDITORIAL INDEX (Right 7 Cols) + LIVE CHAPTER INSPECTOR (Left 5 Cols Sticky) */}
        {filteredCourses.length === 0 ? (
          <section
            className="rounded-3xl border p-10 text-center space-y-3"
            style={{
              background: isDark ? "rgba(18, 20, 27, 0.9)" : "#ffffff",
              borderColor: "var(--border-soft)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <div
              className="text-[16px] font-extrabold"
              style={{ color: "var(--text-primary)" }}
            >
              لا توجد مواد مطابقة للتصفية الحالية
            </div>
            <p
              className="text-[13px] max-w-md mx-auto"
              style={{ color: "var(--text-secondary)" }}
            >
              جرّب اختيار &quot;كل الفرق&quot; أو مسح كلمة البحث لعرض جميع المواد
              المتاحة.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterMode("all");
                setMobileSearch("");
              }}
              className="mt-1 h-10 px-5 rounded-full text-[12.5px] font-extrabold cursor-pointer transition-transform hover:-translate-y-0.5"
              style={{
                background: isDark ? "#d8b07a" : "#162847",
                color: isDark ? "#101115" : "#ffffff",
              }}
            >
              عرض كل المواد
            </button>
          </section>
        ) : (
          <>
            {/* ==================== MOBILE (< lg): OPTION 01 — INLINE EXPANDABLE CARDS ==================== */}
            <section className="lg:hidden space-y-3">
              {filteredCourses.map((course) => {
                const { lessons, total, pct, isUnlocked } =
                  getCourseProgress(course);
                const isSoon = total === 0;
                const isExpanded = effectiveMobileExpandedId === course.id;
                const lastVisitedInThis =
                  portal.lastVisited?.courseSlug === course.slug
                    ? portal.lastVisited.lessonId
                    : null;

                const resumeLesson =
                  (lastVisitedInThis
                    ? lessons.find((l) => l.id === lastVisitedInThis)
                    : null) ??
                  lessons.find(
                    (l) =>
                      !portal.completedLessons.includes(l.id) &&
                      (isUnlocked || l.is_free_preview)
                  ) ??
                  lessons[0] ??
                  null;

                const primaryHref = resumeLesson
                  ? `/courses/${course.slug}/${resumeLesson.id}`
                  : `/courses/${course.slug}`;
                const summaryHref = resumeLesson
                  ? `/courses/${course.slug}/${resumeLesson.id}?tab=summary`
                  : `/courses/${course.slug}`;

                const resumeNum = resumeLesson
                  ? String(resumeLesson.order_index).padStart(2, "0")
                  : "01";
                const primaryLabel = isSoon
                  ? "قريباً"
                  : lastVisitedInThis || pct > 0
                    ? pct === 100
                      ? "مراجعة المادة"
                      : `استكمال الفصل ${resumeNum}`
                    : "ابدأ المادة";

                return (
                  <article
                    key={course.id}
                    className="sapphire-rim rounded-[20px] border overflow-hidden transition-[border-color,box-shadow,background-color] duration-200"
                    style={{
                      background: isExpanded
                        ? isDark
                          ? "linear-gradient(160deg, #161a24 0%, #101218 100%)"
                          : "linear-gradient(160deg, #ffffff 0%, #fdf6ea 100%)"
                        : isDark
                          ? "rgba(17, 19, 25, 0.9)"
                          : "linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(252, 248, 240, 0.94) 100%)",
                      borderColor: isExpanded
                        ? isDark
                          ? "rgba(216, 176, 122, 0.42)"
                          : "rgba(200, 92, 45, 0.44)"
                        : "var(--border-soft)",
                      boxShadow: isExpanded
                        ? isDark
                          ? "0 16px 38px rgba(0, 0, 0, 0.45)"
                          : "0 4px 10px -2px rgba(15, 29, 54, 0.06), 0 20px 44px -10px rgba(18, 38, 72, 0.17), 0 8px 20px -8px rgba(200, 92, 45, 0.16), inset 0 1px 0 #ffffff"
                        : isDark
                          ? "none"
                          : "0 2px 4px rgba(15, 29, 54, 0.05), 0 10px 26px -8px rgba(18, 38, 72, 0.11), inset 0 1px 0 #ffffff",
                    }}
                  >
                    {/* Card Header Toggle Button */}
                    <button
                      type="button"
                      onClick={() => handleToggleMobileCourse(course.id)}
                      aria-expanded={isExpanded}
                      className="w-full p-4 text-right flex items-start justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {/* Code + Access Pill Row */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            dir="ltr"
                            className="font-mono-code text-[10.5px] font-extrabold px-2 py-0.5 rounded-md border"
                            style={{
                              background: "var(--bg-subtle)",
                              borderColor: "var(--border-soft)",
                              color: "var(--text-secondary)",
                            }}
                          >
                            {course.code}
                          </span>
                          <span
                            className="inline-flex items-center text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full"
                            style={
                              isSoon
                                ? {
                                    background: "var(--brand-soft)",
                                    color: "var(--brand-soft-text)",
                                  }
                                : !course.is_paid || isUnlocked
                                  ? {
                                      background: "var(--success-soft)",
                                      color: "var(--success-fg)",
                                    }
                                  : {
                                      background: "var(--accent-warm-soft)",
                                      color: "var(--accent-warm-text)",
                                    }
                            }
                          >
                            {isSoon
                              ? "قريباً"
                              : !course.is_paid
                                ? "مجاني"
                                : isUnlocked
                                  ? "مُفعّل ✓"
                                  : `${course.price} ج.م`}
                          </span>
                        </div>

                        {/* Full Untruncated English Title */}
                        <h2
                          className="font-en text-[17px] font-black leading-snug tracking-tight"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {course.title_en}
                        </h2>

                        {/* Arabic Subtitle + Chapters + Duration */}
                        <div
                          className="text-[12px] font-semibold leading-relaxed"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {course.title} ·{" "}
                          <span style={{ color: "var(--text-muted)" }}>
                            {isSoon
                              ? "جاري التجهيز"
                              : `${total} ${getChaptersUnit(total)} · ${course.duration_minutes} د`}
                          </span>
                        </div>
                      </div>

                      {/* Left Cluster: Mini Swiss Progress Ring + Expand Caret */}
                      <div className="flex flex-col items-center gap-2 shrink-0">
                        <MiniSwissProgressRing
                          pct={pct}
                          isSoon={isSoon}
                          isSelected={isExpanded}
                          isDark={isDark}
                        />
                        <span
                          className="inline-flex items-center gap-0.5 text-[10.5px] font-extrabold"
                          style={{
                            color: isExpanded
                              ? isDark
                                ? "#e8c796"
                                : "#162847"
                              : "var(--text-muted)",
                          }}
                        >
                          <span>{isExpanded ? "إخفاء" : "الفصول"}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </span>
                      </div>
                    </button>

                    {/* Smooth Inline Expanded Chapters Panel */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0, height: 0 }
                          }
                          animate={{ opacity: 1, height: "auto" }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, height: 0 }
                          }
                          transition={{ duration: 0.22, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div
                            className="px-4 pb-4 pt-3 border-t space-y-3"
                            style={{ borderColor: "var(--border-soft)" }}
                          >
                            {isSoon ? (
                              <div
                                className="rounded-xl border border-dashed px-3.5 py-3 text-center text-[12px] font-semibold"
                                style={{
                                  borderColor: "var(--border-strong)",
                                  color: "var(--text-secondary)",
                                }}
                              >
                                جاري تجهيز فصول المادة وسيتم إتاحتها قريباً.
                              </div>
                            ) : (
                              <>
                                {/* Chapters List Right Inside the Card */}
                                <div className="space-y-1.5">
                                  {lessons.map((lesson) => {
                                    const isDone =
                                      portal.completedLessons.includes(
                                        lesson.id
                                      );
                                    const isCurrent =
                                      lastVisitedInThis === lesson.id;
                                    const isLocked =
                                      course.is_paid &&
                                      !isUnlocked &&
                                      !lesson.is_free_preview;
                                    const numStr = String(
                                      lesson.order_index
                                    ).padStart(2, "0");

                                    const rowInner = (
                                      <>
                                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                          <span
                                            className="w-6 h-6 rounded-lg font-mono-code text-[10.5px] font-extrabold flex items-center justify-center shrink-0"
                                            style={
                                              isDone
                                                ? {
                                                    background:
                                                      "var(--success-soft)",
                                                    color: "var(--success-fg)",
                                                  }
                                                : isCurrent
                                                  ? {
                                                      background: isDark
                                                        ? "#d8b07a"
                                                        : "#162847",
                                                      color: isDark
                                                        ? "#0b0d12"
                                                        : "#ffffff",
                                                    }
                                                  : {
                                                      background:
                                                        "var(--bg-subtle)",
                                                      color:
                                                        "var(--text-muted)",
                                                    }
                                            }
                                          >
                                            {isDone ? (
                                              <Check className="w-3.5 h-3.5" />
                                            ) : isLocked ? (
                                              <Lock className="w-3 h-3" />
                                            ) : (
                                              numStr
                                            )}
                                          </span>
                                          <span
                                            className="text-[12.5px] font-bold truncate"
                                            style={{
                                              color: isCurrent
                                                ? isDark
                                                  ? "#eed2a4"
                                                  : "#162847"
                                                : "var(--text-primary)",
                                            }}
                                          >
                                            {lesson.title}
                                          </span>
                                        </div>

                                        <span
                                          className="text-[11px] font-extrabold shrink-0"
                                          style={{
                                            color: isLocked
                                              ? "var(--accent-warm-text)"
                                              : isCurrent
                                                ? isDark
                                                  ? "#d8b07a"
                                                  : "#c25e33"
                                                : "var(--text-muted)",
                                          }}
                                        >
                                          {isLocked
                                            ? "اشتراك"
                                            : isCurrent
                                              ? "دخول ←"
                                              : lesson.duration_minutes
                                                ? `${lesson.duration_minutes} د`
                                                : "فتح ←"}
                                        </span>
                                      </>
                                    );

                                    const itemStyle = {
                                      background: isCurrent
                                        ? isDark
                                          ? "rgba(216, 176, 122, 0.12)"
                                          : "rgba(22, 40, 71, 0.06)"
                                        : isDark
                                          ? "rgba(255, 255, 255, 0.03)"
                                          : "var(--bg-canvas)",
                                      borderColor: isCurrent
                                        ? isDark
                                          ? "rgba(216, 176, 122, 0.34)"
                                          : "rgba(22, 40, 71, 0.22)"
                                        : "var(--border-soft)",
                                    };

                                    if (isLocked) {
                                      return (
                                        <button
                                          key={lesson.id}
                                          type="button"
                                          onClick={() =>
                                            openUnlockModal({
                                              courseId: course.id,
                                              courseTitle: course.title,
                                              courseCode: course.code,
                                              price: course.price,
                                            })
                                          }
                                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-right cursor-pointer"
                                          style={itemStyle}
                                        >
                                          {rowInner}
                                        </button>
                                      );
                                    }

                                    return (
                                      <Link
                                        key={lesson.id}
                                        href={`/courses/${course.slug}/${lesson.id}`}
                                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors"
                                        style={itemStyle}
                                      >
                                        {rowInner}
                                      </Link>
                                    );
                                  })}
                                </div>

                                {/* Action Buttons Row */}
                                <div className="flex items-center gap-2 pt-1">
                                  <Link
                                    href={primaryHref}
                                    className="flex-1 min-h-[42px] px-4 py-2 rounded-xl text-[12.5px] font-extrabold inline-flex items-center justify-center gap-1.5"
                                    style={{
                                      background: isDark
                                        ? "linear-gradient(135deg, #d8b07a 0%, #b9894b 100%)"
                                        : "#162847",
                                      color: isDark ? "#0b0d12" : "#ffffff",
                                    }}
                                  >
                                    <span className="truncate">
                                      {primaryLabel}
                                    </span>
                                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                                  </Link>

                                  <Link
                                    href={summaryHref}
                                    className="min-h-[42px] px-3.5 py-2 rounded-xl border text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0"
                                    style={{
                                      background: "var(--bg-canvas)",
                                      borderColor: "var(--border-soft)",
                                      color: "var(--text-primary)",
                                    }}
                                  >
                                    <FileText
                                      className="w-3.5 h-3.5 shrink-0"
                                      style={{ color: "var(--accent-warm)" }}
                                    />
                                    <span>ملخص سريع</span>
                                  </Link>
                                </div>

                                {course.is_paid && !isUnlocked && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openUnlockModal({
                                        courseId: course.id,
                                        courseTitle: course.title,
                                        courseCode: course.code,
                                        price: course.price,
                                      })
                                    }
                                    className="w-full min-h-[38px] px-3 py-2 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                    style={{
                                      background: "var(--accent-warm-soft)",
                                      borderColor:
                                        "color-mix(in srgb, var(--accent-warm) 35%, transparent)",
                                      color: "var(--accent-warm-text)",
                                    }}
                                  >
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                    <span>
                                      اشترك لفتح كل الفصول ({course.price} ج.م)
                                    </span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </article>
                );
              })}
            </section>

            {/* ==================== DESKTOP (lg+): CONCEPT A — SPLIT EDITORIAL INDEX + STICKY INSPECTOR ==================== */}
            <section className="hidden lg:grid lg:grid-cols-12 gap-7 items-start">
              {/* RIGHT (7 Cols): Editorial Numbered Swiss Course Index */}
              <div className="lg:col-span-7 space-y-2.5">
                {filteredCourses.map((course, idx) => {
                  const { total, pct, isUnlocked } = getCourseProgress(course);
                  const isSoon = total === 0;
                  const isSelected = activeCourse?.id === course.id;
                  const orderNum = String(idx + 1).padStart(2, "0");

                  const rowBg = isSelected
                    ? isDark
                      ? "rgba(24, 27, 36, 0.96)"
                      : "linear-gradient(160deg, #ffffff 0%, #fdf6ea 100%)"
                    : isDark
                      ? "rgba(15, 17, 23, 0.84)"
                      : "linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(252, 248, 240, 0.9) 100%)";

                  const rowBorder = isSelected
                    ? isDark
                      ? "rgba(216, 176, 122, 0.48)"
                      : "rgba(200, 92, 45, 0.44)"
                    : "var(--border-soft)";

                  const rowShadow = isSelected
                    ? isDark
                      ? "0 14px 34px rgba(0, 0, 0, 0.42)"
                      : "0 4px 10px -2px rgba(15, 29, 54, 0.06), 0 18px 42px -10px rgba(18, 38, 72, 0.16), 0 8px 22px -8px rgba(200, 92, 45, 0.16), inset 0 1px 0 #ffffff"
                    : isDark
                      ? "none"
                      : "0 2px 4px rgba(15, 29, 54, 0.045), 0 8px 22px -8px rgba(18, 38, 72, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.96)";

                  return (
                    <Link
                      key={course.id}
                      href={`/courses/${course.slug}`}
                      onMouseEnter={() => setSelectedCourseId(course.id)}
                      onFocus={() => setSelectedCourseId(course.id)}
                      className="group relative w-full text-right rounded-2xl border p-4 flex items-center gap-4 transition-[transform,border-color,box-shadow,background-color] duration-200 hover:-translate-y-0.5 active:scale-[0.995] cursor-pointer overflow-hidden hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
                      style={{
                        background: rowBg,
                        borderColor: rowBorder,
                        boxShadow: rowShadow,
                      }}
                    >
                    {/* Active Subtle Right Accent Bar (Desktop visual anchor) */}
                    {isSelected && (
                      <motion.span
                        layoutId={
                          prefersReducedMotion ? undefined : "activeCourseBar"
                        }
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                        aria-hidden="true"
                        className="hidden lg:block absolute right-0 top-3 bottom-3 w-[3.5px] rounded-l-full"
                        style={{
                          background: isDark
                            ? "#d8b07a"
                            : "linear-gradient(180deg, #c85c2d 0%, #17305a 100%)",
                        }}
                      />
                    )}

                    {/* Swiss Index Number (01, 02, 03...) */}
                    <span
                      dir="ltr"
                      className="font-mono-code text-[12px] font-extrabold w-6 text-center shrink-0 select-none transition-colors"
                      style={{
                        color: isSelected
                          ? isDark
                            ? "#d8b07a"
                            : "#c25e33"
                          : "var(--text-muted)",
                      }}
                    >
                      {orderNum}
                    </span>

                    {/* Course Icon Tile */}
                    <div
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.04]"
                      style={{
                        background: isSelected
                          ? isDark
                            ? "rgba(216, 176, 122, 0.14)"
                            : "#162847"
                          : isDark
                            ? "rgba(255, 245, 230, 0.045)"
                            : "rgba(22, 40, 71, 0.06)",
                        borderColor: isSelected
                          ? isDark
                            ? "rgba(216, 176, 122, 0.34)"
                            : "#162847"
                          : "var(--border-soft)",
                        color: isSelected
                          ? isDark
                            ? "#e7c694"
                            : "#ffffff"
                          : isDark
                            ? "#d8b07a"
                            : "#162847",
                      }}
                    >
                      <CourseIcon icon={course.icon} />
                    </div>

                    {/* Title Block: English Title + Code + Arabic Subtitle & Meta */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2
                          className="font-en text-right text-[15px] sm:text-[16px] font-black tracking-tight truncate max-w-full"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {course.title_en}
                        </h2>
                        <span
                          dir="ltr"
                          className="font-mono-code text-[10.5px] font-extrabold px-1.5 py-0.5 rounded-md border shrink-0"
                          style={{
                            background: "var(--bg-subtle)",
                            borderColor: "var(--border-soft)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          {course.code}
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-1.5 flex-wrap text-[12px] font-semibold"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <span
                          className="truncate max-w-[160px] sm:max-w-[220px]"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {course.title}
                        </span>
                        <span aria-hidden="true" className="opacity-45">
                          ·
                        </span>
                        <span className="whitespace-nowrap">
                          {isSoon
                            ? "جاري التجهيز"
                            : `${total} ${getChaptersUnit(total)} · ${course.duration_minutes} د`}
                        </span>
                      </div>
                    </div>

                    {/* End Cluster: Access Pill + Mini Swiss SVG Progress Ring */}
                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                      <span
                        className="hidden sm:inline-flex items-center text-[11px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap"
                        style={
                          isSoon
                            ? {
                                background: "var(--brand-soft)",
                                color: "var(--brand-soft-text)",
                              }
                            : !course.is_paid || isUnlocked
                              ? {
                                  background: "var(--success-soft)",
                                  color: "var(--success-fg)",
                                }
                              : {
                                  background: "var(--accent-warm-soft)",
                                  color: "var(--accent-warm-text)",
                                }
                        }
                      >
                        {isSoon
                          ? "قريباً"
                          : !course.is_paid
                            ? "مجاني"
                            : isUnlocked
                              ? "مُفعّل ✓"
                              : `${course.price} ج.م`}
                      </span>

                      <MiniSwissProgressRing
                        pct={pct}
                        isSoon={isSoon}
                        isSelected={isSelected}
                        isDark={isDark}
                      />

                      <ChevronLeft
                        aria-hidden="true"
                        className="w-4 h-4 shrink-0 transition-[transform,opacity,color] duration-200 opacity-45 group-hover:opacity-100 group-hover:-translate-x-1"
                        style={{
                          color: isSelected
                            ? isDark
                              ? "#d8b07a"
                              : "#c25e33"
                            : "var(--text-muted)",
                        }}
                      />
                    </div>
                  </Link>
                );
              })}

              {/* Mobile tap hint */}
              <div
                className="lg:hidden text-center pt-1 text-[11.5px] font-semibold"
                style={{ color: "var(--text-muted)" }}
              >
                اضغط على أي مادة لاستعراض فصولها والدخول المباشر
              </div>
            </div>

            {/* LEFT (5 Cols, Desktop Sticky): Compact Live Course Inspector Focal Jewel */}
            <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20">
              {activeCourse && (
                <div
                  className="sapphire-rim rounded-[24px] border p-5 overflow-hidden transition-colors duration-300"
                  style={
                    isDark
                      ? {
                          background:
                            "linear-gradient(165deg, #161923 0%, #0e1017 100%)",
                          borderColor: "rgba(216, 176, 122, 0.24)",
                          boxShadow: "0 26px 60px rgba(0, 0, 0, 0.56)",
                        }
                      : {
                          background:
                            "radial-gradient(circle at 86% 10%, rgba(235, 186, 120, 0.22) 0%, transparent 46%), radial-gradient(circle at 12% 92%, rgba(110, 196, 163, 0.16) 0%, transparent 48%), linear-gradient(165deg, #213e70 0%, #122444 54%, #0b162b 100%)",
                          borderColor: "rgba(238, 206, 155, 0.34)",
                          boxShadow:
                            "0 30px 68px -12px rgba(14, 28, 56, 0.36), 0 12px 28px -6px rgba(200, 92, 45, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.2)",
                        }
                  }
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeCourse.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: 6 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: -4 }
                      }
                      transition={{ duration: 0.18, ease: "easeOut" }}
                    >
                      {(() => {
                        const { lessons, isUnlocked } =
                          getCourseProgress(activeCourse);
                        const lastVisitedInThis =
                          portal.lastVisited?.courseSlug === activeCourse.slug
                            ? portal.lastVisited.lessonId
                            : null;

                        return (
                          <CourseInspectorContent
                            course={activeCourse}
                            lessons={lessons}
                            completedLessons={portal.completedLessons}
                            isUnlocked={isUnlocked}
                            lastVisitedLessonId={lastVisitedInThis}
                            isDark={isDark}
                          />
                        );
                      })()}
                    </motion.div>
                  </AnimatePresence>
                </div>
              )}
            </aside>
          </section>
          </>
        )}

        {/* Quiet Bottom Editorial Strip */}
        <section
          className="sapphire-rim rounded-2xl border px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
          style={{
            background: isDark
              ? "rgba(17, 19, 25, 0.72)"
              : "linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(251, 247, 239, 0.92) 100%)",
            borderColor: "var(--border-soft)",
            boxShadow: isDark ? "none" : "var(--shadow-card)",
          }}
        >
          <div className="space-y-0.5">
            <h3
              className="text-[14.5px] font-extrabold"
              style={{ color: "var(--text-primary)" }}
            >
              تبحث عن مادة غير موجودة؟
            </h3>
            <p
              className="text-[12.5px]"
              style={{ color: "var(--text-muted)" }}
            >
              ابعتلنا اسم المادة أو الفصل اللي محتاجه وهنرتّب أولوية رفعها مع
              بداية الدفعة القادمة.
            </p>
          </div>

          <button
            type="button"
            onClick={openFeedbackModal}
            className="self-start sm:self-auto h-10 px-4 rounded-full border text-[12.5px] font-extrabold inline-flex items-center gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] cursor-pointer shrink-0"
            style={{
              background: isDark
                ? "rgba(216, 176, 122, 0.12)"
                : "rgba(22, 40, 71, 0.06)",
              borderColor: isDark
                ? "rgba(216, 176, 122, 0.28)"
                : "rgba(22, 40, 71, 0.16)",
              color: isDark ? "#eed2a4" : "#162847",
            }}
          >
            <MessageSquarePlus className="w-4 h-4 shrink-0" />
            <span>اقترح مادة / تواصل</span>
          </button>
        </section>
      </main>

      <Footer variant="compact" />
      <MobileBottomDock />
    </div>
  );
}
