"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Send, ShieldCheck, Star, Trash2 } from "lucide-react";
import {
  CourseInfo,
  PortalUser,
  computeCourseRatingStats,
  deleteLocalCourseReview,
  getAvatarGradient,
  getUserInitials,
} from "@/lib/academy-data";
import { auth, isGoogleAdminEmail } from "@/lib/firebase-client";
import {
  deleteCourseReviewInFirestore,
  sanitizeFirestoreId,
  submitCourseReviewInFirestore,
  syncCourseReviewsFromFirestore,
} from "@/lib/firebase-sync";
import { useCourseReviews } from "@/lib/use-courses";

interface CourseReviewsSectionProps {
  course: CourseInfo;
  user: PortalUser | null;
  isUnlocked: boolean;
}

const REVIEW_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];

function formatReviewDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCDate()} ${REVIEW_MONTHS[d.getUTCMonth()] ?? ""}, ${d.getUTCFullYear()}`;
}

export default function CourseReviewsSection({
  course,
  user,
  isUnlocked,
}: CourseReviewsSectionProps) {
  const reviews = useCourseReviews(course.id);
  const stats = useMemo(
    () => computeCourseRatingStats(course.id, reviews),
    [course.id, reviews],
  );

  const activeUid = auth.currentUser?.uid || user?.id || "";
  const existingUserReview = useMemo(() => {
    if (!activeUid) return null;
    const expectedId = sanitizeFirestoreId(`${course.id}__${activeUid}`);
    return (
      reviews.find(
        (r) =>
          r.id === expectedId ||
          r.authorUid === activeUid ||
          (user?.id && r.authorUid === user.id),
      ) ?? null
    );
  }, [reviews, activeUid, course.id, user?.id]);

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    syncCourseReviewsFromFirestore(course.id).catch(() => {});
  }, [course.id]);

  useEffect(() => {
    if (existingUserReview) {
      setRating(existingUserReview.rating);
      setComment(existingUserReview.comment);
    } else {
      setRating(5);
      setComment("");
    }
    setFeedback(null);
  }, [existingUserReview, course.id]);

  const isAdminUser = Boolean(
    user?.role === "instructor" || isGoogleAdminEmail(auth.currentUser?.email),
  );

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setFeedback({
        type: "error",
        text: "Şarh qoldiriş uçun avval hisobingizga kiring.",
      });
      return;
    }
    const cleanComment = comment.trim();
    if (cleanComment.length < 3) {
      setFeedback({
        type: "error",
        text: "Iltimos, kamida 3 ta belgidan iborat fikr yozing.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await submitCourseReviewInFirestore({
        courseId: course.id,
        rating,
        comment: cleanComment,
        user,
        verifiedPurchase: isUnlocked,
      });
      setFeedback({
        type: "success",
        text: existingUserReview
          ? "Şarhingiz va bahoyingiz yangilandi!"
          : "Rahmat! Şarhingiz va bahoyingiz saqlandi.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Şarhni markaziy bazaga saqlaşda muammo yuz berdi. Qayta urinib köring.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    deleteLocalCourseReview(reviewId);
    if (auth.currentUser) {
      deleteCourseReviewInFirestore(reviewId).catch(() => {});
    }
    setFeedback(null);
  };

  const displayStar = hoverRating || rating;

  return (
    <section
      className="course-reviews-section"
      aria-label="Öquvçilar şarhlari va reytingi"
    >
      <div className="reviews-layout-grid">
        {/* Summary + Breakdown Card */}
        <div className="reviews-summary-card">
          <span className="section-kicker">KURSDAN TAASSUROT</span>
          <h2>Öquvçilar şarhlari va reytingi</h2>

          <div className="reviews-score-hero">
            <div className="reviews-big-score">
              <strong>{stats.count > 0 ? stats.average.toFixed(1) : "—"}</strong>
              <span>5.0 dan</span>
            </div>
            <div className="reviews-stars-summary">
              <div className="reviews-star-row" aria-label={`Örtaça reyting ${stats.average}`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={17}
                    className={
                      star <= Math.round(stats.average)
                        ? "star-filled"
                        : "star-empty"
                    }
                  />
                ))}
              </div>
              <small>
                {stats.count > 0
                  ? `${stats.count} ta öquvçi şarhi asosida`
                  : "Hali şarhlar qoldirilmagan"}
              </small>
            </div>
          </div>

          <div className="reviews-breakdown-bars">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = stats.breakdown[star];
              const pct =
                stats.count > 0 ? Math.round((count / stats.count) * 100) : 0;
              return (
                <div key={star} className="reviews-bar-row">
                  <span className="bar-star-label">
                    {star} <Star size={12} className="star-filled" />
                  </span>
                  <div className="bar-track" aria-hidden="true">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="bar-count-label">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Review Form + List */}
        <div className="reviews-content-col">
          {user ? (
            <form className="reviews-compose-card" onSubmit={handleSubmitReview}>
              <div className="reviews-compose-head">
                <div>
                  <strong>
                    {existingUserReview
                      ? "Şarhingizni tahrirlaş"
                      : "Kurs haqida fikr qoldiring"}
                  </strong>
                  <small>
                    {isUnlocked
                      ? "Sizda “Tasdiqlangan xarid” nişoni bilan çiqadi."
                      : "Kurs bilan tanişuv taassurotingizni ulaşing."}
                  </small>
                </div>
                <div
                  className="reviews-star-picker"
                  role="radiogroup"
                  aria-label="1 dan 5 gaça yulduzça tanlang"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-picker-btn ${
                        star <= displayStar ? "is-selected" : ""
                      }`}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      aria-label={`${star} yulduz`}
                      aria-pressed={rating === star}
                    >
                      <Star size={20} />
                    </button>
                  ))}
                  <span className="star-picker-score">{rating}/5</span>
                </div>
              </div>

              <textarea
                rows={3}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  setFeedback(null);
                }}
                placeholder="Dars sifati, tuşuntiriş uslubi va amaliy foydasi haqida yozing..."
                maxLength={800}
              />

              <div className="reviews-compose-foot">
                {feedback && (
                  <span
                    className={`reviews-feedback ${
                      feedback.type === "error" ? "is-error" : "is-success"
                    }`}
                  >
                    {feedback.text}
                  </span>
                )}
                <button
                  type="submit"
                  className="button-primary auth-animated-btn"
                  disabled={submitting}
                >
                  <Send size={15} />
                  {submitting
                    ? "Saqlanmoqda..."
                    : existingUserReview
                      ? "Şarhni yangilaş"
                      : "Şarhni yuboriş"}
                </button>
              </div>
            </form>
          ) : (
            <div className="reviews-guest-banner">
              <Star size={18} className="star-filled" />
              <span>
                Kursni baholaş va şarh qoldiriş uçun{" "}
                <Link href="/login">hisobingizga kiring</Link> yoki{" "}
                <Link href="/register">röyxatdan öting</Link>.
              </span>
            </div>
          )}

          <div className="reviews-list">
            {reviews.length === 0 ? (
              <div className="reviews-empty-card">
                <p>
                  Uşbu kursga birinçi bölib fikr bildiring — sizning bahoyingiz
                  boşqa öquvçilarga töğri tanlov qilişga yordam beradi.
                </p>
              </div>
            ) : (
              reviews.map((rev) => {
                const canDelete =
                  isAdminUser ||
                  (activeUid && rev.authorUid === activeUid) ||
                  (user?.id && rev.authorUid === user.id);
                return (
                  <article key={rev.id} className="review-card">
                    <div className="review-card-top">
                      <div className="review-author-info">
                        <span
                          className="qa-avatar-dot"
                          style={{
                            background: getAvatarGradient(rev.authorAvatarTheme),
                          }}
                        >
                          {getUserInitials(rev.authorName)}
                        </span>
                        <div>
                          <div className="review-author-line">
                            <strong>{rev.authorName}</strong>
                            {rev.verifiedPurchase && (
                              <span className="review-verified-badge">
                                <CheckCircle2 size={12} /> Tasdiqlangan xarid
                              </span>
                            )}
                          </div>
                          <small>{formatReviewDate(rev.updatedAt)}</small>
                        </div>
                      </div>

                      <div className="review-card-right">
                        <div
                          className="reviews-star-row"
                          aria-label={`${rev.rating} / 5 yulduz`}
                        >
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={14}
                              className={
                                star <= rev.rating ? "star-filled" : "star-empty"
                              }
                            />
                          ))}
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            className="qa-mini-btn is-danger"
                            title="Şarhni öçiriş"
                            aria-label="Şarhni öçiriş"
                            onClick={() => handleDeleteReview(rev.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="review-comment-body">{rev.comment}</p>
                    {rev.authorUid === activeUid && !auth.currentUser && (
                      <small className="review-local-hint">
                        <ShieldCheck size={12} /> Qurilmada saqlandi
                      </small>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
