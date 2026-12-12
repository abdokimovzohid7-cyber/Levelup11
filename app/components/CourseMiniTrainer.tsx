"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Flame,
  Keyboard,
  Languages,
  Play,
  RotateCcw,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Wand2,
} from "lucide-react";
import { recordMiniTrainerWin } from "../../lib/level-cosmetics";
import { exportStoryCard9x16 } from "../../lib/story-card-export";
import {
  MiniTrainerChallengePayload,
  buildTelegramShareUrl,
  decodeChallengeToken,
  encodeChallengeToken,
} from "../../lib/viral-sharing";
import { dispatchLevelUpCelebration } from "./LevelUpCelebration";

type TrainerMode = "shortcuts" | "prompt" | "vocab";

export interface CourseMiniTrainerProps {
  courseId: string;
  courseTitle: string;
  userId?: string | null;
  userName?: string | null;
}

interface ShortcutQuestion {
  id: string;
  task: string;
  answer: string;
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  options: [string, string, string, string];
  tip: string;
}

const SHORTCUT_QUESTIONS: ShortcutQuestion[] = [
  {
    id: "copy",
    task: "Belgilangan matn yoki fayldan nusxa oliş",
    answer: "Ctrl + C",
    key: "c",
    ctrl: true,
    options: ["Ctrl + C", "Ctrl + V", "Ctrl + X", "Ctrl + S"],
    tip: "C — Copy (nusxa oliş)",
  },
  {
    id: "undo",
    task: "Oxirgi qilingan amalni orqaga qaytariş (bekor qiliş)",
    answer: "Ctrl + Z",
    key: "z",
    ctrl: true,
    options: ["Ctrl + Y", "Ctrl + Z", "Ctrl + A", "Ctrl + F"],
    tip: "Z — orqaga qaytariş, Y — oldinga tiklaş",
  },
  {
    id: "select-all",
    task: "Sahifadagi barça matn yoki obyektlarni birdan belgilaş",
    answer: "Ctrl + A",
    key: "a",
    ctrl: true,
    options: ["Ctrl + A", "Ctrl + B", "Ctrl + S", "Ctrl + C"],
    tip: "A — All (hammasini belgilaş)",
  },
  {
    id: "save",
    task: "Hujjat yoki kod faylini darhol saqlaş",
    answer: "Ctrl + S",
    key: "s",
    ctrl: true,
    options: ["Ctrl + F", "Ctrl + S", "Ctrl + X", "Ctrl + V"],
    tip: "S — Save (saqlaş)",
  },
  {
    id: "find",
    task: "Hujjat yoki sahifa içidan kerakli sözni qidiriş",
    answer: "Ctrl + F",
    key: "f",
    ctrl: true,
    options: ["Ctrl + B", "Ctrl + Z", "Ctrl + F", "Ctrl + A"],
    tip: "F — Find (qidiriş)",
  },
  {
    id: "cut",
    task: "Belgilangan qismni qirqib oliş (köçiriş uçun)",
    answer: "Ctrl + X",
    key: "x",
    ctrl: true,
    options: ["Ctrl + C", "Ctrl + X", "Ctrl + V", "Ctrl + Z"],
    tip: "X — qayçi şakliga öxşaydi (Cut)",
  },
  {
    id: "paste",
    task: "Xotiraga olingan matn yoki faylni joylaştiriş",
    answer: "Ctrl + V",
    key: "v",
    ctrl: true,
    options: ["Ctrl + V", "Ctrl + C", "Ctrl + B", "Ctrl + S"],
    tip: "V — Paste (joylaştiriş)",
  },
  {
    id: "bold",
    task: "Tanlangan matnni qalin (Bold) şriftga ötkaziş",
    answer: "Ctrl + B",
    key: "b",
    ctrl: true,
    options: ["Ctrl + A", "Ctrl + B", "Ctrl + F", "Ctrl + Z"],
    tip: "B — Bold (qalin yozuv)",
  },
];

interface PromptOption {
  id: string;
  label: string;
  text: string;
  score: number;
  feedback: string;
}

interface PromptScenario {
  id: string;
  title: string;
  goal: string;
  roles: PromptOption[];
  tasks: PromptOption[];
  formats: PromptOption[];
}

