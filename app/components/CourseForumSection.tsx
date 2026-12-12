"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Send,
  ShieldCheck,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import {
  CourseForumPostRecord,
  CourseInfo,
  ForumTopicTag,
  PortalUser,
  getAvatarGradient,
  getUserInitials,
  loadLocalForumUpvotes,
  toggleLocalForumUpvote,
} from "@/lib/academy-data";
import { auth } from "@/lib/firebase-client";
import {
  createForumPostInFirestore,
  createForumReplyInFirestore,
  deleteForumPostInFirestore,
  deleteForumReplyInFirestore,
  loadCourseForumPostsFromFirestore,
  loadForumRepliesFromFirestore,
  toggleForumPostLikeInFirestore,
} from "@/lib/firebase-sync";
import { useCourseForumPosts, useCourseForumReplies } from "@/lib/use-courses";

const FORUM_TAGS: ForumTopicTag[] = [
  "Savol",
  "Tajriba",
  "Maslahat",
  "Resurs",
];

const FORUM_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];

function formatRelativeDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCDate()} ${FORUM_MONTHS[d.getUTCMonth()] ?? ""}`;
}

interface CourseForumSectionProps {
  course: CourseInfo;
  user: PortalUser | null;
  isUnlocked: boolean;
}

export default function CourseForumSection({
  course,
  user,
  isUnlocked,
}: CourseForumSectionProps) {
  const posts = useCourseForumPosts(course.id);
  const allReplies = useCourseForumReplies();

  const [activeTag, setActiveTag] = useState<"all" | ForumTopicTag>("all");
  const [composerOpen, setComposerOpen] = useState(false);
  const [topicTag, setTopicTag] = useState<ForumTopicTag>("Savol");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postFeedback, setPostFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submittingReplyId, setSubmittingReplyId] = useState<string | null>(null);
  const [upvotedIds, setUpvotedIds] = useState<string[]>([]);

  useEffect(() => {
    setUpvotedIds(loadLocalForumUpvotes());
    loadCourseForumPostsFromFirestore(course.id).catch(() => {});
  }, [course.id]);

  const filteredPosts = useMemo(() => {
    if (activeTag === "all") return posts;
    return posts.filter((p) => p.topicTag === activeTag);
  }, [posts, activeTag]);

  const toggleExpandPost = (postId: string) => {
    setExpandedPostIds((prev) => {
      const nextOpen = !prev[postId];
      if (nextOpen) {
        loadForumRepliesFromFirestore(course.id, postId).catch(() => {});
      }
      return { ...prev, [postId]: nextOpen };
    });
  };

  const handleToggleUpvote = (post: CourseForumPostRecord) => {
    const res = toggleLocalForumUpvote(post.id);
    setUpvotedIds(res.upvotes);
    toggleForumPostLikeInFirestore(
      course.id,
      post.id,
      res.upvoted ? 1 : -1,
    ).catch(() => {});
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPostFeedback(null);

    if (title.trim().length < 4) {
      setPostFeedback({
        type: "error",
        text: "Mavzu sarlavhasi kamida 4 ta belgidan iborat bölişi kerak.",
      });
      return;
    }
    if (body.trim().length < 8) {
      setPostFeedback({
        type: "error",
        text: "Muhokama matnini batafsilroq yozing (kamida 8 ta belgi).",
      });
      return;
    }

    setSubmittingPost(true);
    try {
      const created = await createForumPostInFirestore({
        courseId: course.id,
        topicTag,
        title: title.trim(),
        body: body.trim(),
        user,
      });
      setTitle("");
      setBody("");
      setComposerOpen(false);
      setExpandedPostIds((prev) => ({ ...prev, [created.id]: true }));
      setPostFeedback({
        type: "success",
        text: "Mavzu kurs forumiga joylandi!",
      });
    } catch {
      setPostFeedback({
        type: "error",
        text: "Mavzuni joylaşda xatolik yuz berdi.",
      });
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleCreateReply = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!user) return;
    const draft = (replyDrafts[postId] ?? "").trim();
    if (draft.length < 2) return;

    setSubmittingReplyId(postId);
    try {
      await createForumReplyInFirestore({
        courseId: course.id,
        postId,
        body: draft,
        user,
      });
      setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
    } finally {
      setSubmittingReplyId(null);
    }
  };

  const canModifyAuthor = (authorUid: string) => {
    if (!user) return false;
    if (user.role === "instructor") return true;
    return (
      user.id === authorUid ||
      (Boolean(auth.currentUser?.uid) && auth.currentUser?.uid === authorUid)
    );
  };

  return (
    <section className="course-forum-section" id="forum" aria-label="Kurs muhokama forumi">
      <div className="forum-header-row">
        <div>
          <span className="section-kicker">
            <MessageSquare size={13} /> ÖQUVÇILAR MUHOKAMA FORUMI
          </span>
          <h2>
            {course.title} hamjamiyati ({posts.length})
          </h2>
          <p>
            Kurs böyiça tajriba almaşing, foydali maslahatlar ulaşing yoki
            boşqa öquvçilar hamda ustozdan javob oling.
          </p>
        </div>
        {user ? (
          <button
            type="button"
            className="button-primary auth-animated-btn"
            onClick={() => {
              setComposerOpen((o) => !o);
              setPostFeedback(null);
            }}
          >
            <MessageSquare size={15} />
            {composerOpen ? "Oynani yopiş" : "Yangi mavzu oçiş"}
          </button>
        ) : (
          <Link href={`/login?redirect=/courses/${course.id}`} className="button-primary">
            Mavzu oçiş uçun kiring
          </Link>
        )}
      </div>

      {composerOpen && user && (
        <form className="forum-composer-card" onSubmit={handleCreatePost} noValidate>
          <div className="forum-composer-tags">
            <span>Mavzu turi:</span>
            <div className="forum-tag-pills">
              {FORUM_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`forum-tag-btn ${topicTag === tag ? "is-active" : ""}`}
                  onClick={() => setTopicTag(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <label className="enroll-field">
            <span>Sarlavha</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan: Excel VLOOKUP formulasini qay usulda oson eslab qolsa böladi?"
              maxLength={140}
              required
            />
          </label>

          <label className="enroll-field">
            <span>Batafsil fikr yoki savol</span>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Mavzuni tuşunarli yozing — ustoz va kursdoşlar javob berişadi..."
              maxLength={2000}
              required
            />
          </label>

          {!isUnlocked && user.role !== "instructor" && (
            <small className="forum-open-hint">
              Kursga röyxatdan ötgan barça foydalanuvçilar umumiy savollar bölimida qatnaşa oladi.
            </small>
          )}

          {postFeedback && (
            <div
              className={`studio-feedback ${
                postFeedback.type === "error" ? "is-error" : "is-success"
              }`}
            >
              {postFeedback.text}
            </div>
          )}

          <div className="forum-composer-actions">
            <button
              type="submit"
              disabled={submittingPost}
              className="button-primary"
            >
              <Send size={14} />
              {submittingPost ? "Joylanmoqda..." : "Forumdagi e’lonni joylaş"}
            </button>
            <button
              type="button"
              className="header-login"
              onClick={() => setComposerOpen(false)}
            >
              Bekor qiliş
            </button>
          </div>
        </form>
      )}

      {!composerOpen && postFeedback && (
        <div
          className={`studio-feedback ${
            postFeedback.type === "error" ? "is-error" : "is-success"
          }`}
        >
          {postFeedback.text}
        </div>
      )}

      <div className="forum-filter-row" role="tablist" aria-label="Forum filtrlari">
        <button
          type="button"
          role="tab"
          aria-selected={activeTag === "all"}
          className={`forum-filter-tab ${activeTag === "all" ? "is-active" : ""}`}
          onClick={() => setActiveTag("all")}
        >
          Barçasi ({posts.length})
        </button>
        {FORUM_TAGS.map((tag) => {
          const count = posts.filter((p) => p.topicTag === tag).length;
          return (
            <button
              key={tag}
              type="button"
              role="tab"
              aria-selected={activeTag === tag}
              className={`forum-filter-tab ${activeTag === tag ? "is-active" : ""}`}
              onClick={() => setActiveTag(tag)}
            >
              {tag} ({count})
            </button>
          );
        })}
      </div>

      {filteredPosts.length === 0 ? (
        <div className="forum-empty-box">
          <MessageSquare size={26} />
          <p>
            Hozirça uşbu bölimda muhokamalar yöq. Birinçi bölib fikr yoki savol
            qoldiring!
          </p>
        </div>
      ) : (
        <div className="forum-posts-list">
          {filteredPosts.map((post) => {
            const isExpanded = Boolean(expandedPostIds[post.id]);
            const replies = allReplies.filter((r) => r.postId === post.id);
            const isUpvoted = upvotedIds.includes(post.id);
            const replyCountDisplay = Math.max(post.repliesCount, replies.length);

            return (
              <article key={post.id} className="forum-post-card">
                <div className="forum-post-top">
                  <div className="forum-author-row">
                    <span
                      className="forum-avatar"
                      style={{
                        background: getAvatarGradient(
                          post.authorAvatarTheme ?? "ocean",
                        ),
                      }}
                    >
                      {getUserInitials(post.authorName)}
                    </span>
                    <div>
                      <div className="forum-author-name-line">
                        <strong>{post.authorName}</strong>
                        {post.authorRole === "instructor" && (
                          <span className="forum-role-badge">
                            <ShieldCheck size={12} /> Ustoz
                          </span>
                        )}
                        <span className="forum-tag-pill">{post.topicTag}</span>
                      </div>
                      <small>{formatRelativeDate(post.createdAt)}</small>
                    </div>
                  </div>

                  {canModifyAuthor(post.authorUid) && (
                    <button
                      type="button"
                      className="qa-mini-btn is-danger"
                      title="Mavzuni öçiriş"
                      onClick={() => {
                        deleteForumPostInFirestore(course.id, post.id).catch(
                          () => {},
                        );
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <h3>{post.title}</h3>
                <p className="forum-post-body">{post.body}</p>

                <div className="forum-post-actions">
                  <button
                    type="button"
                    className={`forum-upvote-btn ${isUpvoted ? "is-active" : ""}`}
                    onClick={() => handleToggleUpvote(post)}
                  >
                    <ThumbsUp size={14} /> Foydali ({post.likesCount})
                  </button>

                  <button
                    type="button"
                    className="forum-replies-toggle"
                    onClick={() => toggleExpandPost(post.id)}
                  >
                    <MessageSquare size={14} />
                    <span>Javoblar ({replyCountDisplay})</span>
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>

                {isExpanded && (
                  <div className="forum-replies-panel">
                    {replies.length === 0 ? (
                      <p className="forum-replies-empty">
                        Hozirça javoblar yöq. Birinçi javobni yozing!
                      </p>
                    ) : (
                      <div className="forum-replies-list">
                        {replies.map((reply) => (
                          <div key={reply.id} className="forum-reply-item">
                            <div className="forum-reply-head">
                              <div className="forum-author-name-line">
                                <strong>{reply.authorName}</strong>
                                {reply.authorRole === "instructor" && (
                                  <span className="forum-role-badge">
                                    <ShieldCheck size={11} /> Ustoz
                                  </span>
                                )}
                                <small>{formatRelativeDate(reply.createdAt)}</small>
                              </div>
                              {canModifyAuthor(reply.authorUid) && (
                                <button
                                  type="button"
                                  className="qa-mini-btn is-danger"
                                  title="Javobni öçiriş"
                                  onClick={() => {
                                    deleteForumReplyInFirestore(
                                      course.id,
                                      post.id,
                                      reply.id,
                                    ).catch(() => {});
                                  }}
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                            <p>{reply.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {user ? (
                      <form
                        className="forum-reply-form"
                        onSubmit={(e) => handleCreateReply(e, post.id)}
                      >
                        <input
                          type="text"
                          value={replyDrafts[post.id] ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder="Javob yozing..."
                          maxLength={1200}
                        />
                        <button
                          type="submit"
                          className="button-primary"
                          disabled={
                            submittingReplyId === post.id ||
                            !(replyDrafts[post.id] ?? "").trim()
                          }
                        >
                          <Send size={13} /> Yuboriş
                        </button>
                      </form>
                    ) : (
                      <p className="forum-replies-signin">
                        Javob yoziş uçun{" "}
                        <Link href={`/login?redirect=/courses/${course.id}`}>
                          hisobingizga kiring
                        </Link>
                        .
                      </p>
                    )}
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
