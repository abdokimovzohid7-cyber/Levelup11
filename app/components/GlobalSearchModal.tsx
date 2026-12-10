"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Layers,
  PlayCircle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { computeBundlePricing } from "@/lib/academy-data";
import {
  useAcademyCourses,
  useCourseBundles,
  usePortalLessons,
} from "@/lib/use-courses";

export const OPEN_GLOBAL_SEARCH_EVENT = "level-academy-open-search";

export function dispatchOpenGlobalSearch(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_GLOBAL_SEARCH_EVENT));
}

interface SearchHit {
  key: string;
  kind: "course" | "lesson" | "bundle";
  title: string;
  subtitle: string;
  meta: string;
  href: string;
}

export default function GlobalSearchModal() {
  const router = useRouter();
  const courses = useAcademyCourses();
  const lessons = usePortalLessons();
  const bundles = useCourseBundles();

  const [isOpen, setIsOpen] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true);
      setQueryText("");
      setActiveIndex(0);
    };

    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => {
          if (!prev) {
            setQueryText("");
            setActiveIndex(0);
          }
          return !prev;
        });
      }
    };

    window.addEventListener(OPEN_GLOBAL_SEARCH_EVENT, handleOpen);
    window.addEventListener("keydown", handleGlobalKey);
    return () => {
      window.removeEventListener(OPEN_GLOBAL_SEARCH_EVENT, handleOpen);
      window.removeEventListener("keydown", handleGlobalKey);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const courseById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses],
  );

  const hits = useMemo<SearchHit[]>(() => {
    const q = queryText.trim().toLowerCase();
    const list: SearchHit[] = [];

    if (!q) {
      courses.slice(0, 4).forEach((course) => {
        list.push({
          key: `course-${course.id}`,
          kind: "course",
          title: course.title,
          subtitle: course.description,
          meta: `${course.number} · ${course.oneTimePrice}`,
          href: `/courses/${course.id}`,
        });
      });
      bundles
        .filter((b) => b.active)
        .slice(0, 2)
        .forEach((bundle) => {
          const pricing = computeBundlePricing(bundle, courses);
          list.push({
            key: `bundle-${bundle.id}`,
            kind: "bundle",
            title: bundle.title,
            subtitle: pricing.includedCourses.map((c) => c.title).join(" + "),
            meta: `${bundle.badge} · ${pricing.finalText}`,
            href: "/#bundles",
          });
        });
      return list;
    }

    bundles
      .filter((b) => b.active)
      .forEach((bundle) => {
        const pricing = computeBundlePricing(bundle, courses);
        const joinedNames = pricing.includedCourses
          .map((c) => c.title)
          .join(" ");
        const haystack = `${bundle.title} ${bundle.subtitle} ${bundle.badge} ${joinedNames}`.toLowerCase();
        if (haystack.includes(q)) {
          list.push({
            key: `bundle-${bundle.id}`,
            kind: "bundle",
            title: bundle.title,
            subtitle: pricing.includedCourses.map((c) => c.title).join(" + "),
            meta: `PAKET · ${pricing.finalText}`,
            href: "/#bundles",
          });
        }
      });

    courses.forEach((course) => {
      const haystack = `${course.number} ${course.title} ${course.tag} ${course.description} ${course.level}`.toLowerCase();
      if (haystack.includes(q)) {
        list.push({
          key: `course-${course.id}`,
          kind: "course",
          title: course.title,
          subtitle: course.description,
          meta: `KURS ${course.number} · ${course.oneTimePrice}`,
          href: `/courses/${course.id}`,
        });
      }
    });

    const matchedLessons = lessons
      .filter((lesson) => {
        const cTitle = courseById.get(lesson.courseId)?.title ?? "";
        const haystack = `${lesson.title} ${lesson.shortDescription} ${cTitle}`.toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (a.status === b.status) return a.moduleNumber - b.moduleNumber;
        return a.status === "ready" ? -1 : 1;
      })
      .slice(0, 12);

    matchedLessons.forEach((lesson) => {
      const cTitle = courseById.get(lesson.courseId)?.title ?? lesson.courseId;
      list.push({
        key: `lesson-${lesson.id}`,
        kind: "lesson",
        title: lesson.title,
        subtitle: `${cTitle} · ${String(lesson.moduleNumber).padStart(2, "0")}-dars`,
        meta: lesson.status === "ready" ? "YUKLANGAN" : "TAYYORLANMOQDA",
        href: `/courses/${lesson.courseId}?lesson=${encodeURIComponent(lesson.id)}`,
      });
    });

    return list.slice(0, 18);
  }, [queryText, courses, lessons, bundles, courseById]);

  useEffect(() => {
    setActiveIndex(0);
  }, [queryText]);

  const navigateToHit = (hit: SearchHit) => {
    setIsOpen(false);
    router.push(hit.href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (hits.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % hits.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + hits.length) % hits.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = hits[activeIndex] ?? hits[0];
      if (target) navigateToHit(target);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="academy-modal-backdrop global-search-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsOpen(false);
      }}
    >
      <div
        className="global-search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Platforma böylab tezkor qidiruv"
      >
        <div className="global-search-input-row">
          <Search size={18} className="global-search-icon" />
          <input
            ref={inputRef}
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Kurs, dars mavzusi yoki çegirmali paket qidiriş..."
            aria-label="Qidiruv matni"
          />
          {queryText && (
            <button
              type="button"
              className="global-search-clear"
              onClick={() => setQueryText("")}
              aria-label="Tozalaş"
            >
              <X size={15} />
            </button>
          )}
          <button
            type="button"
            className="global-search-esc-btn"
            onClick={() => setIsOpen(false)}
          >
            ESC
          </button>
        </div>

        <div className="global-search-results" role="listbox">
          <div className="global-search-section-label">
            <Sparkles size={13} />
            <span>
              {queryText.trim()
                ? `${hits.length} ta natija topildi`
                : "Tavsiya etilgan yönalişlar va paketlar"}
            </span>
          </div>

          {hits.length === 0 ? (
            <div className="global-search-empty">
              <Search size={24} />
              <strong>Heç narsa topilmadi</strong>
              <p>
                “{queryText}” böyiça kurs, dars yoki paket topilmadi. Boşqa
                kalit söz bilan urinib köring.
              </p>
            </div>
          ) : (
            <div className="global-search-list">
              {hits.map((hit, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={hit.key}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={`global-search-item ${isActive ? "is-active" : ""}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => navigateToHit(hit)}
                  >
                    <span className={`global-search-kind is-${hit.kind}`}>
                      {hit.kind === "course" ? (
                        <BookOpen size={15} />
                      ) : hit.kind === "bundle" ? (
                        <Layers size={15} />
                      ) : (
                        <PlayCircle size={15} />
                      )}
                    </span>
                    <span className="global-search-item-body">
                      <strong>{hit.title}</strong>
                      <small>{hit.subtitle}</small>
                    </span>
                    <span className="global-search-item-meta">{hit.meta}</span>
                    <ArrowRight size={14} className="global-search-arrow" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="global-search-foot">
          <span>↑ ↓ Tanlaş</span>
          <span>↵ Oçiş</span>
          <span>Ctrl + K Qidiruv</span>
        </div>
      </div>
    </div>
  );
}