const PROMPT_SCENARIOS: PromptScenario[] = [
  {
    id: "career-cv",
    title: "IT Rezyume Yaxşilaş",
    goal: "AI orqali junior mutaxassis rezyumesini kuçli va aniq qilib tahrirlaş.",
    roles: [
      {
        id: "r-weak",
        label: "Oddiy yordamçi",
        text: "Sen oddiy matn yozuvçisan.",
        score: 12,
        feedback: "Rol juda umumiy — soha mutaxassisi aniqroq natija beradi.",
      },
      {
        id: "r-strong",
        label: "Senior IT HR mutaxassisi",
        text: "Sen 10 yillik tajribaga ega Senior IT HR va rekruter mutaxassisisiz.",
        score: 35,
        feedback: "Ajoyib! Aniq tajriba va kasbiy rol AI javobini keskin kuçaytiradi.",
      },
      {
        id: "r-mid",
        label: "Kopirayter",
        text: "Sen matnlar yozadigan kopiraytersan.",
        score: 22,
        feedback: "Yaxşi, lekin IT HR nuqtayi nazari bu vazifaga mosroq.",
      },
    ],
    tasks: [
      {
        id: "t-strong",
        label: "Xatolarni topiş + kuçli qayta yoziş",
        text: "Quyidagi junior dasturçi rezyumesini ATS tizimi mezonlariga köra tekşir, 5 ta zaif nuqtani körsat va har birini ölçangan natija bilan qayta yoz.",
        score: 35,
        feedback: "Zör! Vazifa bosqiçma-bosqiç va ölçanadigan qilib berildi.",
      },
      {
        id: "t-weak",
        label: "Rezyumeni tekşirib ber",
        text: "Rezyumemni körib çiq va yaxşila.",
        score: 10,
        feedback: "Vazifa juda qisqa — nima va qanday tekşirilişi körsatilmagan.",
      },
      {
        id: "t-mid",
        label: "Imlo xatolarini tuzatiş",
        text: "Rezyumedagi imlo xatolarini tuzatib, biroz çiroyliroq yozib ber.",
        score: 20,
        feedback: "Imlo muhim, lekin mazmun va natijalarni kuçaytiriş etişmaydi.",
      },
    ],
    formats: [
      {
        id: "f-mid",
        label: "Oddiy xat şaklida",
        text: "Javobni bitta uzun matn şaklida yoz.",
        score: 14,
        feedback: "Uzun matnni öqiş va amalda qöllaş qiyinroq.",
      },
      {
        id: "f-strong",
        label: "Jadval: Eski → Yangi + Ball",
        text: "Natijani jadval körinişida ber: «Eski matn | Yaxşilangan variant | Sabab», oxirida 100 ballik baho va 3 ta tezkor maslahat qöş.",
        score: 30,
        feedback: "Mukammal format! Taqqoslaş va darhol qöllaş oson.",
      },
      {
        id: "f-weak",
        label: "Formatsiz erkin javob",
        text: "Xohlagan körinişda javob yozaver.",
        score: 8,
        feedback: "Aniq format berilmasa AI tarqoq javob qaytaradi.",
      },
    ],
  },
  {
    id: "excel-automation",
    title: "Hisobot va Formula Yordamçisi",
    goal: "Sotuv jadvali uçun aniq Excel formulasi va qisqa tuşuntiriş oliş.",
    roles: [
      {
        id: "r2-strong",
        label: "Data Analitik & Excel Eksperti",
        text: "Sen korporativ hisobotlar böyiça Data Analitik va Excel/Google Sheets eksperti sifatida işlaysan.",
        score: 35,
        feedback: "Aniq rol — xatosiz formula va amaliy yondaşuv beradi.",
      },
      {
        id: "r2-weak",
        label: "Talaba",
        text: "Sen ofis dasturlarini örganayotgan talabasan.",
        score: 10,
        feedback: "Ekspert roli murakkab formulalarda xatoni kamaytiradi.",
      },
      {
        id: "r2-mid",
        label: "Ofis xodimi",
        text: "Sen ofisda jadvallar bilan işlaydigan xodimsan.",
        score: 22,
        feedback: "Yomon emas, lekin Data Analitik çuqurroq yeçim beradi.",
      },
    ],
    tasks: [
      {
        id: "t2-mid",
        label: "Formula yozib ber",
        text: "Oylik sotuvni hisoblaydigan formula yozib ber.",
        score: 18,
        feedback: "Ustun nomlari va şartlar körsatilsa formula darhol işlaydi.",
      },
      {
        id: "t2-strong",
        label: "Aniq ustunlar va şartli yiğindi",
        text: "A ustunda sana, B ustunda hudud, C ustunda summa bor. Faqat «Toşkent» hududi va 2026-yil 1-çorak böyiça umumiy sotuvni hisoblovçi SUMIFS formulasini tuz.",
        score: 35,
        feedback: "A’lo! Ustunlar va şartlar aniq berilgan.",
      },
      {
        id: "t2-weak",
        label: "Jadvalni tuzat",
        text: "Excel jadvalimda xato çiqyapti, töğrilab ber.",
        score: 10,
        feedback: "Kontekst etişmaydi — qaysi ustun va xato ekani noma’lum.",
      },
    ],
    formats: [
      {
        id: "f2-strong",
        label: "Tayyor formula + 3 qadamli izoh",
        text: "Avval nusxa olişga tayyor bitta formula kodini ber, söng har bir argumentni 3 ta qisqa bandda tuşuntir va keng tarqalgan 1 ta xatodan ogohlantir.",
        score: 30,
        feedback: "Zör tuzilma — ham tayyor formula, ham tez örganiş!",
      },
      {
        id: "f2-weak",
        label: "Faqat bitta söz bilan",
        text: "Juda qisqa javob yoz.",
        score: 10,
        feedback: "Tuşuntirişsiz formula xato berganda tuzatiş qiyin böladi.",
      },
      {
        id: "f2-mid",
        label: "Uzun nazariy maqola",
        text: "Excel tarixi va barça formulalar haqida batafsil maqola yoz.",
        score: 15,
        feedback: "Keraksiz uzunlik vaqtni oladi.",
      },
    ],
  },
];

