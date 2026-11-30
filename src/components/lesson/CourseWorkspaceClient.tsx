"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  BookOpen,
  BookmarkCheck,
  Check,
  CheckSquare,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  ListVideo,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  NotebookPen,
  PlayCircle,
  Sparkles,
  Sun,
  Table2,
  X,
  Zap,
} from "lucide-react";
import { saveLastLesson } from "@/components/course/lastLessonStore";
import { Footer } from "@/components/layout/Footer";
import { PomodoroTimer } from "@/components/layout/PomodoroTimer";
import { toggleTheme, useTheme } from "@/components/layout/themeStore";
import { splitBilingualTitle } from "@/lib/courseTheme";
import { getStructuredSummaryByLessonId } from "@/lib/chapters";
import {
  emitToast,
  openMistakeBankModal,
  openUnlockModal,
} from "@/lib/stores/events";
import {
  setLastVisited,
  setLessonNote,
  toggleLessonComplete,
  usePortalState,
} from "@/lib/stores/portalStore";
import type {
  Course,
  LessonPageData,
  Question,
  VideoChapter,
} from "@/types/database";
import ChapterAiAssistant from "./ChapterAiAssistant";
import ChapterSummarySheet from "./ChapterSummarySheet";
import CourseInteractiveLab from "./CourseInteractiveLab";
import MarkdownViewer from "./MarkdownViewer";
import QuizEngine from "./QuizEngine";
import VideoPlayer from "./VideoPlayer";

type WorkspaceTab = "video" | "lab" | "summary" | "quiz";
type CompanionMode = "notes" | "ai";
type MobileSheetMode = "chapters" | "notes" | "ai" | null;

interface CourseWorkspaceClientProps {
  data: LessonPageData;
  requestedLessonId?: string;
}

const PILLAR_TABS: ReadonlyArray<{
  id: WorkspaceTab;
  desktopLabel: string;
  mobileLabel: string;
  Icon: typeof PlayCircle;
}> = [
  {
    id: "video",
    desktopLabel: "فيديو الشرح",
    mobileLabel: "فيديو",
    Icon: PlayCircle,
  },
  {
    id: "lab",
    desktopLabel: "اقرأ الفصل",
    mobileLabel: "اقرأ",
    Icon: BookOpen,
  },
  {
    id: "summary",
    desktopLabel: "ملخص سريع",
    mobileLabel: "ملخص",
    Icon: FileText,
  },
  {
    id: "quiz",
    desktopLabel: "أسئلة وكويزات",
    mobileLabel: "كويزات",
    Icon: CheckSquare,
  },
];

function isSafeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function fireCelebrationConfetti(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void confetti({
      particleCount: 55,
      spread: 68,
      origin: { y: 0.7 },
      colors: ["#d8b07a", "#6ec4a3", "#c25e33"],
    });
  } catch {
    // ignore
  }
}

function getFallbackChapters(course: Course): VideoChapter[] {
  if (course.lab_type === "linked-list") {
    return [
      {
        time: "00:00",
        name: "بنية العقدة Node في الذاكرة",
        pct: "28%",
        visual: "Struct Node { int data; Node* next; }",
      },
      {
        time: "05:40",
        name: "الإدراج في البداية Insert Head",
        pct: "64%",
        visual: "HEAD → [NEW] → [14] → [29] → NULL",
      },
      {
        time: "11:20",
        name: "حذف عقدة وتحليل Big-O",
        pct: "92%",
        visual: "Time Complexity: O(1) at Head · O(n) at Tail",
      },
    ];
  }
  if (course.lab_type === "binary-search") {
    return [
      {
        time: "00:00",
        name: "فكرة Divide & Conquer",
        pct: "30%",
        visual: "Divide → Conquer → Combine",
      },
      {
        time: "07:10",
        name: "تحليل Binary Search خطوة بخطوة",
        pct: "66%",
        visual: "T(n) = T(n/2) + O(1)  ⇒  O(log n)",
      },
      {
        time: "13:05",
        name: "مقارنة Merge Sort و Quick Sort",
        pct: "94%",
        visual: "Worst Case: Merge O(n log n) vs Quick O(n²)",
      },
    ];
  }
  return [
    {
      time: "00:00",
      name: "دورة حياة العملية Process States",
      pct: "25%",
      visual: "New → Ready → Running → Terminated",
    },
    {
      time: "08:15",
      name: "جدولة المعالج FCFS مقابل SJF",
      pct: "65%",
      visual: "Gantt Chart: | P1 (0-4) | P2 (4-7) | P3 (7-12) |",
    },
    {
      time: "15:30",
      name: "حساب Average Waiting Time",
      pct: "95%",
      visual: "Avg WT = (0 + 4 + 7) / 3 = 3.67 ms",
    },
  ];
}

function getFallbackKeyCode(course: Course): string {
  if (course.lab_type === "linked-list") {
    return `struct Node {
  int data;
  Node* next;
  Node(int v) : data(v), next(nullptr) {}
};

void insertHead(Node*& head, int val) {
  Node* n = new Node(val);
  n->next = head;
  head = n;
}`;
  }
  if (course.lab_type === "binary-search") {
    return `int binarySearch(int arr[], int n, int target) {
  int low = 0, high = n - 1;
  while (low <= high) {
    int mid = low + (high - low) / 2;
    if (arr[mid] == target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`;
  }
  return `// Waiting Time = Turnaround Time - Burst Time
// FCFS Order: P1(8ms) -> P2(2ms) -> P3(4ms)
// Wait Times: P1=0, P2=8, P3=10  => Avg = 6.00 ms

// SJF Order:  P2(2ms) -> P3(4ms) -> P1(8ms)
// Wait Times: P2=0, P3=2, P1=6   => Avg = 2.67 ms (Optimal!)`;
}

function getFallbackQuestions(course: Course, lessonId: string): Question[] {
  if (course.lab_type === "linked-list") {
    return [
      {
        id: `fallback-${lessonId}-1`,
        lesson_id: lessonId,
        question_text:
          "ما هو التعقيد الزمني لإضافة عنصر في بداية Singly Linked List؟",
        code_snippet: null,
        code_lang: null,
        options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
        correct_index: 0,
        explanation:
          "تعديل مؤشر head مباشرة يتم في خطوتين ثابتتين فقط O(1) بدون المرور على باقي العقد.",
        order_index: 1,
      },
      {
        id: `fallback-${lessonId}-2`,
        lesson_id: lessonId,
        question_text:
          "أي هيكل بيانات يدعم الوصول المباشر لأي عنصر بالـ Index في زمن O(1)؟",
        code_snippet: null,
        code_lang: null,
        options: ["Singly Linked List", "Array", "Queue", "Stack"],
        correct_index: 1,
        explanation:
          "المصفوفة (Array) تحسب عنوان العنصر مباشرة بمعادلة (Base + i × size) في O(1).",
        order_index: 2,
      },
    ];
  }
  if (course.lab_type === "binary-search") {
    return [
      {
        id: `fallback-${lessonId}-1`,
        lesson_id: lessonId,
        question_text: "ما هو الشرط الأساسي لاستخدام خوارزمية Binary Search؟",
        code_snippet: null,
        code_lang: null,
        options: [
          "أن تكون المصفوفة مرتّبة",
          "أن يكون حجمها زوجياً",
          "استخدام Linked List",
          "عدم وجود أرقام سالبة",
        ],
        correct_index: 0,
        explanation:
          "بدون الترتيب لا يمكن استبعاد نصف العناصر بثقة في كل خطوة.",
        order_index: 1,
      },
      {
        id: `fallback-${lessonId}-2`,
        lesson_id: lessonId,
        question_text:
          "ما هو التعقيد الزمني لـ Merge Sort في أسوأ حالة (Worst Case)؟",
        code_snippet: null,
        code_lang: null,
        options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
        correct_index: 1,
        explanation:
          "Merge Sort دائماً O(n log n) لأن التقسيم والدمج ثابتان في جميع الحالات.",
        order_index: 2,
      },
    ];
  }
  return [
    {
      id: `fallback-${lessonId}-1`,
      lesson_id: lessonId,
      question_text:
        "أي خوارزمية جدولة تعطي أقل Average Waiting Time لمجموعة عمليات تصل في نفس اللحظة؟",
      code_snippet: null,
      code_lang: null,
      options: ["FCFS", "SJF", "Round Robin", "Random"],
      correct_index: 1,
      explanation:
        "SJF (Shortest Job First) مثالية لتقليل متوسط وقت الانتظار لأنها تنفذ العمليات الأقصر أولاً.",
      order_index: 1,
    },
    {
      id: `fallback-${lessonId}-2`,
      lesson_id: lessonId,
      question_text:
        "أين يحتفظ نظام التشغيل بحالة كل عملية (Registers, PC, State)؟",
      code_snippet: null,
      code_lang: null,
      options: ["Cache Line", "PCB (Process Control Block)", "BIOS", "ALU"],
      correct_index: 1,
      explanation:
        "الـ PCB هو السجل الذي يحفظ كل بيانات العملية عند التبديل (Context Switch).",
      order_index: 2,
    },
  ];
}

