"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  MessageSquare,
  Reply,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  LessonCommentRecord,
  PortalLesson,
  PortalUser,
  addLocalNotification,
  getAvatarGradient,
  getUserInitials,
  loadLocalLessonComments,
  saveLocalLessonComments,
} from "@/lib/academy-data";
import { auth, isGoogleAdminEmail } from "@/lib/firebase-client";
import {
  createLessonCommentInFirestore,
  deleteLessonCommentInFirestore,
  loadLessonCommentsFromFirestore,
  pushNotificationToFirestore,
  replyToLessonCommentInFirestore,
} from "@/lib/firebase-sync";

interface LessonCommentsSectionProps {
  lesson: PortalLesson;
  user: PortalUser | null;
}

const COMMENT_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];

function formatTimeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCDate()} ${COMMENT_MONTHS[d.getUTCMonth()] ?? ""}, ${hh}:${mm}`;
}

export default function LessonCommentsSection({
  lesson,
  user,
}: LessonCommentsSectionProps) {
  const [comments, setComments] = useState<LessonCommentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const isFirebaseSignedIn = Boolean(auth.currentUser);
  const isInstructor = Boolean(
    user?.role === "instructor" || isGoogleAdminEmail(auth.currentUser?.email),
  );

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg("");
      const local = loadLocalLessonComments(lesson.id);
      if (active) setComments(local);

      try {
        const remote = await loadLessonCommentsFromFirestore(lesson.id);
        if (!active) return;
        if (remote.length > 0) {
          setComments(remote);
          const allLocal = loadLocalLessonComments().filter(
            (c) => c.lessonId !== lesson.id,
          );
          saveLocalLessonComments([...remote, ...allLocal]);
        }
      } catch {
        // Fallback to local comments silently when offline
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [lesson.id]);

  const handlePostQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = message.trim();
    if (clean.length < 2) {
      setErrorMsg("Savol yoki izohingizni yozing.");
      return;
    }
    if (!user) {
      setErrorMsg("Savol yoziş uçun avval tizimga kiring.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    try {
      let created: LessonCommentRecord;
      if (isFirebaseSignedIn) {
        created = await createLessonCommentInFirestore({
          lesson,
          message: clean,
          user,
        });
      } else {
        created = {
          id: `cmt-local-${Date.now()}`,
          lessonId: lesson.id,
          courseId: lesson.courseId,
          authorUid: user.id ?? "local-user",
          authorName: user.name,
          authorRole: user.role,
          authorAvatarTheme: user.avatarTheme,
          message: clean,
          replyText: "",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }
      const next = [created, ...comments];
      setComments(next);
      const others = loadLocalLessonComments().filter(
        (c) => c.lessonId !== lesson.id,
      );
      saveLocalLessonComments([...next, ...others]);
      setMessage("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? "Dars savolini serverga saqlaşda xatolik: ustoz darsni markaziy bazaga yuklagan bölişi kerak."
          : "Xatolik yuz berdi.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveReply = async (commentId: string) => {
    const clean = replyText.trim();
    if (clean.length < 2 || !user) return;
    const targetComment = comments.find((c) => c.id === commentId);
    setSubmitting(true);
    try {
      if (isFirebaseSignedIn) {
        await replyToLessonCommentInFirestore({
          lessonId: lesson.id,
          commentId,
          replyText: clean,
          adminName: user.name || "Ustoz",
        });
      }
      const next = comments.map((c) =>
        c.id === commentId
          ? {
              ...c,
              replyText: clean,
              repliedByName: user.name || "Ustoz",
              repliedAt: new Date().toISOString(),
            }
          : c,
      );
      setComments(next);
      const others = loadLocalLessonComments().filter(
        (c) => c.lessonId !== lesson.id,
      );
      saveLocalLessonComments([...next, ...others]);

      if (targetComment?.authorUid && targetComment.authorUid !== user.id) {
        const notifTitle = "Ustoz savolingizga javob berdi";
        const notifMsg = `“${lesson.title}” darsi böyiça: ${clean.slice(0, 120)}`;
        const notifHref = `/courses/${lesson.courseId}?lesson=${lesson.id}`;
        addLocalNotification({
          ownerUid: targetComment.authorUid,
          id: `notif-reply-${commentId}`,
          type: "reply",
          title: notifTitle,
          message: notifMsg,
          href: notifHref,
        });
        if (isFirebaseSignedIn) {
          pushNotificationToFirestore({
            ownerUid: targetComment.authorUid,
            id: `notif-reply-${commentId}`,
            type: "reply",
            title: notifTitle,
            message: notifMsg,
            href: notifHref,
          }).catch(() => {});
        }
      }

      setReplyTargetId(null);
      setReplyText("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      if (isFirebaseSignedIn) {
        await deleteLessonCommentInFirestore(lesson.id, commentId);
      }
      const next = comments.filter((c) => c.id !== commentId);
      setComments(next);
      const others = loadLocalLessonComments().filter(
        (c) => c.lessonId !== lesson.id,
      );
      saveLocalLessonComments([...next, ...others]);
    } catch {
      // Ignore delete denial
    }
  };

  return (
    <section className="lesson-qa-section" aria-label="Ustoz bilan savol-javob">
      <div className="qa-header-row">
        <div>
          <span className="section-kicker">USTOZ BILAN SAVOL-JAVOB</span>
          <h3>Dars böyiça savol va muhokamalar ({comments.length})</h3>
        </div>
        {!isFirebaseSignedIn && user && (
          <Link href="/login" className="qa-sync-chip">
            Qurilmalararo sinxron uçun Google bilan kiring
          </Link>
        )}
      </div>

      {user ? (
        <form className="qa-compose-form" onSubmit={handlePostQuestion}>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setErrorMsg("");
            }}
            placeholder="Dars mavzusi böyiça tuşunmagan joyingizni ustozdan sörang..."
            maxLength={1000}
          />
          <div className="qa-compose-actions">
            {errorMsg && <span className="qa-error-inline">{errorMsg}</span>}
            <button
              type="submit"
              className="button-primary auth-animated-btn"
              disabled={submitting}
            >
              <Send size={15} /> Savol yuboriş
            </button>
          </div>
        </form>
      ) : (
        <div className="qa-guest-note">
          <MessageSquare size={17} />
          <span>
            Ustozga savol yoziş uçun <Link href="/login">hisobingizga kiring</Link>{" "}
            yoki <Link href="/register">röyxatdan öting</Link>.
          </span>
        </div>
      )}

      {loading && comments.length === 0 ? (
        <p className="qa-empty-note">Savollar yuklanmoqda...</p>
      ) : comments.length === 0 ? (
        <p className="qa-empty-note">
          Hozirça bu darsga savol qoldirilmagan. Birinçi bölib savol bering!
        </p>
      ) : (
        <div className="qa-comments-list">
          {comments.map((item) => {
            const canDelete =
              isInstructor ||
              (auth.currentUser?.uid && item.authorUid === auth.currentUser.uid) ||
              (user?.id && item.authorUid === user.id);

            return (
              <article key={item.id} className="qa-comment-card">
                <div className="qa-comment-top">
                  <div className="qa-author-row">
                    <span
                      className="qa-avatar-dot"
                      style={{
                        background: getAvatarGradient(item.authorAvatarTheme),
                      }}
                    >
                      {getUserInitials(item.authorName)}
                    </span>
                    <div>
                      <strong>{item.authorName}</strong>
                      <small>{formatTimeLabel(item.createdAt)}</small>
                    </div>
                  </div>
                  <div className="qa-card-actions">
                    {isInstructor && (
                      <button
                        type="button"
                        className="qa-mini-btn"
                        onClick={() => {
                          setReplyTargetId(
                            replyTargetId === item.id ? null : item.id,
                          );
                          setReplyText(item.replyText || "");
                        }}
                      >
                        <Reply size={13} />{" "}
                        {item.replyText ? "Javobni tahrirlaş" : "Javob beriş"}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        className="qa-mini-btn is-danger"
                        aria-label="Savolni öçiriş"
                        onClick={() => handleDeleteComment(item.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <p className="qa-comment-text">{item.message}</p>

                {item.replyText && (
                  <div className="qa-instructor-reply">
                    <div className="qa-reply-badge">
                      <ShieldCheck size={13} />
                      <strong>{item.repliedByName || "Ustoz javobi"}</strong>
                      {item.repliedAt && (
                        <small>{formatTimeLabel(item.repliedAt)}</small>
                      )}
                    </div>
                    <p>{item.replyText}</p>
                  </div>
                )}

                {replyTargetId === item.id && isInstructor && (
                  <div className="qa-reply-box">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Öquvçiga javob yozing..."
                      maxLength={1000}
                    />
                    <div className="qa-reply-actions">
                      <button
                        type="button"
                        className="button-primary"
                        disabled={submitting}
                        onClick={() => handleSaveReply(item.id)}
                      >
                        <CheckCircle2 size={14} /> Javobni saqlaş
                      </button>
                      <button
                        type="button"
                        className="header-login"
                        onClick={() => {
                          setReplyTargetId(null);
                          setReplyText("");
                        }}
                      >
                        Bekor qiliş
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