interface VocabPair {
  id: string;
  left: string;
  right: string;
}

const ENGLISH_VOCAB_PAIRS: VocabPair[] = [
  { id: "v1", left: "Deadline", right: "Oxirgi muddat" },
  { id: "v2", left: "Feedback", right: "Fikr-mulohaza" },
  { id: "v3", left: "Workflow", right: "Iş jarayoni" },
  { id: "v4", left: "Achieve", right: "Erişmoq" },
  { id: "v5", left: "Shortcut", right: "Tezkor tugma" },
  { id: "v6", left: "Reliable", right: "Işonçli" },
];

const TRAFFIC_VOCAB_PAIRS: VocabPair[] = [
  { id: "tr1", left: "STOP belgisi", right: "Töliq töxtaş majburiy" },
  { id: "tr2", left: "Sariq çiroq", right: "Harakatni töxtatişga tayyorlaniş" },
  { id: "tr3", left: "Uzluksiz çiziq", right: "Quvib ötiş taqiqlangan" },
  { id: "tr4", left: "Piyodalar ötiş joyi", right: "Piyodaga yöl beriş şart" },
  { id: "tr5", left: "Xavfsizlik kamari", right: "Haydovçi va yölovçiga majburiy" },
  { id: "tr6", left: "Turar joy hududi", right: "Tezlik max 20 km/soat" },
];

const RIGHT_ORDER_INDICES = [2, 0, 4, 1, 5, 3];

function getDefaultModeForCourse(courseId: string): TrainerMode {
  const id = courseId.toLowerCase();
  if (id === "ai") return "prompt";
  if (id === "english" || id === "traffic") return "vocab";
  return "shortcuts";
}

