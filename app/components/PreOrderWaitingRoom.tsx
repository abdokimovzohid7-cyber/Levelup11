"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Gamepad2,
  PlayCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Upload,
} from "lucide-react";
import type { CourseInfo, PortalLesson, PortalUser } from "@/lib/academy-data";

const CHECKLIST_STORAGE_KEY = "level-academy-preorder-checklist-v1";

interface PreOrderWaitingRoomProps {
  course: CourseInfo;
  activeLesson: PortalLesson;
  isUnlocked: boolean;
  user: PortalUser | null;
  hasTrialVideo: boolean;
  onWatchTrialVideo: () => void;
  onOpenCheckout: () => void;
}

interface CountdownClock {
  targetYear: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

function computeJan1Clock(): CountdownClock {
  const now = new Date();
  const targetYear =
    now.getMonth() === 0 && now.getDate() === 1
      ? now.getFullYear()
      : now.getMonth() >= 1
        ? now.getFullYear() + 1
        : now.getFullYear();
  const target = new Date(targetYear, 0, 1, 0, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) {
    return {
      targetYear,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isLive: true,
    };
  }
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  const minutes = Math.floor((diffMs % 3600000) / 60000);
  const seconds = Math.floor((diffMs % 60000) / 1000);
  return { targetYear, days, hours, minutes, seconds, isLive: false };
}

function buildPrepChecklist(course: CourseInfo) {
  return [
    {
      id: "trial",
      label: "Bepul kiruvçi sinov videosini tomoşa qiliş va format bilan tanişiş",
      shortLabel: "Sinov videosini köriş",
    },
    {
      id: "env",
      label: `${course.title} uçun kerakli dastur va işçi muhitni tayyorlab qöyiş`,
      shortLabel: "İşçi muhitni tayyorlaş",
    },
    {
      id: "schedule",
      label: "1-yanvardan haftasiga kamida 3–4 soatlik dars jadvalini belgilaş",
      shortLabel: "Haftalik dars jadvali",
    },
    {
      id: "goal",
      label: "Kurs söngida erişmoqçi bölgan amaliy natija va loyihani yozib qöyiş",
      shortLabel: "Asosiy maqsadni yoziş",
    },
  ];
}

const INITIAL_CLOCK: CountdownClock = {
  targetYear: 2027,
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
  isLive: false,
};

export default function PreOrderWaitingRoom({
  course,
  activeLesson,
  isUnlocked,
  user,
  hasTrialVideo,
  onWatchTrialVideo,
  onOpenCheckout,
}: PreOrderWaitingRoomProps) {
  const [clock, setClock] = useState<CountdownClock>(INITIAL_CLOCK);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const prepItems = useMemo(() => buildPrepChecklist(course), [course]);

  useEffect(() => {
    setClock(computeJan1Clock());
    const id = window.setInterval(() => {
      setClock(computeJan1Clock());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (!raw) {
        setCheckedIds([]);
        return;
      }
      const parsed = JSON.parse(raw) as Record<string, string[]>;
      const list = parsed?.[course.id];
      setCheckedIds(Array.isArray(list) ? list : []);
    } catch {
      setCheckedIds([]);
    }
  }, [course.id]);

  const toggleChecklistItem = (itemId: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      try {
        const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
        parsed[course.id] = next;
        window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(parsed));
      } catch {
        // Non-fatal
      }
      return next;
    });
  };

  const completedPct = Math.round((checkedIds.length / prepItems.length) * 100);

  return (
    <div className="preorder-waiting-room">
      <div className="preorder-wr-header">
        <div className="preorder-wr-status-row">
          <span className="preorder-wr-kicker">
            <CalendarClock size={14} className="course-ico-float" /> 1-YANVAR START · PRE-ORDER KUTIŞ XONASI
          </span>
          {isUnlocked && (
            <span className="preorder-wr-confirmed-tag">
              <ShieldCheck size={14} className="course-ico-shield" /> Joyingiz band qilingan · Umrbod kiriş faol
            </span>
          )}
        </div>

        <h2>
          {isUnlocked
            ? `${course.title} — 1-yanvar startiga tayyorgarlik`
            : `${activeLesson.title} — 1-yanvar kuni oçiladi`}
        </h2>

        <p className="preorder-wr-lead">
          {isUnlocked
            ? "Tabriklaymiz! Sizning umrbod kirişingiz tasdiqlangan. 1-yanvar kuni barça HD videodarslar va har bir modul söngidagi 20 talik testlar şu yerda avtomatik oçiladi."
            : "Hozir pre-order davri davom etmoqda: kursga bir marta tölov qilib joyingizni band qiling — 1-yanvar kuni barça videodarslar va testlar qayta tölovsiz oçiladi."}
        </p>
      </div>

      {/* Live Countdown */}
      {!clock.isLive && (
        <div
          className="preorder-countdown-grid is-live-clock"
          aria-label="1-yanvargaça qolgan vaqt"
        >
          <div className="preorder-countdown-cell">
            <strong key={`d-${clock.days}`} className="countdown-digit-tick tabular-nums">
              {String(clock.days).padStart(2, "0")}
            </strong>
            <span>kun</span>
          </div>
          <div className="preorder-countdown-cell">
            <strong key={`h-${clock.hours}`} className="countdown-digit-tick tabular-nums">
              {String(clock.hours).padStart(2, "0")}
            </strong>
            <span>soat</span>
          </div>
          <div className="preorder-countdown-cell">
            <strong key={`m-${clock.minutes}`} className="countdown-digit-tick tabular-nums">
              {String(clock.minutes).padStart(2, "0")}
            </strong>
            <span>daqiqa</span>
          </div>
          <div className="preorder-countdown-cell is-seconds-live">
            <strong key={`s-${clock.seconds}`} className="countdown-digit-tick is-sec tabular-nums">
              {String(clock.seconds).padStart(2, "0")}
            </strong>
            <span>soniya</span>
          </div>
        </div>
      )}

      {/* Selected lesson preview */}
      <div className="preparing-preview-summary">
        <strong>Tanlangan modul: {activeLesson.title}</strong>
        <p>{activeLesson.shortDescription}</p>
      </div>

      {/* Interactive Pre-Start Preparation Checklist for Unlocked Pre-Order Buyers */}
      {isUnlocked ? (
        <div className="preorder-checklist-panel">
          <div className="preorder-checklist-head">
            <div>
              <strong>Startgaça tayyorgarlik rejasi</strong>
              <small>
                1-yanvarni töliq tayyor qarşilaş uçun 4 ta qadamni belgilang
              </small>
            </div>
            <span className="preorder-checklist-pct">{completedPct}% tayyor</span>
          </div>
          <div className="preorder-checklist-bar" aria-hidden="true">
            <div style={{ width: `${completedPct}%` }} />
          </div>
          <div className="preorder-checklist-items">
            {prepItems.map((item) => {
              const done = checkedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`preorder-check-row${done ? " is-done" : ""}`}
                  onClick={() => toggleChecklistItem(item.id)}
                >
                  {done ? (
                    <CheckCircle2 size={17} className="preorder-check-icon is-checked-ico" />
                  ) : (
                    <Circle size={17} className="preorder-check-icon" />
                  )}
                  <span className="preorder-check-full">{item.label}</span>
                  <span className="preorder-check-short">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="preorder-earlybird-box">
          <div>
            <span>1-yanvar oldindan buyurtma narxi</span>
            <strong>{course.oneTimePrice}</strong>
            <small>Bir martalik tölov · Barça kelgusi darslar umrbod bepul</small>
          </div>
          <button
            type="button"
            className="button-primary auth-animated-btn"
            onClick={onOpenCheckout}
          >
            <ShoppingBag size={16} /> Joyni band qiliş{" "}
            <ArrowRight size={15} className="btn-icon-shift" />
          </button>
        </div>
      )}

      {/* Quick Actions while waiting */}
      <div className="preorder-wr-actions">
        {hasTrialVideo && (
          <button
            type="button"
            className="header-login preorder-wr-action-btn"
            onClick={onWatchTrialVideo}
          >
            <PlayCircle size={16} /> Bepul sinov videosini köriş
          </button>
        )}
        <Link
          href="/winter-game"
          className="header-login preorder-wr-action-btn is-game"
        >
          <Gamepad2 size={16} className="course-ico-game" />{" "}
          {isUnlocked
            ? "Yangi Yil 3D öyinini öynaş"
            : "3D öyinda -20% gaça promokod yutiş"}
        </Link>
        {user?.role === "instructor" && (
          <Link
            href={`/portal?course=${course.id}`}
            className="button-primary auth-animated-btn"
          >
            <Upload size={16} /> Ustoz panelidan dars yuklaş
          </Link>
        )}
      </div>

      {/* Course roadmap teaser */}
      {course.modules.length > 0 && (
        <div className="preorder-roadmap-box">
          <div className="preorder-roadmap-head">
            <Sparkles size={14} />
            <strong>
              1-yanvar kuni oçiladigan dastur ({course.modules.length} ta modul)
            </strong>
          </div>
          <div className="preorder-roadmap-list">
            {course.modules.slice(0, 6).map((mod, idx) => (
              <div key={mod.id} className="preorder-roadmap-item">
                <span>{String(idx + 1).padStart(2, "0")}</span>
                <div>
                  <strong>{mod.title}</strong>
                  <small>{mod.duration}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