function SwissProgressRing({ pct }: { pct: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 15;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="relative flex h-[38px] w-[38px] shrink-0 items-center justify-center">
      <svg
        width="38"
        height="38"
        viewBox="0 0 38 38"
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="19"
          cy="19"
          r={r}
          fill="none"
          stroke="var(--border-soft)"
          strokeWidth="2.6"
        />
        <circle
          cx="19"
          cy="19"
          r={r}
          fill="none"
          stroke="var(--success-fg)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span
        className="font-mono-code absolute text-[9.5px] font-black tabular-nums"
        style={{ color: "var(--text-primary)" }}
      >
        {clamped}%
      </span>
    </div>
  );
}

function CheatSheetTable({ course }: { course: Course }) {
  const sheet = course.cheat_sheet;
  if (!sheet || !sheet.headers.length || !sheet.rows.length) return null;

  return (
    <div
      className="w-full max-w-full overflow-x-auto rounded-2xl border"
      style={{
        borderColor: "var(--border-soft)",
        background: "var(--bg-canvas)",
      }}
    >
      <table className="w-full min-w-[340px] text-right text-[12px]">
        <thead
          style={{
            background: "var(--bg-subtle)",
            color: "var(--text-primary)",
          }}
        >
          <tr>
            {sheet.headers.map((header, idx) => (
              <th
                key={idx}
                className="px-2.5 py-2 text-right font-extrabold sm:whitespace-nowrap sm:px-3.5 sm:py-2.5"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody
          className="divide-y"
          style={{
            borderColor: "var(--border-soft)",
            color: "var(--text-secondary)",
          }}
        >
          {sheet.rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className="transition-colors hover:bg-[var(--bg-hover)]"
              style={{ borderColor: "var(--border-soft)" }}
            >
              {row.map((cell, cIdx) => {
                const hasArabic = /[\u0600-\u06FF]/.test(cell);
                const isLtrCode = cIdx > 0 && !hasArabic;
                return (
                  <td
                    key={cIdx}
                    dir={isLtrCode ? "ltr" : undefined}
                    className={`px-2.5 py-2 sm:px-3.5 sm:py-2.5 ${
                      cIdx === 0
                        ? "font-bold sm:whitespace-nowrap"
                        : isLtrCode
                          ? "font-mono-code text-right"
                          : "font-semibold"
                    }`}
                    style={
                      cIdx === 0 ? { color: "var(--text-primary)" } : undefined
                    }
                  >
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CourseWorkspaceClient({
  data,
  requestedLessonId,
}: CourseWorkspaceClientProps) {
  const { course, lesson, allLessons, interactives, questions, progressMap } =
    data;

  const portal = usePortalState();
  const theme = useTheme();
  const isDark = theme === "dark";
  const searchParams = useSearchParams();

  const initialQueryTab = useMemo<WorkspaceTab | null>(() => {
    const rawTab = searchParams.get("tab")?.toLowerCase();
    if (rawTab === "summary") return "summary";
    if (rawTab === "read" || rawTab === "lab") return "lab";
    if (rawTab === "quiz") return "quiz";
    if (rawTab === "video") return "video";
    return null;
  }, [searchParams]);

  const [selectedTab, setSelectedTab] = useState<WorkspaceTab | null>(null);
  const activeTab: WorkspaceTab = selectedTab ?? initialQueryTab ?? "video";
  const [labMounted, setLabMounted] = useState(false);
  const hasOpenedLab = labMounted || activeTab === "lab";
  const [examNight, setExamNight] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [desktopCompanion, setDesktopCompanion] =
    useState<CompanionMode | null>(null);
  const [mobileSheet, setMobileSheet] = useState<MobileSheetMode>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const notesTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const sortedLessons = useMemo(
    () => [...allLessons].sort((a, b) => a.order_index - b.order_index),
    [allLessons]
  );

  const currentLessonId =
    lesson?.id ?? requestedLessonId ?? sortedLessons[0]?.id ?? "";

  const currentLessonIndex = useMemo(() => {
    const idx = sortedLessons.findIndex((l) => l.id === currentLessonId);
    return idx >= 0 ? idx : 0;
  }, [sortedLessons, currentLessonId]);

  const activeLessonMeta = sortedLessons[currentLessonIndex] ?? null;

  const isUnlockedLocally = useMemo(() => {
    if (!course.is_paid) return true;
    if (data.isEnrolled) return true;
    return (
      portal.unlockedCourses.includes(course.id) ||
      portal.unlockedCourses.includes(course.slug)
    );
  }, [
    course.is_paid,
    course.id,
    course.slug,
    data.isEnrolled,
    portal.unlockedCourses,
  ]);

  const isLockedView = data.isLocked || !lesson;

  const [completionOverrides, setCompletionOverrides] = useState<
    Record<string, boolean>
  >({});

  const completedSet = useMemo(() => {
    const set = new Set<string>(portal.completedLessons);
    for (const [id, entry] of Object.entries(progressMap)) {
      if (entry.is_completed) set.add(id);
    }
    for (const [id, override] of Object.entries(completionOverrides)) {
      if (override) {
        set.add(id);
      } else {
        set.delete(id);
      }
    }
    return set;
  }, [portal.completedLessons, progressMap, completionOverrides]);

  const doneCount = useMemo(
    () => sortedLessons.filter((l) => completedSet.has(l.id)).length,
    [sortedLessons, completedSet]
  );

  const progressPct =
    sortedLessons.length > 0
      ? Math.round((doneCount / sortedLessons.length) * 100)
      : 0;

  const isCurrentLessonDone = Boolean(
    currentLessonId && completedSet.has(currentLessonId)
  );

  const rawTitle = lesson?.title ?? activeLessonMeta?.title ?? course.title;
  const parsedLessonTitle = useMemo(
    () => splitBilingualTitle(rawTitle),
    [rawTitle]
  );
  const lessonNumPadded = String(currentLessonIndex + 1).padStart(2, "0");

  // Save last visited lesson for resume banner (/courses and unified portalStore)
  useEffect(() => {
    if (!currentLessonId || isLockedView) return;
    saveLastLesson({
      slug: course.slug,
      courseTitle: course.title,
      courseCode: course.code,
      lessonId: currentLessonId,
      lessonTitle: parsedLessonTitle.primary,
      sectionTitle: activeLessonMeta?.section_title ?? "",
    });
    setLastVisited({
      courseSlug: course.slug,
      courseCode: course.code,
      courseTitle: course.title,
      lessonId: currentLessonId,
      lessonTitle: parsedLessonTitle.primary,
    });
  }, [
    course.slug,
    course.title,
    course.code,
    currentLessonId,
    isLockedView,
    parsedLessonTitle.primary,
    activeLessonMeta?.section_title,
  ]);

  // Lock body scroll & listen for Escape when mobile bottom sheet is open
  useEffect(() => {
    if (!mobileSheet) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileSheet(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileSheet]);

  // Close desktop slide-over on Escape (helpful on lg overlay)
  useEffect(() => {
    if (!desktopCompanion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const target = e.target as HTMLElement | null;
        if (target?.tagName === "TEXTAREA" || target?.tagName === "INPUT") {
          return;
        }
        setDesktopCompanion(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [desktopCompanion]);

  const firstFreeLesson = useMemo(
    () => sortedLessons.find((l) => l.is_free_preview) ?? null,
    [sortedLessons]
  );

  const { prevLesson, nextLesson } = useMemo(() => {
    const idx = sortedLessons.findIndex((l) => l.id === currentLessonId);
    return {
      prevLesson: idx > 0 ? sortedLessons[idx - 1] : null,
      nextLesson:
        idx >= 0 && idx + 1 < sortedLessons.length
          ? sortedLessons[idx + 1]
          : null,
    };
  }, [sortedLessons, currentLessonId]);

  const lessonChapters = useMemo(() => {
    if (lesson?.chapters && lesson.chapters.length > 0) return lesson.chapters;
    if (activeLessonMeta?.chapters && activeLessonMeta.chapters.length > 0) {
      return activeLessonMeta.chapters;
    }
    return getFallbackChapters(course);
  }, [lesson, activeLessonMeta, course]);

  const activeKeyCode = useMemo(() => {
    if (lesson?.key_code === null || activeLessonMeta?.key_code === null) {
      return null;
    }
    const direct = lesson?.key_code ?? activeLessonMeta?.key_code;
    if (direct !== undefined) {
      return direct.trim() ? direct : null;
    }
    return getFallbackKeyCode(course);
  }, [lesson, activeLessonMeta, course]);

  const hasLessonCode = Boolean(
    activeKeyCode && activeKeyCode.trim().length > 0
  );
  const structuredSummary = useMemo(
    () =>
      currentLessonId ? getStructuredSummaryByLessonId(currentLessonId) : null,
    [currentLessonId]
  );

  const activeExamTip =
    lesson?.exam_tip || activeLessonMeta?.exam_tip || course.exam_tip;

  const effectiveQuestions = useMemo(() => {
    if (questions.length > 0) return questions;
    return getFallbackQuestions(course, currentLessonId);
  }, [questions, course, currentLessonId]);

  const currentBestScore = useMemo(() => {
    const localScore = portal.quizScores[currentLessonId];
    const serverScore = progressMap[currentLessonId]?.best_quiz_score ?? null;
    if (typeof localScore === "number" && serverScore !== null) {
      return Math.max(localScore, serverScore);
    }
    return typeof localScore === "number" ? localScore : serverScore;
  }, [portal.quizScores, progressMap, currentLessonId]);

  const safeResources = useMemo(() => {
    const raw = lesson?.resources ?? [];
    return raw
      .map((res) => {
        const safeUrl = isSafeHttpUrl(res.url);
        return safeUrl ? { ...res, url: safeUrl } : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [lesson?.resources]);

  const currentNote = portal.notes[currentLessonId] ?? "";

  const courseMistakesCount = useMemo(
    () =>
      portal.mistakes.filter(
        (m) => m.courseId === course.id || m.courseCode === course.code
      ).length,
    [portal.mistakes, course.id, course.code]
  );

  const handleSelectTab = useCallback((tab: WorkspaceTab) => {
    setExamNight(false);
    setSelectedTab(tab);
    if (tab === "lab") {
      setLabMounted(true);
    }
  }, []);

  const handleToggleDesktopCompanion = useCallback((mode: CompanionMode) => {
    setDesktopCompanion((prev) => (prev === mode ? null : mode));
  }, []);

  const handleToggleDone = useCallback(() => {
    if (!currentLessonId) return;
    const currentlyDone = completedSet.has(currentLessonId);
    const nowDone = !currentlyDone;
    toggleLessonComplete(currentLessonId, nowDone);
    setCompletionOverrides((prev) => ({
      ...prev,
      [currentLessonId]: nowDone,
    }));

    if (nowDone) {
      emitToast("تم حفظ إنجازك في الفصل ✓");
      const projectedDone = sortedLessons.filter(
        (l) => l.id === currentLessonId || completedSet.has(l.id)
      ).length;
      if (sortedLessons.length > 0 && projectedDone >= sortedLessons.length) {
        fireCelebrationConfetti();
      }
    } else {
      emitToast("تم إلغاء تحديد الفصل كمكتمل");
    }

    void fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lesson_id: currentLessonId,
        is_completed: nowDone,
      }),
    }).catch(() => {});
  }, [currentLessonId, sortedLessons, completedSet]);

  const handleCopyKeyCode = useCallback(async () => {
    if (!activeKeyCode) return;
    try {
      await navigator.clipboard.writeText(activeKeyCode);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = activeKeyCode;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedCode(true);
    emitToast("تم نسخ الكود ✓");
    window.setTimeout(() => setCopiedCode(false), 1600);
  }, [activeKeyCode]);

  const handleCopyNotes = useCallback(async () => {
    const trimmed = currentNote.trim();
    if (!trimmed) {
      emitToast("اكتب ملاحظة الأول عشان تنسخها");
      return;
    }
    try {
      await navigator.clipboard.writeText(trimmed);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = trimmed;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    emitToast("تم نسخ ملاحظاتك ✓");
  }, [currentNote]);

  const handleInsertTimestamp = useCallback(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const stamp = `[CH ${lessonNumPadded} · ${hh}:${mm}] `;
    const separator =
      currentNote.length > 0 && !currentNote.endsWith("\n") ? "\n" : "";
    setLessonNote(currentLessonId, `${currentNote}${separator}${stamp}`);
    window.requestAnimationFrame(() => {
      const el = notesTextareaRef.current;
      if (el) {
        el.focus();
        el.selectionStart = el.value.length;
        el.selectionEnd = el.value.length;
      }
    });
  }, [currentLessonId, currentNote, lessonNumPadded]);

  const handleTriggerUnlock = useCallback(() => {
    openUnlockModal({
      courseId: course.id,
      courseTitle: course.title,
      courseCode: course.code,
      unlockCode: course.unlock_code || "AI2026",
      price: course.price,
    });
  }, [course.id, course.title, course.code, course.unlock_code, course.price]);

  const handleQuizScoreUpdate = useCallback(() => {
    // Score is persisted in portalStore by QuizEngine
  }, []);

  /* ==================== REUSABLE CHAPTERS LIST RENDERER ==================== */
  const renderChaptersList = (onSelectItem?: () => void) => (
    <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
      {sortedLessons.map((item, idx) => {
        const done = completedSet.has(item.id);
        const locked =
          course.is_paid && !item.is_free_preview && !isUnlockedLocally;
        const active = item.id === currentLessonId;
        const itemTitle = splitBilingualTitle(item.title);
        const subEn = item.title_en ?? itemTitle.secondaryEn ?? "";
        const durationStr = item.duration_minutes
          ? `${item.duration_minutes} د`
          : "";

        const cardStyle = {
          background: active ? "var(--accent-warm-soft)" : "var(--bg-canvas)",
          borderColor: active
            ? "color-mix(in srgb, var(--accent-warm) 55%, transparent)"
            : "var(--border-soft)",
        };

        const badgeStyle = done
          ? {
              background: "var(--success-soft)",
              borderColor:
                "color-mix(in srgb, var(--success-fg) 42%, transparent)",
              color: "var(--success-fg)",
            }
          : active
            ? {
                background: "var(--accent-warm)",
                borderColor: "var(--accent-warm)",
                color: "var(--atelier-cta-fg)",
              }
            : {
                background: "var(--bg-subtle)",
                borderColor: "var(--border-soft)",
                color: "var(--text-secondary)",
              };

        const inner = (
          <>
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="font-mono-code flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-black"
                style={badgeStyle}
              >
                {done ? "✓" : String(idx + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 text-right">
                <div
                  className="truncate text-[12.5px] font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {itemTitle.primary}
                </div>
                {subEn || durationStr ? (
                  <div
                    className="font-en truncate text-[10.5px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {[subEn, durationStr].filter(Boolean).join(" · ")}
                  </div>
                ) : null}
              </div>
            </div>

            {locked ? (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-soft)",
                  color: "var(--text-muted)",
                }}
              >
                <Lock className="h-2.5 w-2.5" />
                <span>مغلق</span>
              </span>
            ) : null}
          </>
        );

        if (locked) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectItem?.();
                handleTriggerUnlock();
              }}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-right opacity-80 transition-all hover:opacity-100"
              style={cardStyle}
            >
              {inner}
            </button>
          );
        }

        return (
          <Link
            key={item.id}
            href={`/courses/${course.slug}/${item.id}`}
            onClick={onSelectItem}
            className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-right transition-all hover:border-[var(--border-strong)]"
            style={cardStyle}
          >
            {inner}
          </Link>
        );
      })}
    </div>
  );

  /* ==================== REUSABLE NOTES EDITOR PANEL ==================== */
  const renderNotesPanel = () => (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold"
          style={{
            background: "var(--success-soft)",
            color: "var(--success-fg)",
          }}
        >
          <Check className="h-3 w-3" />
          <span>حفظ تلقائي ✓</span>
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleInsertTimestamp}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold transition-colors hover:border-[var(--border-strong)]"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-soft)",
              color: "var(--text-primary)",
            }}
          >
            <Clock className="h-3 w-3" style={{ color: "var(--accent-warm)" }} />
            <span>+ طابع زمني</span>
          </button>

          <button
            type="button"
            onClick={handleCopyNotes}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold transition-colors hover:border-[var(--border-strong)]"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-soft)",
              color: "var(--text-secondary)",
            }}
          >
            <Copy className="h-3 w-3" />
            <span>نسخ</span>
          </button>
        </div>
      </div>

      <textarea
        ref={notesTextareaRef}
        value={currentNote}
        onChange={(e) => setLessonNote(currentLessonId, e.target.value)}
        placeholder="سجّل ملاحظاتك وأفكار الشرح هنا... تتحفظ تلقائياً على حسابك وتقدر ترجعلها في أي وقت."
        className="min-h-[240px] flex-1 resize-none rounded-2xl border p-3.5 text-[13px] leading-[1.85] outline-none transition-colors focus:border-[var(--border-strong)]"
        style={{
          background: "var(--bg-canvas)",
          borderColor: "var(--border-soft)",
          color: "var(--text-primary)",
        }}
      />
    </div>
  );

  /* ==================== REUSABLE COMPANION DRAWER BODY ==================== */
  const renderCompanionBody = (
    mode: CompanionMode,
    onSwitchMode: (next: CompanionMode) => void,
    onClose: () => void
  ) => (
    <div className="flex h-full min-h-0 flex-col">
      {/* Switchable Header: Notes | AI Copilot */}
      <div
        className="flex items-center justify-between gap-2 border-b p-3"
        style={{ borderColor: "var(--border-soft)" }}
      >
        <div
          className="grid flex-1 grid-cols-2 gap-1 rounded-xl border p-0.5"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-soft)",
          }}
        >
          <button
            type="button"
            onClick={() => onSwitchMode("notes")}
            className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-[11.5px] font-extrabold transition-all"
            style={
              mode === "notes"
                ? {
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                    boxShadow: "var(--shadow-pill)",
                  }
                : { color: "var(--text-muted)" }
            }
          >
            <NotebookPen className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">ملاحظات الفصل</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchMode("ai")}
            className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-[11.5px] font-extrabold transition-all"
            style={
              mode === "ai"
                ? {
                    background: "var(--accent-warm-soft)",
                    color: "var(--accent-warm-text)",
                  }
                : { color: "var(--text-muted)" }
            }
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">المساعد الذكي</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق اللوحة الجانبية"
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors hover:border-[var(--border-strong)]"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-soft)",
            color: "var(--text-secondary)",
          }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-hidden p-3">
        {mode === "notes" ? (
          renderNotesPanel()
        ) : (
          <ChapterAiAssistant
            key={currentLessonId}
            courseId={course.id}
            courseCode={course.code}
            courseTitleEn={course.title_en}
            lessonId={currentLessonId}
            lessonTitle={parsedLessonTitle.primary}
            hasStructuredSummary={Boolean(structuredSummary)}
            compact
            onGoToSummary={() => handleSelectTab("summary")}
            onTriggerUnlock={handleTriggerUnlock}
          />
        )}
      </div>
    </div>
  );

  return (
    <div
      className="relative flex min-h-screen w-full flex-1 flex-col"
      style={{ background: "var(--atelier-bg)" }}
    >
      {/* Pure GPU Sunlit Atmospheric Backdrop + Crisp Dot Matrix (Zero Blur Repaint Cost) */}
      <div aria-hidden="true" className="atelier-page-backdrop" />
      <div
        aria-hidden="true"
        className="atelier-blueprint-grid pointer-events-none fixed inset-0 z-0 opacity-85"
      />

      {/* ==================== FULL-WIDTH CONCEPT A TOPBAR ==================== */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{
          background: "var(--atelier-topbar-bg)",
          borderColor: "var(--atelier-topbar-border)",
          boxShadow: "var(--atelier-topbar-shadow)",
        }}
      >
        {/* DESKTOP TOPBAR (lg+) */}
        <div className="mx-auto hidden h-16 max-w-[1480px] items-center justify-between gap-3 px-4 lg:flex xl:px-6">
          {/* Right (RTL start): Back pill + Mono code + Course EN title */}
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/courses"
              className="group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-extrabold transition-all hover:border-[var(--border-strong)]"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-soft)",
                color: "var(--text-primary)",
              }}
              title="العودة للمواد"
            >
              <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
              <span>المواد</span>
            </Link>

            <span
              className="font-mono-code shrink-0 rounded-lg border px-2 py-1 text-[10.5px] font-black"
              style={{
                background: "var(--bg-subtle)",
                borderColor: "var(--border-soft)",
                color: "var(--accent-warm-text)",
              }}
            >
              {course.code}
            </span>

            <span
              className="font-en max-w-[145px] truncate text-[13.5px] font-black xl:max-w-[210px]"
              style={{ color: "var(--text-primary)" }}
              title={course.title_en}
            >
              {course.title_en}
            </span>
          </div>

          {/* Center: The 4 REAL Study Pillars Segmented Bar */}
          <div
            role="tablist"
            aria-label="أركان المذاكرة الأربعة"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border p-1"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-soft)",
            }}
          >
            {PILLAR_TABS.map(({ id, desktopLabel, Icon }) => {
              const isActive = !examNight && activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectTab(id)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-extrabold whitespace-nowrap transition-all xl:px-3.5"
                  style={
                    isActive
                      ? {
                          background: "var(--atelier-cta-bg)",
                          color: "var(--atelier-cta-fg)",
                          boxShadow: "var(--shadow-pill)",
                        }
                      : {
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{desktopLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Left (RTL end): Focused Study Tools Cluster */}
          <div className="flex shrink-0 items-center gap-1.5">
            <PomodoroTimer className="hidden xl:inline-flex" />

            <button
              type="button"
              onClick={() => handleToggleDesktopCompanion("notes")}
              aria-pressed={desktopCompanion === "notes"}
              title="ملاحظات الفصل"
              className="relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-extrabold transition-all hover:border-[var(--border-strong)]"
              style={
                desktopCompanion === "notes"
                  ? {
                      background: "var(--brand-soft)",
                      borderColor:
                        "color-mix(in srgb, var(--brand-primary) 42%, transparent)",
                      color: "var(--brand-soft-text)",
                    }
                  : {
                      background: "var(--bg-surface)",
                      borderColor: "var(--border-soft)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              <NotebookPen className="h-3.5 w-3.5 shrink-0" />
              <span>نوتس</span>
              {currentNote.trim().length > 0 ? (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ background: "var(--accent-warm)" }}
                />
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => handleToggleDesktopCompanion("ai")}
              aria-pressed={desktopCompanion === "ai"}
              title="المساعد الذكي للفصل"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-extrabold transition-all hover:border-[var(--border-strong)]"
              style={
                desktopCompanion === "ai"
                  ? {
                      background: "var(--accent-warm)",
                      borderColor: "var(--accent-warm)",
                      color: "var(--atelier-cta-fg)",
                    }
                  : {
                      background: "var(--accent-warm-soft)",
                      borderColor:
                        "color-mix(in srgb, var(--accent-warm) 35%, transparent)",
                      color: "var(--accent-warm-text)",
                    }
              }
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="font-en">AI</span>
            </button>

            <button
              type="button"
              onClick={() => setExamNight((prev) => !prev)}
              aria-pressed={examNight}
              title="ورقة ليلة الامتحان السريعة (5 دقائق)"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-extrabold transition-all hover:border-[var(--border-strong)]"
              style={
                examNight
                  ? {
                      background: "var(--accent-warm)",
                      borderColor: "var(--accent-warm)",
                      color: "var(--atelier-cta-fg)",
                    }
                  : {
                      background: "var(--bg-surface)",
                      borderColor: "var(--border-soft)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              <Zap
                className="h-3.5 w-3.5 shrink-0"
                style={{
                  color: examNight
                    ? "var(--atelier-cta-fg)"
                    : "var(--accent-warm)",
                }}
              />
              <span className="hidden 2xl:inline">ليلة الامتحان</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusMode((prev) => !prev)}
              aria-pressed={focusMode}
              title={focusMode ? "إظهار قائمة الفصول" : "وضع التركيز"}
              aria-label={focusMode ? "إظهار قائمة الفصول" : "وضع التركيز"}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-all hover:border-[var(--border-strong)]"
              style={
                focusMode
                  ? {
                      background: "var(--brand-soft)",
                      borderColor:
                        "color-mix(in srgb, var(--brand-primary) 42%, transparent)",
                      color: "var(--brand-soft-text)",
                    }
                  : {
                      background: "var(--bg-surface)",
                      borderColor: "var(--border-soft)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              {focusMode ? (
                <Minimize2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleTheme()}
              title="تبديل المظهر"
              aria-label="تبديل المظهر"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all hover:border-[var(--border-strong)]"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-soft)",
                color: "var(--text-primary)",
              }}
            >
              {isDark ? (
                <Sun
                  className="h-4 w-4 shrink-0"
                  style={{ color: "var(--accent-warm)" }}
                />
              ) : (
                <Moon
                  className="h-4 w-4 shrink-0"
                  style={{ color: "var(--brand-primary)" }}
                />
              )}
            </button>
          </div>
        </div>

        {/* SLIM MOBILE TOPBAR (< lg) */}
        <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between gap-2 px-3 lg:hidden">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link
              href="/courses"
              aria-label="العودة للمواد"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-soft)",
                color: "var(--text-primary)",
              }}
            >
              <ArrowRight className="h-4 w-4" />
            </Link>

            <div className="min-w-0 flex-1 leading-tight">
              <div
                className="font-mono-code truncate text-[10px] font-black tracking-wide"
                style={{ color: "var(--accent-warm)" }}
              >
                {course.code} · CH {lessonNumPadded}
              </div>
              <div
                className="truncate text-[13px] font-black"
                style={{ color: "var(--text-primary)" }}
              >
                {parsedLessonTitle.primary}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileSheet("ai")}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border px-3 text-[11.5px] font-extrabold"
              style={{
                background: "var(--accent-warm-soft)",
                borderColor:
                  "color-mix(in srgb, var(--accent-warm) 38%, transparent)",
                color: "var(--accent-warm-text)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="font-en">AI</span>
            </button>

            <button
              type="button"
              onClick={() => toggleTheme()}
              aria-label="تبديل المظهر"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-soft)",
                color: "var(--text-primary)",
              }}
            >
              {isDark ? (
                <Sun
                  className="h-4 w-4"
                  style={{ color: "var(--accent-warm)" }}
                />
              ) : (
                <Moon
                  className="h-4 w-4"
                  style={{ color: "var(--brand-primary)" }}
                />
              )}
            </button>
          </div>
        </div>

        {/* Bottom 2px Course Progress Hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full overflow-hidden"
          style={{ background: "transparent" }}
        >
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${progressPct}%`,
              background: isDark
                ? "linear-gradient(90deg, #d8b07a 0%, #6ec4a3 100%)"
                : "linear-gradient(90deg, #162847 0%, #15664b 100%)",
            }}
          />
        </div>
      </header>

      {/* ==================== WORKSPACE MAIN BODY ==================== */}
      <main className="relative z-10 mx-auto w-full max-w-[1480px] flex-1 px-2.5 py-3 pb-24 sm:px-4 sm:py-4 lg:px-6 lg:py-5 lg:pb-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          {/* RIGHT SIDEBAR: Chapters + Mini Swiss Progress Ring + Mistake Bank ONLY (Desktop lg+, hidden in Focus Mode) */}
          {!focusMode ? (
            <aside className="surface-card sapphire-rim hidden shrink-0 overflow-hidden rounded-[22px] lg:sticky lg:top-[80px] lg:flex lg:max-h-[calc(100svh-100px)] lg:w-[276px] lg:flex-col xl:w-[296px]">
              {/* Header + 38px Mini Swiss Progress Ring */}
              <div
                className="flex items-center justify-between gap-3 border-b p-4"
                style={{ borderColor: "var(--border-soft)" }}
              >
                <div className="min-w-0">
                  <div
                    className="text-[13.5px] font-black"
                    style={{ color: "var(--text-primary)" }}
                  >
                    فصول المادة
                  </div>
                  <div
                    className="mt-0.5 text-[11.5px] font-bold"
                    style={{ color: "var(--text-muted)" }}
                  >
                    أنجزت {doneCount} من {sortedLessons.length} فصول
                  </div>
                </div>
                <SwissProgressRing pct={progressPct} />
              </div>

              {/* Numbered Chapters List */}
              {renderChaptersList()}

              {/* Clean Footer: ONLY Mistake Bank Button (NO JSON backup, NO founder card) */}
              <div
                className="border-t p-3"
                style={{
                  borderColor: "var(--border-soft)",
                  background: "var(--bg-canvas)",
                }}
              >
                <button
                  type="button"
                  onClick={openMistakeBankModal}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-right transition-colors hover:border-[var(--border-strong)]"
                  style={{
                    background: "var(--bg-surface)",
                    borderColor: "var(--border-soft)",
                  }}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <BookmarkCheck
                      className="h-4 w-4 shrink-0"
                      style={{
                        color:
                          courseMistakesCount > 0
                            ? "var(--accent-warm)"
                            : "var(--brand-primary)",
                      }}
                    />
                    <span
                      className="truncate text-[12px] font-extrabold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      بنك أخطاء المادة
                    </span>
                  </span>
                  <span
                    className="font-mono-code shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-black"
                    style={{
                      background:
                        courseMistakesCount > 0
                          ? "var(--accent-warm-soft)"
                          : "var(--bg-subtle)",
                      color:
                        courseMistakesCount > 0
                          ? "var(--accent-warm-text)"
                          : "var(--text-muted)",
                    }}
                  >
                    {courseMistakesCount}
                  </span>
                </button>
              </div>
            </aside>
          ) : null}

          {/* CENTER MAIN STUDY STAGE */}
          <section className="surface-card sapphire-rim min-h-[460px] min-w-0 flex-1 space-y-4 overflow-hidden rounded-2xl p-3 sm:rounded-[22px] sm:p-5">
            {/* Compact Chapter Header Row */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="font-mono-code rounded-md px-2 py-0.5 text-[10.5px] font-black"
                    style={{
                      background: "var(--accent-warm-soft)",
                      color: "var(--accent-warm-text)",
                    }}
                  >
                    CH {lessonNumPadded}
                  </span>
                  <span
                    className="hidden sm:inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold"
                    style={{
                      background:
                        !course.is_paid || isUnlockedLocally
                          ? "var(--success-soft)"
                          : "var(--bg-subtle)",
                      color:
                        !course.is_paid || isUnlockedLocally
                          ? "var(--success-fg)"
                          : "var(--text-secondary)",
                    }}
                  >
                    {!course.is_paid
                      ? "مجاني بالكامل"
                      : isUnlockedLocally
                        ? "مشترك ومفعّل ✓"
                        : `${course.price} ج.م · الفصل الأول مجاناً`}
                  </span>
                </div>

                <h1
                  className="truncate text-[15px] font-black sm:text-[19px]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {parsedLessonTitle.primary}
                </h1>
              </div>

              {!isLockedView ? (
                <button
                  type="button"
                  onClick={handleToggleDone}
                  aria-pressed={isCurrentLessonDone}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-extrabold transition-all hover:border-[var(--border-strong)]"
                  style={
                    isCurrentLessonDone
                      ? {
                          background: "var(--success-soft)",
                          borderColor:
                            "color-mix(in srgb, var(--success-fg) 42%, transparent)",
                          color: "var(--success-fg)",
                        }
                      : {
                          background: "var(--bg-canvas)",
                          borderColor: "var(--border-soft)",
                          color: "var(--text-primary)",
                        }
                  }
                >
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {isCurrentLessonDone ? "مكتمل ✓" : "إتمام الفصل"}
                  </span>
                  <span className="sm:hidden">
                    {isCurrentLessonDone ? "تم" : "إتمام"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleTriggerUnlock}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12px] font-extrabold transition-opacity hover:opacity-92"
                  style={{
                    background: "var(--atelier-cta-bg)",
                    color: "var(--atelier-cta-fg)",
                  }}
                >
                  <CreditCard className="h-3.5 w-3.5 shrink-0" />
                  <span>اشترك الآن</span>
                </button>
              )}
            </div>

            {/* MOBILE 4-PILLAR SEGMENTED BAR (< lg ONLY — Desktop pillars live in Topbar!) */}
            <div
              role="tablist"
              aria-label="أركان المذاكرة الأربعة"
              className="grid grid-cols-4 gap-1 rounded-2xl border p-1 lg:hidden"
              style={{
                background: "var(--bg-canvas)",
                borderColor: "var(--border-soft)",
              }}
            >
              {PILLAR_TABS.map(({ id, mobileLabel, Icon }) => {
                const isActive = !examNight && activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectTab(id)}
                    className="flex min-h-[42px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10.5px] font-extrabold transition-all"
                    style={
                      isActive
                        ? {
                            background: "var(--atelier-cta-bg)",
                            color: "var(--atelier-cta-fg)",
                          }
                        : {
                            color: "var(--text-secondary)",
                          }
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{mobileLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* ==================== EXAM-NIGHT 5-MINUTE EXPRESS SHEET ==================== */}
            {examNight ? (
              <div className="space-y-5">
                <div
                  className="sapphire-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 sm:p-5"
                  style={{
                    background: isDark
                      ? "linear-gradient(135deg, #161822 0%, #101218 100%)"
                      : "linear-gradient(135deg, #162847 0%, #0e1c33 100%)",
                    borderColor: isDark
                      ? "rgba(216, 176, 122, 0.34)"
                      : "rgba(22, 40, 71, 0.35)",
                    color: "#f6f4ef",
                  }}
                >
                  <div className="min-w-0 space-y-1">
                    <div
                      className="font-mono-code inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider"
                      style={{ color: "#d8b07a" }}
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>EXAM-NIGHT EXPRESS · 5-MINUTE REVIEW</span>
                    </div>
                    <h2 className="text-base font-black sm:text-lg">
                      ورقة ليلة الامتحان السريعة ·{" "}
                      <span className="font-en">{course.title_en}</span>
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExamNight(false)}
                    className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 px-3.5 py-1.5 text-[12px] font-bold text-white transition-colors hover:bg-white/18"
                  >
                    العودة للفصل
                  </button>
                </div>

                <CheatSheetTable course={course} />

                {activeExamTip ? (
                  <div
                    className="rounded-2xl border p-4 text-[13px] font-bold leading-relaxed"
                    style={{
                      background:
                        "color-mix(in srgb, var(--accent-warm-soft) 55%, var(--bg-canvas))",
                      borderColor:
                        "color-mix(in srgb, var(--accent-warm) 35%, var(--border-soft))",
                      borderRightWidth: "3px",
                      borderRightColor: "var(--accent-warm)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {activeExamTip}
                  </div>
                ) : null}

                {hasLessonCode && activeKeyCode ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className="text-[12.5px] font-extrabold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        أهم كود للمراجعة السريعة:
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyKeyCode}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1 text-[11.5px] font-bold transition-colors hover:border-[var(--border-strong)]"
                        style={{
                          background: "var(--bg-canvas)",
                          borderColor: "var(--border-soft)",
                          color: "var(--text-primary)",
                        }}
                      >
                        {copiedCode ? (
                          <Check
                            className="h-3.5 w-3.5"
                            style={{ color: "var(--success-fg)" }}
                          />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedCode ? "تم النسخ ✓" : "نسخ الكود"}</span>
                      </button>
                    </div>
                    <pre
                      dir="ltr"
                      className="code-ltr max-w-full overflow-x-auto text-[12px] leading-relaxed"
                    >
                      {activeKeyCode}
                    </pre>
                  </div>
                ) : structuredSummary ? (
                  <ChapterSummarySheet
                    summary={structuredSummary}
                    onGoToQuiz={() => handleSelectTab("quiz")}
                  />
                ) : lesson?.summary_md ? (
                  <MarkdownViewer content={lesson.summary_md} embedded />
                ) : null}
              </div>
            ) : isLockedView ? (
              /* ==================== LOCKED PAID LESSON VIEW (ATELIER ACCESS PASS) ==================== */
              <div className="relative overflow-hidden rounded-2xl border border-[#162847]/14 bg-[linear-gradient(160deg,#fffdf9_0%,#f6f3eb_100%)] shadow-[0_14px_36px_-14px_rgba(22,40,71,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] dark:border-[#d8b07a]/22 dark:bg-[linear-gradient(160deg,#12151f_0%,#0c0e14_100%)] dark:shadow-[0_18px_44px_-16px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,245,230,0.06)]">
                {/* Top specular champagne / sapphire hairline */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-[linear-gradient(90deg,transparent_4%,rgba(194,94,51,0.52)_28%,rgba(22,40,71,0.72)_52%,rgba(21,102,75,0.42)_76%,transparent_96%)] dark:bg-[linear-gradient(90deg,transparent_4%,rgba(216,176,122,0.65)_36%,rgba(238,210,164,0.92)_50%,rgba(110,196,163,0.45)_74%,transparent_96%)]"
                />

                {/* Subtle architectural drafting grid */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-90"
                  style={{
                    backgroundImage:
                      "linear-gradient(to left, var(--atelier-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--atelier-grid) 1px, transparent 1px)",
                    backgroundSize: "36px 36px",
                    maskImage:
                      "linear-gradient(180deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.14) 100%)",
                    WebkitMaskImage:
                      "linear-gradient(180deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.14) 100%)",
                  }}
                />

                <div className="relative grid grid-cols-1 lg:grid-cols-12">
                  {/* RIGHT COLUMN (RTL START): Editorial Overview & Feature Matrix */}
                  <div className="flex flex-col justify-between gap-6 p-5 sm:p-7 lg:col-span-7 lg:p-8">
                    <div className="space-y-4">
                      {/* Editorial Eyebrow Row */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
                        <span
                          dir="ltr"
                          className="font-mono-code inline-flex items-center rounded-md border border-[#162847]/16 bg-[#162847]/[0.06] px-2 py-0.5 text-[11px] font-black tracking-wide text-[#162847] dark:border-[#d8b07a]/28 dark:bg-[#d8b07a]/10 dark:text-[#eed2a4]"
                        >
                          {course.code}
                        </span>

                        {activeLessonMeta?.title ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="text-[11px]"
                              style={{ color: "var(--text-muted)" }}
                            >
                              /
                            </span>
                            <span
                              className="max-w-[230px] truncate text-[12px] font-bold sm:max-w-[300px]"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {
                                splitBilingualTitle(activeLessonMeta.title)
                                  .primary
                              }
                            </span>
                          </>
                        ) : null}

                        <span className="ms-auto inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#c25e33] dark:text-[#d8b07a]">
                          <Lock className="h-3 w-3 shrink-0" />
                          <span>محتوى مشتركين</span>
                        </span>
                      </div>

                      {/* Headline + English Subtitle */}
                      <div className="space-y-1.5">
                        <h2
                          className="text-[21px] font-black leading-[1.35] tracking-tight sm:text-[25px]"
                          style={{ color: "var(--text-primary)" }}
                        >
                          افتح المنهج الكامل لمادة {course.title}
                        </h2>
                        {course.title_en ? (
                          <p
                            dir="ltr"
                            className="font-en text-right text-[12.5px] font-semibold tracking-wide"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {course.title_en}
                          </p>
                        ) : null}
                      </div>

                      {/* Concise 1-line human explanation */}
                      <p
                        className="max-w-xl text-[13.5px] leading-relaxed"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        هذا الفصل جزء من اشتراك الترم الكامل للمادة — افتح جميع
                        الفصول وأدوات المذاكرة مرة واحدة على حسابك.
                      </p>
                    </div>

                    {/* Minimal 2x2 Architectural Feature Grid */}
                    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[#162847]/11 bg-[#162847]/10 sm:grid-cols-2 dark:border-[#fff5e6]/10 dark:bg-[#fff5e6]/[0.07]">
                      {[
                        {
                          label: "جميع فصول وفيديوهات الشرح",
                          Icon: PlayCircle,
                        },
                        {
                          label: "الشرح التفاعلي والملخصات السريعة",
                          Icon: BookOpen,
                        },
                        {
                          label: "الكويزات الفورية وبنك الأخطاء",
                          Icon: CheckSquare,
                        },
                        {
                          label: "المساعد الذكي لكل فصل",
                          Icon: Sparkles,
                        },
                      ].map(({ label, Icon }) => (
                        <div
                          key={label}
                          className="flex items-center gap-3 bg-[#fffdf9]/95 px-3.5 py-3 dark:bg-[#12151f]/95"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-[#1e355c] dark:text-[#d8b07a]" />
                          <span
                            className="text-[12.5px] font-bold leading-snug"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* LEFT COLUMN (RTL END): Elevated Access Pass Panel */}
                  <div className="flex flex-col justify-between gap-6 border-t border-[#162847]/11 bg-[linear-gradient(180deg,rgba(246,245,241,0.78)_0%,rgba(255,253,249,0.96)_100%)] p-5 sm:p-7 lg:col-span-5 lg:border-s lg:border-t-0 lg:p-8 dark:border-[#d8b07a]/16 dark:bg-[linear-gradient(180deg,rgba(10,12,18,0.92)_0%,rgba(16,19,28,0.96)_100%)]">
                    <div className="space-y-5">
                      {/* Pass Header Row */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#162847]/10 pb-3 dark:border-[#fff5e6]/10">
                        <span
                          className="text-[12px] font-extrabold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          بطاقة الاشتراك
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono-code text-[10.5px] font-bold tracking-wider uppercase text-[#15664b] dark:text-[#6ec4a3]"
                        >
                          {sortedLessons.length > 0
                            ? `${sortedLessons.length} CHAPTERS`
                            : "FULL ACCESS"}
                        </span>
                      </div>

                      {/* Term Pricing Readout */}
                      <div className="space-y-1.5">
                        {course.price > 0 ? (
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono-code text-[38px] font-black leading-none tracking-tight tabular-nums text-[#162847] sm:text-[42px] dark:text-[#eed2a4]">
                              {course.price}
                            </span>
                            <span
                              className="text-[15px] font-extrabold"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              ج.م
                            </span>
                          </div>
                        ) : (
                          <div className="text-[22px] font-black leading-tight text-[#162847] dark:text-[#eed2a4]">
                            اشتراك الترم الكامل
                          </div>
                        )}

                        <p
                          className="text-[12.5px] font-bold"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          للترم الكامل · دفع مرة واحدة
                        </p>
                      </div>

                      {/* Payment Method Clarity */}
                      <div
                        className="rounded-xl border border-[#162847]/10 bg-white/75 px-3.5 py-2.5 text-[11.5px] font-bold leading-relaxed dark:border-[#fff5e6]/8 dark:bg-[#fff5e6]/[0.03]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        فودافون كاش ·{" "}
                        <span
                          dir="ltr"
                          className="font-en inline-block font-bold"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          InstaPay
                        </span>{" "}
                        · تفعيل سريع على حسابك
                      </div>
                    </div>

                    {/* Primary & Secondary Actions */}
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={handleTriggerUnlock}
                        className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-[13.5px] font-black transition-all hover:opacity-95 active:scale-[0.99]"
                        style={{
                          background: "var(--atelier-cta-bg)",
                          color: "var(--atelier-cta-fg)",
                          boxShadow: "var(--atelier-cta-shadow)",
                        }}
                      >
                        <CreditCard className="h-4 w-4 shrink-0" />
                        <span>اشترك الآن</span>
                      </button>

                      {firstFreeLesson &&
                      firstFreeLesson.id !== currentLessonId ? (
                        <Link
                          href={`/courses/${course.slug}/${firstFreeLesson.id}`}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-[12.5px] font-extrabold transition-colors hover:border-[var(--border-strong)]"
                          style={{
                            background: "var(--atelier-sec-bg)",
                            borderColor: "var(--border-soft)",
                            color: "var(--atelier-sec-fg)",
                          }}
                        >
                          <PlayCircle className="h-4 w-4 shrink-0" />
                          <span>معاينة الفصل المجاني أولاً</span>
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ==================== 4-PILLAR ACTIVE STUDY STAGE ==================== */
              <>
                {/* PILLAR 1: Video Player */}
                <div className={activeTab === "video" ? "space-y-4" : "hidden"}>
                  <VideoPlayer
                    key={`${currentLessonId}-${lesson?.video_id ?? "none"}`}
                    provider={lesson?.video_provider ?? "youtube"}
                    videoId={lesson?.video_id ?? null}
                    title={parsedLessonTitle.primary}
                    courseCode={course.code}
                    lessonNum={lessonNumPadded}
                    chapters={lessonChapters}
                    durationMinutes={
                      lesson?.duration_minutes ??
                      activeLessonMeta?.duration_minutes ??
                      null
                    }
                    lessonId={currentLessonId}
                    courseId={course.id}
                    isPaidCourse={course.is_paid}
                    hasProtectedVideo={Boolean(lesson?.has_protected_video)}
                    watermarkFallback={{
                      label:
                        data.currentUser?.full_name ||
                        portal.profile.name ||
                        "CS Portal Student",
                      sublabel:
                        data.currentUser?.email ||
                        `${portal.profile.dept} · Year ${portal.profile.year}`,
                    }}
                  />

                  {/* Mobile Next-Step Quiz Prompt Card (< sm) */}
                  <div
                    className="flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 sm:hidden"
                    style={{
                      background: "var(--bg-canvas)",
                      borderColor: "var(--border-soft)",
                    }}
                  >
                    <div className="min-w-0">
                      <div
                        className="text-[10.5px] font-bold"
                        style={{ color: "var(--text-muted)" }}
                      >
                        الخطوة التالية في الفصل
                      </div>
                      <div
                        className="truncate text-[12.5px] font-extrabold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        اختبر فهمك في {effectiveQuestions.length} سؤال
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectTab("quiz")}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-[11.5px] font-extrabold transition-colors"
                      style={{
                        background: "var(--accent-warm-soft)",
                        borderColor:
                          "color-mix(in srgb, var(--accent-warm) 38%, transparent)",
                        color: "var(--accent-warm-text)",
                      }}
                    >
                      <span>ابدأ الكويز ←</span>
                    </button>
                  </div>

                  {/* Desktop Calm Prev / Quiz / Next Footer (sm+) */}
                  <div
                    className="hidden items-center justify-between gap-3 border-t pt-3.5 sm:flex"
                    style={{ borderColor: "var(--border-soft)" }}
                  >
                    {prevLesson ? (
                      <Link
                        href={`/courses/${course.slug}/${prevLesson.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors hover:border-[var(--border-strong)]"
                        style={{
                          background: "var(--bg-canvas)",
                          borderColor: "var(--border-soft)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <span>→ الفصل السابق</span>
                      </Link>
                    ) : (
                      <span className="w-24" aria-hidden="true" />
                    )}

                    <button
                      type="button"
                      onClick={() => handleSelectTab("quiz")}
                      className="cursor-pointer text-[12px] font-semibold transition-colors hover:opacity-90"
                      style={{ color: "var(--text-muted)" }}
                    >
                      مستعد للاختبار؟{" "}
                      <strong style={{ color: "var(--accent-warm-text)" }}>
                        ابدأ كويز الفصل ({effectiveQuestions.length} سؤال) ←
                      </strong>
                    </button>

                    {nextLesson ? (
                      <Link
                        href={`/courses/${course.slug}/${nextLesson.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-extrabold transition-all hover:-translate-y-0.5"
                        style={{
                          background: "var(--accent-warm-soft)",
                          borderColor:
                            "color-mix(in srgb, var(--accent-warm) 40%, transparent)",
                          color: "var(--accent-warm-text)",
                        }}
                      >
                        <span>الفصل التالي ←</span>
                      </Link>
                    ) : (
                      <span className="w-24" aria-hidden="true" />
                    )}
                  </div>
                </div>

                {/* PILLAR 2: Read Chapter (ChapterInteractiveViewer / CourseInteractiveLab) */}
                <div className={activeTab === "lab" ? "space-y-5" : "hidden"}>
                  {hasOpenedLab ? (
                    <CourseInteractiveLab
                      course={course}
                      lessonId={currentLessonId}
                      interactives={interactives}
                      onGoToQuiz={() => handleSelectTab("quiz")}
                    />
                  ) : null}
                </div>

                {/* PILLAR 3: Quick Summary (Atelier Revision Dossier) */}
                <div
                  className={activeTab === "summary" ? "space-y-5" : "hidden"}
                >
                  {structuredSummary ? (
                    <ChapterSummarySheet
                      summary={structuredSummary}
                      onGoToQuiz={() => handleSelectTab("quiz")}
                    />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span
                            className="text-[11px] font-extrabold"
                            style={{ color: "var(--accent-warm)" }}
                          >
                            {hasLessonCode
                              ? "ملخص الفصل + الكود الأساسي"
                              : "ملخص سريع للمراجعة"}
                          </span>
                          <h2
                            className="mt-0.5 text-lg font-black"
                            style={{ color: "var(--text-primary)" }}
                          >
                            ملخص {parsedLessonTitle.primary}
                          </h2>
                        </div>

                        {hasLessonCode ? (
                          <button
                            type="button"
                            onClick={handleCopyKeyCode}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-[12px] font-bold transition-colors hover:border-[var(--border-strong)]"
                            style={{
                              background: "var(--bg-canvas)",
                              borderColor: "var(--border-soft)",
                              color: "var(--text-primary)",
                            }}
                          >
                            {copiedCode ? (
                              <Check
                                className="h-3.5 w-3.5"
                                style={{ color: "var(--success-fg)" }}
                              />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {copiedCode ? "تم النسخ ✓" : "نسخ الكود"}
                            </span>
                          </button>
                        ) : null}
                      </div>

                      {lesson?.summary_md ? (
                        <MarkdownViewer content={lesson.summary_md} embedded />
                      ) : null}
                    </>
                  )}

                  {/* Optional Key Code LTR Block */}
                  {hasLessonCode && activeKeyCode ? (
                    <div className="space-y-1.5">
                      <div
                        className="text-[12px] font-extrabold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        الكود الأساسي للمراجعة السريعة:
                      </div>
                      <pre
                        dir="ltr"
                        className="code-ltr max-w-full overflow-x-auto text-[12.5px] leading-relaxed"
                      >
                        {activeKeyCode}
                      </pre>
                    </div>
                  ) : null}

                  {/* Exam Tip Callout (for non-structured lessons) */}
                  {!structuredSummary && activeExamTip ? (
                    <div
                      className="rounded-xl border p-4 text-[13px] font-semibold leading-relaxed"
                      style={{
                        background:
                          "color-mix(in srgb, var(--accent-warm-soft) 50%, var(--bg-canvas))",
                        borderColor:
                          "color-mix(in srgb, var(--accent-warm) 30%, var(--border-soft))",
                        borderRightWidth: "3px",
                        borderRightColor: "var(--accent-warm)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {activeExamTip}
                    </div>
                  ) : null}

                  {/* Quick Cheat Sheet Table */}
                  {!structuredSummary &&
                  (hasLessonCode || !lesson?.summary_md) ? (
                    <div className="space-y-2 pt-2">
                      <div
                        className="flex items-center gap-1.5 text-[12px] font-extrabold"
                        style={{ color: "var(--brand-primary)" }}
                      >
                        <Table2 className="h-4 w-4 shrink-0" />
                        <span>ورقة القوانين والمقارنات السريعة</span>
                      </div>
                      <CheatSheetTable course={course} />
                    </div>
                  ) : null}

                  {/* External Resources */}
                  {safeResources.length > 0 ? (
                    <div
                      className="space-y-2.5 border-t pt-4"
                      style={{ borderColor: "var(--border-soft)" }}
                    >
                      <div
                        className="text-[12.5px] font-extrabold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        مصادر وروابط إضافية للفصل
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {safeResources.map((res, idx) => (
                          <a
                            key={`${res.url}-${idx}`}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-start justify-between gap-2.5 rounded-2xl border p-3.5 transition-all hover:border-[var(--border-strong)]"
                            style={{
                              background: "var(--bg-canvas)",
                              borderColor: "var(--border-soft)",
                            }}
                          >
                            <div className="min-w-0 space-y-1">
                              <div
                                className="truncate text-[13px] font-extrabold group-hover:underline"
                                style={{ color: "var(--brand-primary)" }}
                              >
                                {res.title}
                              </div>
                              {res.description ? (
                                <p
                                  className="text-[11.5px] leading-relaxed"
                                  style={{ color: "var(--text-secondary)" }}
                                >
                                  {res.description}
                                </p>
                              ) : null}
                            </div>
                            <ExternalLink
                              className="mt-0.5 h-4 w-4 shrink-0"
                              style={{ color: "var(--text-muted)" }}
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* PILLAR 4: Quiz Engine */}
                <div className={activeTab === "quiz" ? "space-y-5" : "hidden"}>
                  <QuizEngine
                    key={currentLessonId}
                    lessonId={currentLessonId}
                    courseId={course.id}
                    courseCode={course.code}
                    questions={effectiveQuestions}
                    bestScore={currentBestScore}
                    onScoreUpdate={handleQuizScoreUpdate}
                  />
                </div>
              </>
            )}
          </section>

          {/* LEFT COMPANION DRAWER — DOCKED ON XL+ (Side-by-Side Notes / AI Copilot) */}
          {desktopCompanion ? (
            <aside className="surface-card sapphire-rim hidden shrink-0 overflow-hidden rounded-[22px] xl:sticky xl:top-[80px] xl:flex xl:h-[calc(100svh-100px)] xl:w-[348px] xl:flex-col 2xl:w-[368px]">
              {renderCompanionBody(
                desktopCompanion,
                setDesktopCompanion,
                () => setDesktopCompanion(null)
              )}
            </aside>
          ) : null}
        </div>
      </main>

      {/* ==================== LEFT SLIDE-OVER COMPANION OVERLAY (Desktop lg only: 1024px–1279px) ==================== */}
      {desktopCompanion ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            desktopCompanion === "ai"
              ? "المساعد الذكي للفصل"
              : "ملاحظات الفصل"
          }
          className="fixed inset-0 z-[70] hidden justify-end lg:flex xl:hidden"
        >
          <div
            className="modal-backdrop fixed inset-0"
            onClick={() => setDesktopCompanion(null)}
          />
          <div
            className="relative z-10 flex h-full w-[380px] max-w-[90vw] flex-col border-s shadow-2xl"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-soft)",
            }}
          >
            {renderCompanionBody(
              desktopCompanion,
              setDesktopCompanion,
              () => setDesktopCompanion(null)
            )}
          </div>
        </div>
      ) : null}

      {/* ==================== SLEEK EDGE-TO-EDGE MOBILE STUDY BOTTOM BAR (< lg) ==================== */}
      <nav
        aria-label="شريط أدوات المذاكرة للموبايل"
        className="fixed inset-x-0 bottom-0 z-[60] [transform:translateZ(0)] border-t pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden"
        style={{
          background: "var(--atelier-dock-bg)",
          borderColor: "var(--atelier-dock-border)",
          boxShadow: "var(--atelier-dock-shadow)",
        }}
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2">
          {/* 1. الفصول (X/Y) */}
          <button
            type="button"
            onClick={() => setMobileSheet("chapters")}
            aria-expanded={mobileSheet === "chapters"}
            className="flex min-h-[44px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] font-extrabold transition-colors"
            style={{
              color:
                mobileSheet === "chapters"
                  ? "var(--accent-warm)"
                  : "var(--text-secondary)",
            }}
          >
            <ListVideo className="h-4 w-4 shrink-0" />
            <span className="max-w-full truncate">
              الفصول ({doneCount}/{sortedLessons.length})
            </span>
          </button>

          {/* 2. ليلة الامتحان */}
          <button
            type="button"
            onClick={() => setExamNight((prev) => !prev)}
            aria-pressed={examNight}
            className="flex min-h-[44px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] font-extrabold transition-colors"
            style={{
              color: examNight ? "var(--accent-warm)" : "var(--text-secondary)",
            }}
          >
            <Zap className="h-4 w-4 shrink-0" />
            <span className="max-w-full truncate">ليلة الامتحان</span>
          </button>

          {/* 3. ملاحظاتي */}
          <button
            type="button"
            onClick={() => setMobileSheet("notes")}
            aria-expanded={mobileSheet === "notes"}
            className="relative flex min-h-[44px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] font-extrabold transition-colors"
            style={{
              color:
                mobileSheet === "notes"
                  ? "var(--accent-warm)"
                  : "var(--text-secondary)",
            }}
          >
            <span className="relative inline-flex">
              <NotebookPen className="h-4 w-4 shrink-0" />
              {currentNote.trim().length > 0 ? (
                <span
                  aria-hidden="true"
                  className="-top-0.5 -end-1.5 absolute h-1.5 w-1.5 rounded-full"
                  style={{ background: "var(--accent-warm)" }}
                />
              ) : null}
            </span>
            <span className="max-w-full truncate">ملاحظاتي</span>
          </button>

          {/* 4. إتمام / اشتراك */}
          <button
            type="button"
            onClick={isLockedView ? handleTriggerUnlock : handleToggleDone}
            aria-pressed={!isLockedView && isCurrentLessonDone}
            className="flex min-h-[44px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] font-extrabold transition-colors"
            style={{
              color: isLockedView
                ? "var(--accent-warm)"
                : isCurrentLessonDone
                  ? "var(--success-fg)"
                  : "var(--text-secondary)",
            }}
          >
            {isLockedView ? (
              <CreditCard className="h-4 w-4 shrink-0" />
            ) : (
              <Check className="h-4 w-4 shrink-0" />
            )}
            <span className="max-w-full truncate">
              {isLockedView
                ? "اشتراك"
                : isCurrentLessonDone
                  ? "مكتمل ✓"
                  : "إتمام"}
            </span>
          </button>
        </div>
      </nav>

      {/* ==================== MOBILE SMOOTH BOTTOM SHEETS (< lg) ==================== */}
      {mobileSheet ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            mobileSheet === "chapters"
              ? "فصول المادة"
              : mobileSheet === "notes"
                ? "ملاحظاتي"
                : "المساعد الذكي"
          }
          className="fixed inset-0 z-[75] flex items-end lg:hidden"
        >
          <div
            className="modal-backdrop fixed inset-0"
            onClick={() => setMobileSheet(null)}
          />

          <div
            className="relative z-10 flex max-h-[85svh] w-full flex-col overflow-hidden rounded-t-[26px] border-t pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              height: mobileSheet === "ai" ? "82svh" : "auto",
            }}
          >
            {/* Drag Handle Indicator */}
            <div className="flex justify-center pt-2.5 pb-1">
              <span
                className="h-1 w-10 rounded-full"
                style={{ background: "var(--border-strong)" }}
              />
            </div>

            {mobileSheet === "chapters" ? (
              <div className="flex min-h-0 flex-1 flex-col">
                <div
                  className="flex items-center justify-between gap-3 border-b px-4 py-3"
                  style={{ borderColor: "var(--border-soft)" }}
                >
                  <div className="flex items-center gap-3">
                    <SwissProgressRing pct={progressPct} />
                    <div>
                      <div
                        className="text-[14px] font-black"
                        style={{ color: "var(--text-primary)" }}
                      >
                        فصول المادة
                      </div>
                      <div
                        className="text-[11.5px] font-bold"
                        style={{ color: "var(--text-muted)" }}
                      >
                        أنجزت {doneCount} من {sortedLessons.length} فصول
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileSheet(null)}
                    aria-label="إغلاق"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border"
                    style={{
                      background: "var(--bg-canvas)",
                      borderColor: "var(--border-soft)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {renderChaptersList(() => setMobileSheet(null))}

                <div
                  className="border-t p-3"
                  style={{
                    borderColor: "var(--border-soft)",
                    background: "var(--bg-canvas)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSheet(null);
                      openMistakeBankModal();
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-right"
                    style={{
                      background: "var(--bg-surface)",
                      borderColor: "var(--border-soft)",
                    }}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <BookmarkCheck
                        className="h-4 w-4 shrink-0"
                        style={{ color: "var(--accent-warm)" }}
                      />
                      <span
                        className="truncate text-[12.5px] font-extrabold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        بنك أخطاء المادة
                      </span>
                    </span>
                    <span
                      className="font-mono-code rounded-md px-2 py-0.5 text-[11px] font-black"
                      style={{
                        background:
                          courseMistakesCount > 0
                            ? "var(--accent-warm-soft)"
                            : "var(--bg-subtle)",
                        color:
                          courseMistakesCount > 0
                            ? "var(--accent-warm-text)"
                            : "var(--text-muted)",
                      }}
                    >
                      {courseMistakesCount}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              renderCompanionBody(
                mobileSheet === "ai" ? "ai" : "notes",
                (next) => setMobileSheet(next),
                () => setMobileSheet(null)
              )
            )}
          </div>
        </div>
      ) : null}

      <Footer variant="compact" className="relative z-10 pb-20 lg:pb-0" />
    </div>
  );
}