export default function CourseMiniTrainer({
  courseId,
  courseTitle,
  userId,
  userName,
}: CourseMiniTrainerProps) {
  const defaultMode = useMemo(() => getDefaultModeForCourse(courseId), [courseId]);
  const [mode, setMode] = useState<TrainerMode>(defaultMode);
  const [incomingChallenge, setIncomingChallenge] =
    useState<MiniTrainerChallengePayload | null>(null);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [storyBusy, setStoryBusy] = useState(false);
  const [clientOrigin, setClientOrigin] = useState("https://level-academy.uz");

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    setClientOrigin(window.location.origin);
    const params = new URLSearchParams(window.location.search);
    const token = params.get("challenge");
    const parsed = decodeChallengeToken(token);
    if (parsed) {
      setIncomingChallenge(parsed);
      setMode(parsed.mode);
    }
  }, []);

  const buildChallengeShareData = (
    targetMode: TrainerMode,
    score: number,
    maxScore: number,
    timeSec: number,
  ) => {
    const cleanFrom = (userName ?? "").trim() || "LEVEL Öquvçisi";
    const token = encodeChallengeToken({
      fromName: cleanFrom,
      mode: targetMode,
      score,
      maxScore,
      timeSec,
      courseId,
      courseTitle,
    });
    const url = `${clientOrigin}/courses/${courseId}?challenge=${encodeURIComponent(token)}#mini-trainer`;
    const modeHeadline =
      targetMode === "shortcuts"
        ? `30 soniyada ${score}/${maxScore} ta klaviatura kombinatsiyasini topdim`
        : targetMode === "prompt"
          ? `AI Prompt konstruktorida ${score}% sifat yiğdim`
          : `${timeSec} soniyada ${score}/${maxScore} ta juftlikni topdim`;
    const text = `⚔️ 1v1 Çallenj (${courseTitle})! Men ${modeHeadline} — sen mendan öta olasanmi? Sinab kör:`;
    return {
      url,
      text,
      telegramHref: buildTelegramShareUrl(url, text),
      modeHeadline,
    };
  };

  const handleCopyChallenge = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedChallenge(true);
      window.setTimeout(() => setCopiedChallenge(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportTrainerStory = async (
    targetMode: TrainerMode,
    score: number,
    maxScore: number,
    timeSec: number,
  ) => {
    setStoryBusy(true);
    try {
      const cleanName = (userName ?? "").trim() || "LEVEL Öquvçisi";
      const initials = cleanName
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0] ?? "")
        .join("")
        .toUpperCase() || "LV";
      const headline =
        targetMode === "shortcuts"
          ? `${score}/${maxScore} Klaviatura Rekordi!`
          : targetMode === "prompt"
            ? `${score}% Mukammal AI Prompt!`
            : `${timeSec}s da 6/6 Söz Çempioni!`;
      await exportStoryCard9x16({
        theme: "trainer",
        kicker: "1V1 MINI-TRENAJYOR ÇALLENJI",
        headline,
        subheadline: `${courseTitle} — Sen mendan öta olasanmi?`,
        studentName: cleanName,
        initials,
        badgeText:
          targetMode === "prompt" ? `${score}% SIFAT` : `${score}/${maxScore} BALL`,
        stats: [
          { label: "Kurs", value: courseTitle.slice(0, 14) },
          {
            label: "Natija",
            value: targetMode === "prompt" ? `${score}%` : `${score}/${maxScore}`,
          },
          { label: "Vaqt", value: `${timeSec} soniya` },
          { label: "Rejim", value: targetMode === "shortcuts" ? "Sprint 30s" : targetMode === "prompt" ? "AI Prompt" : "Juftlik" },
        ],
        footerNote: "1v1 Çallenjni qabul qil va rekordingni qöy!",
        qrSeed: `challenge:${courseId}:${score}:${timeSec}`,
        fileName: `level-story-trainer-${courseId}.png`,
      });
    } finally {
      setStoryBusy(false);
    }
  };

  // ---------------- MODE 1: SHORTCUTS SPRINT ----------------
  const [scState, setScState] = useState<"idle" | "playing" | "finished">("idle");
  const [scIndex, setScIndex] = useState(0);
  const [scScore, setScScore] = useState(0);
  const [scStreak, setScStreak] = useState(0);
  const [scBestStreak, setScBestStreak] = useState(0);
  const [scTimeLeft, setScTimeLeft] = useState(30);
  const [scFeedback, setScFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const scWinDispatchedRef = useRef(false);

  const currentQuestion = SHORTCUT_QUESTIONS[scIndex % SHORTCUT_QUESTIONS.length];

  const startShortcuts = useCallback(() => {
    scWinDispatchedRef.current = false;
    setScIndex(0);
    setScScore(0);
    setScStreak(0);
    setScBestStreak(0);
    setScTimeLeft(30);
    setScFeedback(null);
    setScState("playing");
  }, []);

  const finishShortcuts = useCallback(
    (finalScore: number, bestStreak: number) => {
      setScState("finished");
      if (finalScore >= 5 && !scWinDispatchedRef.current) {
        scWinDispatchedRef.current = true;
        const wins = recordMiniTrainerWin(userId);
        dispatchLevelUpCelebration({
          kind: "trainer_win",
          kicker: "MINI-TRENAJYOR ĞALABASI",
          title: "Tezkor Klaviatura Ustasi!",
          subtitle: `${finalScore} ta töğri kombinatsiya · Seriya x${Math.max(1, bestStreak)} · Jami ğalaba: ${wins}`,
          badgeText: "+1 Ğalaba",
        });
      }
    },
    [userId]
  );

  useEffect(() => {
    if (scState !== "playing") return;
    if (scTimeLeft <= 0) {
      finishShortcuts(scScore, scBestStreak);
      return;
    }
    const timer = window.setTimeout(() => {
      setScTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [scState, scTimeLeft, scScore, scBestStreak, finishShortcuts]);

  const submitShortcutChoice = useCallback(
    (choice: string) => {
      if (scState !== "playing") return;
      const isCorrect = choice === currentQuestion.answer;
      if (isCorrect) {
        const nextScore = scScore + 1;
        const nextStreak = scStreak + 1;
        const nextBest = Math.max(scBestStreak, nextStreak);
        setScScore(nextScore);
        setScStreak(nextStreak);
        setScBestStreak(nextBest);
        setScFeedback({
          type: "ok",
          text: `Töğri! ${currentQuestion.answer} — ${currentQuestion.tip}`,
        });
        if (scIndex + 1 >= SHORTCUT_QUESTIONS.length) {
          finishShortcuts(nextScore, nextBest);
        } else {
          setScIndex((prev) => prev + 1);
        }
      } else {
        setScStreak(0);
        setScFeedback({
          type: "err",
          text: `Xato (${choice}). Töğrisi: ${currentQuestion.answer} — ${currentQuestion.tip}`,
        });
      }
    },
    [scState, currentQuestion, scScore, scStreak, scBestStreak, scIndex, finishShortcuts]
  );

  // Real keyboard combo support during active Shortcuts sprint
  useEffect(() => {
    if (mode !== "shortcuts" || scState !== "playing") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      const key = e.key.toLowerCase();
      if (!["c", "v", "x", "z", "a", "s", "f", "b"].includes(key)) return;
      e.preventDefault();
      submitShortcutChoice(`Ctrl + ${key.toUpperCase()}`);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, scState, submitShortcutChoice]);

  // ---------------- MODE 2: AI PROMPT CONSTRUCTOR ----------------
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = PROMPT_SCENARIOS[scenarioIdx % PROMPT_SCENARIOS.length];
  const [selectedRoleId, setSelectedRoleId] = useState(scenario.roles[0].id);
  const [selectedTaskId, setSelectedTaskId] = useState(scenario.tasks[0].id);
  const [selectedFormatId, setSelectedFormatId] = useState(scenario.formats[0].id);
  const [promptEvaluated, setPromptEvaluated] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  const selectScenario = (idx: number) => {
    const next = PROMPT_SCENARIOS[idx % PROMPT_SCENARIOS.length];
    setScenarioIdx(idx);
    setSelectedRoleId(next.roles[0].id);
    setSelectedTaskId(next.tasks[0].id);
    setSelectedFormatId(next.formats[0].id);
    setPromptEvaluated(false);
  };

  const activeRole =
    scenario.roles.find((r) => r.id === selectedRoleId) ?? scenario.roles[0];
  const activeTask =
    scenario.tasks.find((t) => t.id === selectedTaskId) ?? scenario.tasks[0];
  const activeFormat =
    scenario.formats.find((f) => f.id === selectedFormatId) ?? scenario.formats[0];

  const promptQuality = Math.min(
    100,
    activeRole.score + activeTask.score + activeFormat.score
  );
  const assembledPrompt = `${activeRole.text}\n\nVazifa: ${activeTask.text}\n\nFormat: ${activeFormat.text}`;

  const handleEvaluatePrompt = () => {
    setPromptEvaluated(true);
    if (promptQuality >= 90) {
      const wins = recordMiniTrainerWin(userId);
      dispatchLevelUpCelebration({
        kind: "trainer_win",
        kicker: "PROMPT MUHANDISI",
        title: "Mukammal AI Prompt!",
        subtitle: `Prompt sifati ${promptQuality}% · «${scenario.title}» muvaffaqiyatli yiğildi · Jami ğalaba: ${wins}`,
        badgeText: `${promptQuality}% SIFAT`,
      });
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(assembledPrompt);
      setPromptCopied(true);
      window.setTimeout(() => setPromptCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  // ---------------- MODE 3: VOCAB / RULES MATCHING ----------------
  const isTraffic = courseId.toLowerCase() === "traffic";
  const vocabPairs = isTraffic ? TRAFFIC_VOCAB_PAIRS : ENGLISH_VOCAB_PAIRS;
  const rightColumnPairs = useMemo(
    () => RIGHT_ORDER_INDICES.map((i) => vocabPairs[i]),
    [vocabPairs]
  );

  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [vocabWrongPair, setVocabWrongPair] = useState<{
    left: string;
    right: string;
  } | null>(null);
  const [vocabAttempts, setVocabAttempts] = useState(0);
  const [vocabSeconds, setVocabSeconds] = useState(0);
  const [vocabRunning, setVocabRunning] = useState(false);

  const vocabComplete = matchedIds.length === vocabPairs.length;

  useEffect(() => {
    if (mode !== "vocab" || !vocabRunning || vocabComplete) return;
    const t = window.setTimeout(() => setVocabSeconds((s) => s + 1), 1000);
    return () => window.clearTimeout(t);
  }, [mode, vocabRunning, vocabComplete, vocabSeconds]);

  const resetVocab = () => {
    setSelectedLeftId(null);
    setMatchedIds([]);
    setVocabWrongPair(null);
    setVocabAttempts(0);
    setVocabSeconds(0);
    setVocabRunning(false);
  };

  const handleRightPick = (rightId: string) => {
    if (!selectedLeftId || matchedIds.includes(rightId)) return;
    if (!vocabRunning) setVocabRunning(true);
    const nextAttempts = vocabAttempts + 1;
    setVocabAttempts(nextAttempts);

    if (selectedLeftId === rightId) {
      const nextMatched = [...matchedIds, rightId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setVocabWrongPair(null);

      if (nextMatched.length === vocabPairs.length) {
        setVocabRunning(false);
        const accuracy = Math.round((vocabPairs.length / nextAttempts) * 100);
        const wins = recordMiniTrainerWin(userId);
        dispatchLevelUpCelebration({
          kind: "trainer_win",
          kicker: "TEZKOR XOTIRA",
          title: isTraffic ? "Yöl Qoidalari Bilimdoni!" : "Söz Boyligi Çempioni!",
          subtitle: `Barça 6 juftlik ${vocabSeconds} soniyada (${accuracy}% aniqlik) topildi · Jami ğalaba: ${wins}`,
          badgeText: `${accuracy}% ANIQLIK`,
        });
      }
    } else {
      setVocabWrongPair({ left: selectedLeftId, right: rightId });
      window.setTimeout(() => {
        setVocabWrongPair(null);
      }, 650);
    }
  };

  const vocabAccuracy =
    vocabAttempts > 0
      ? Math.min(100, Math.round((matchedIds.length / vocabAttempts) * 100))
      : 100;

  return (
    <section
      className="mini-trainer-shell"
      aria-label="Kurs içi interaktiv mini-trenajyor"
    >
      <div className="mini-trainer-head">
        <div>
          <span className="mini-trainer-eyebrow">
            <Sparkles size={13} />
            AMALIY MINI-TRENAJYOR · {courseTitle}
          </span>
          <h2 className="mini-trainer-title">
            Nazariyani 30 soniyalik öyinda mustahkamlang
          </h2>
          <p className="mini-trainer-sub">
            Ğalaba qozoning va Profil dükkonida «Tezkor Usta» maxsus unvonini
            oçing!
          </p>
        </div>

        <div className="mini-trainer-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "shortcuts"}
            className={`mini-trainer-tab ${mode === "shortcuts" ? "active" : ""}`}
            onClick={() => setMode("shortcuts")}
          >
            <Keyboard size={14} />
            <span>Klaviatura</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "prompt"}
            className={`mini-trainer-tab ${mode === "prompt" ? "active" : ""}`}
            onClick={() => setMode("prompt")}
          >
            <Wand2 size={14} />
            <span>AI Prompt</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "vocab"}
            className={`mini-trainer-tab ${mode === "vocab" ? "active" : ""}`}
            onClick={() => setMode("vocab")}
          >
            <Languages size={14} />
            <span>{isTraffic ? "Qoidalar" : "Söz juftligi"}</span>
          </button>
        </div>
      </div>

      {incomingChallenge && (
        <div className="mini-challenge-banner" role="status">
          <div className="mini-challenge-banner-left">
            <span className="mini-challenge-icon">
              <Swords size={18} />
            </span>
            <div>
              <strong>
                1v1 Çallenj: {incomingChallenge.fromName} sizni bellaşuvga çorladi!
              </strong>
              <p>
                {incomingChallenge.mode === "shortcuts"
                  ? `Maqsad: ${incomingChallenge.score}/${incomingChallenge.maxScore} balldan (${incomingChallenge.timeSec}s) yuqori natija qöyiş.`
                  : incomingChallenge.mode === "prompt"
                    ? `Maqsad: ${incomingChallenge.score}% dan kuçliroq AI Prompt yiğiş.`
                    : `Maqsad: 6 juftlikni ${incomingChallenge.timeSec} soniyadan tezroq topiş.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="mini-reset-inline"
            onClick={() => setIncomingChallenge(null)}
          >
            Yopiş
          </button>
        </div>
      )}

      {/* MODE 1: KEYBOARD SHORTCUTS SPRINT */}
      {mode === "shortcuts" && (
        <div className="mini-trainer-body">
          <div className="mini-trainer-hud">
            <span className="mini-hud-chip">
              <Timer size={14} />
              <strong>{scTimeLeft}s</strong>
            </span>
            <span className="mini-hud-chip">
              <Trophy size={14} />
              <strong>
                {scScore}/{SHORTCUT_QUESTIONS.length}
              </strong>
            </span>
            <span className="mini-hud-chip streak">
              <Flame size={14} />
              <strong>x{scStreak} seriya</strong>
            </span>
          </div>

          {scState === "idle" && (
            <div className="mini-trainer-start-card">
              <p className="mini-start-desc">
                Kompyuterda tezkor işlaş uçun eng muhim 8 ta klaviatura
                kombinatsiyasini 30 soniya içida toping. Klaviatura tugmalarini
                töğridan-töğri bosişingiz yoki pastdagi tugmaçani tanlaşingiz
                mumkin.
              </p>
              <button
                type="button"
                className="btn-primary mini-trainer-cta"
                onClick={startShortcuts}
              >
                <Play size={16} />
                Sprintni boşlaş (30s)
              </button>
            </div>
          )}

          {scState === "playing" && (
            <div className="mini-sc-stage">
              <div className="mini-sc-progress-track">
                <div
                  className="mini-sc-progress-fill"
                  style={{
                    width: `${((scIndex + 1) / SHORTCUT_QUESTIONS.length) * 100}%`,
                  }}
                />
              </div>

              <div className="mini-sc-question">
                <span className="mini-sc-step">
                  Savol {scIndex + 1} / {SHORTCUT_QUESTIONS.length}
                </span>
                <h3>{currentQuestion.task}</h3>
                <span className="mini-sc-hint">
                  Klaviaturada bosiş yoki quyidan tanlaş mumkin
                </span>
              </div>

              <div className="mini-sc-options">
                {currentQuestion.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className="mini-keycap-btn"
                    onClick={() => submitShortcutChoice(opt)}
                  >
                    <kbd>{opt}</kbd>
                  </button>
                ))}
              </div>

              {scFeedback && (
                <div
                  className={`mini-feedback-bar ${scFeedback.type === "ok" ? "ok" : "err"}`}
                >
                  {scFeedback.text}
                </div>
              )}
            </div>
          )}

          {scState === "finished" && (() => {
            const elapsedSec = Math.max(1, 30 - scTimeLeft);
            const shareData = buildChallengeShareData(
              "shortcuts",
              scScore,
              SHORTCUT_QUESTIONS.length,
              elapsedSec,
            );
            const duelStatus =
              incomingChallenge && incomingChallenge.mode === "shortcuts"
                ? scScore > incomingChallenge.score ||
                  (scScore === incomingChallenge.score &&
                    elapsedSec < incomingChallenge.timeSec)
                  ? "win"
                  : scScore === incomingChallenge.score
                    ? "draw"
                    : "lose"
                : null;
            return (
              <div className="mini-trainer-result">
                {duelStatus && incomingChallenge && (
                  <div className={`mini-duel-verdict is-${duelStatus}`}>
                    <Swords size={15} />
                    <span>
                      {duelStatus === "win"
                        ? `ĞALABA! Siz ${incomingChallenge.fromName} (${incomingChallenge.score}/${incomingChallenge.maxScore}) natijasidan ötib ketdingiz!`
                        : duelStatus === "draw"
                          ? `DURANG! Siz va ${incomingChallenge.fromName} bir xil ${scScore}/${SHORTCUT_QUESTIONS.length} natija qöydingiz.`
                          : `${incomingChallenge.fromName} (${incomingChallenge.score}/${incomingChallenge.maxScore}) hozirça oldinda — yana urinib köring!`}
                    </span>
                  </div>
                )}
                <div className="mini-result-score">
                  {scScore >= 5 ? "Ajoyib natija!" : "Yana bir bor urinib köring"}
                </div>
                <p className="mini-result-sub">
                  Töğri javoblar: <strong>{scScore}/{SHORTCUT_QUESTIONS.length}</strong>{" "}
                  · Eng uzun seriya: <strong>x{scBestStreak}</strong> · Ketgan vaqt:{" "}
                  <strong>{elapsedSec}s</strong>
                </p>
                <div className="mini-result-actions-row">
                  <button
                    type="button"
                    className="btn-primary mini-trainer-cta"
                    onClick={startShortcuts}
                  >
                    <RotateCcw size={15} />
                    Qayta öynaş
                  </button>
                  <button
                    type="button"
                    className="header-login mini-viral-btn"
                    onClick={() => handleCopyChallenge(shareData.url)}
                  >
                    {copiedChallenge ? <Check size={14} /> : <Share2 size={14} />}
                    {copiedChallenge ? "Çallenj havolasi nusxalandi" : "Döstni 1v1 çallenj qiliş"}
                  </button>
                  <a
                    href={shareData.telegramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="header-login mini-viral-btn is-tg-btn"
                  >
                    <Send size={14} /> Telegramda yuboriş
                  </a>
                  <button
                    type="button"
                    className="header-login mini-viral-btn is-story-btn"
                    disabled={storyBusy}
                    onClick={() =>
                      handleExportTrainerStory(
                        "shortcuts",
                        scScore,
                        SHORTCUT_QUESTIONS.length,
                        elapsedSec,
                      )
                    }
                  >
                    <Smartphone size={14} /> {storyBusy ? "Stories..." : "Stories (9:16)"}
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* MODE 2: AI PROMPT CONSTRUCTOR */}
      {mode === "prompt" && (
        <div className="mini-trainer-body">
          <div className="mini-prompt-top">
            <div className="mini-prompt-scenarios">
              {PROMPT_SCENARIOS.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`mini-scenario-btn ${idx === scenarioIdx ? "active" : ""}`}
                  onClick={() => selectScenario(idx)}
                >
                  {idx + 1}. {sc.title}
                </button>
              ))}
            </div>
            <div className="mini-quality-meter">
              <div className="mini-quality-row">
                <span>Prompt kuçi</span>
                <strong
                  className={
                    promptQuality >= 90
                      ? "high"
                      : promptQuality >= 60
                        ? "mid"
                        : "low"
                  }
                >
                  {promptQuality}%
                </strong>
              </div>
              <div className="mini-quality-track">
                <div
                  className="mini-quality-fill"
                  style={{ width: `${promptQuality}%` }}
                />
              </div>
            </div>
          </div>

          <p className="mini-prompt-goal">
            <strong>Maqsad:</strong> {scenario.goal}
          </p>

          <div className="mini-prompt-grid">
            <div className="mini-prompt-col">
              <span className="mini-prompt-label">1. ROL (Kim sifatida?)</span>
              {scenario.roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`mini-block-choice ${selectedRoleId === r.id ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedRoleId(r.id);
                    setPromptEvaluated(false);
                  }}
                >
                  <strong>{r.label}</strong>
                  <span>{r.text}</span>
                </button>
              ))}
            </div>

            <div className="mini-prompt-col">
              <span className="mini-prompt-label">2. VAZIFA (Nima qilsin?)</span>
              {scenario.tasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`mini-block-choice ${selectedTaskId === t.id ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedTaskId(t.id);
                    setPromptEvaluated(false);
                  }}
                >
                  <strong>{t.label}</strong>
                  <span>{t.text}</span>
                </button>
              ))}
            </div>

            <div className="mini-prompt-col">
              <span className="mini-prompt-label">3. FORMAT (Qanday bersin?)</span>
              {scenario.formats.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`mini-block-choice ${selectedFormatId === f.id ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedFormatId(f.id);
                    setPromptEvaluated(false);
                  }}
                >
                  <strong>{f.label}</strong>
                  <span>{f.text}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mini-prompt-preview">
            <div className="mini-prompt-preview-head">
              <span>Tayyor yiğilgan prompt</span>
              <button
                type="button"
                className="mini-copy-btn"
                onClick={handleCopyPrompt}
              >
                {promptCopied ? <Check size={13} /> : <Copy size={13} />}
                <span>{promptCopied ? "Nusxa olindi" : "Nusxa oliş"}</span>
              </button>
            </div>
            <pre>{assembledPrompt}</pre>
          </div>

          <div className="mini-prompt-actions">
            <button
              type="button"
              className="btn-primary mini-trainer-cta"
              onClick={handleEvaluatePrompt}
            >
              <Sparkles size={15} />
              Promptni tekşiriş va baholaş
            </button>
          </div>

          {promptEvaluated && (() => {
            const shareData = buildChallengeShareData("prompt", promptQuality, 100, 30);
            return (
              <div
                className={`mini-feedback-bar ${promptQuality >= 90 ? "ok" : "err"}`}
              >
                <strong>
                  {promptQuality >= 90
                    ? `A’lo (${promptQuality}%) — Professional prompt!`
                    : `Natija: ${promptQuality}% — 90%+ ga etiş uçun bloklarni kuçaytiring:`}
                </strong>
                <ul className="mini-prompt-tips">
                  <li>Rol: {activeRole.feedback}</li>
                  <li>Vazifa: {activeTask.feedback}</li>
                  <li>Format: {activeFormat.feedback}</li>
                </ul>
                <div className="mini-result-actions-row is-compact">
                  <button
                    type="button"
                    className="header-login mini-viral-btn"
                    onClick={() => handleCopyChallenge(shareData.url)}
                  >
                    {copiedChallenge ? <Check size={14} /> : <Swords size={14} />}
                    {copiedChallenge ? "Havola nusxalandi" : "Döstga 1v1 çallenj"}
                  </button>
                  <a
                    href={shareData.telegramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="header-login mini-viral-btn is-tg-btn"
                  >
                    <Send size={14} /> Telegramda ulaşiş
                  </a>
                  <button
                    type="button"
                    className="header-login mini-viral-btn is-story-btn"
                    disabled={storyBusy}
                    onClick={() =>
                      handleExportTrainerStory("prompt", promptQuality, 100, 30)
                    }
                  >
                    <Smartphone size={14} /> Stories (9:16)
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* MODE 3: VOCABULARY / RULES MATCHING */}
      {mode === "vocab" && (
        <div className="mini-trainer-body">
          <div className="mini-trainer-hud">
            <span className="mini-hud-chip">
              <Timer size={14} />
              <strong>{vocabSeconds}s</strong>
            </span>
            <span className="mini-hud-chip">
              <Trophy size={14} />
              <strong>
                {matchedIds.length}/{vocabPairs.length} juftlik
              </strong>
            </span>
            <span className="mini-hud-chip">
              <strong>{vocabAccuracy}% aniqlik</strong>
            </span>
            <button
              type="button"
              className="mini-reset-inline"
              onClick={resetVocab}
            >
              <RotateCcw size={13} />
              <span>Yangilaş</span>
            </button>
          </div>

          <p className="mini-vocab-hint">
            Avval çap ustundan bitta atamani, söng öng ustundan uning töğri
            ma’nosini tanlang.
          </p>

          <div className="mini-vocab-board">
            <div className="mini-vocab-col">
              {vocabPairs.map((pair) => {
                const isMatched = matchedIds.includes(pair.id);
                const isSelected = selectedLeftId === pair.id;
                const isWrong = vocabWrongPair?.left === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={isMatched}
                    className={`mini-vocab-card ${isMatched ? "matched" : ""} ${isSelected ? "selected" : ""} ${isWrong ? "wrong" : ""}`}
                    onClick={() => {
                      if (!vocabRunning) setVocabRunning(true);
                      setSelectedLeftId(pair.id);
                    }}
                  >
                    <span>{pair.left}</span>
                    {isMatched && <Check size={14} />}
                  </button>
                );
              })}
            </div>

            <div className="mini-vocab-col">
              {rightColumnPairs.map((pair) => {
                const isMatched = matchedIds.includes(pair.id);
                const isWrong = vocabWrongPair?.right === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={isMatched}
                    className={`mini-vocab-card right ${isMatched ? "matched" : ""} ${isWrong ? "wrong" : ""}`}
                    onClick={() => handleRightPick(pair.id)}
                  >
                    <span>{pair.right}</span>
                    {isMatched && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          </div>

          {vocabComplete && (() => {
            const shareData = buildChallengeShareData(
              "vocab",
              vocabPairs.length,
              vocabPairs.length,
              Math.max(1, vocabSeconds),
            );
            const duelWin =
              incomingChallenge &&
              incomingChallenge.mode === "vocab" &&
              vocabSeconds <= incomingChallenge.timeSec;
            return (
              <div className="mini-feedback-bar ok">
                <strong>
                  Barakalla! Barça {vocabPairs.length} ta juftlik {vocabSeconds}{" "}
                  soniyada {vocabAccuracy}% aniqlik bilan topildi.
                  {incomingChallenge && incomingChallenge.mode === "vocab"
                    ? duelWin
                      ? ` ⚔️ Siz ${incomingChallenge.fromName} (${incomingChallenge.timeSec}s) ustidan ğalaba qozondingiz!`
                      : ` ⚔️ ${incomingChallenge.fromName} natijasi: ${incomingChallenge.timeSec}s.`
                    : ""}
                </strong>
                <div className="mini-result-actions-row is-compact">
                  <button
                    type="button"
                    className="header-login mini-viral-btn"
                    onClick={() => handleCopyChallenge(shareData.url)}
                  >
                    {copiedChallenge ? <Check size={14} /> : <Swords size={14} />}
                    {copiedChallenge ? "Havola nusxalandi" : "Döstni 1v1 çallenj qiliş"}
                  </button>
                  <a
                    href={shareData.telegramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="header-login mini-viral-btn is-tg-btn"
                  >
                    <Send size={14} /> Telegramda yuboriş
                  </a>
                  <button
                    type="button"
                    className="header-login mini-viral-btn is-story-btn"
                    disabled={storyBusy}
                    onClick={() =>
                      handleExportTrainerStory(
                        "vocab",
                        vocabPairs.length,
                        vocabPairs.length,
                        Math.max(1, vocabSeconds),
                      )
                    }
                  >
                    <Smartphone size={14} /> Stories (9:16)
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </section>
  );
}
