"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  Crown,
  Gift,
  Plus,
  Send,
  Shield,
  Sparkles,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import {
  PortalUser,
  REFERRAL_BONUS_SOM,
  REFERRAL_DISCOUNT_PERCENT,
  formatSom,
  getAvatarGradient,
  getUserInitials,
} from "@/lib/academy-data";
import { useReferrals } from "@/lib/use-courses";
import {
  AcademySquad,
  SQUADS_CHANGED_EVENT,
  SQUAD_EMBLEMS,
  buildTelegramBotRefUrl,
  buildTelegramShareUrl,
  computeSquadTotalXp,
  createLocalSquad,
  decodeSquadInviteToken,
  encodeSquadInviteToken,
  joinLocalSquad,
  loadLocalSquads,
} from "@/lib/viral-sharing";
import { dispatchLevelUpCelebration } from "@/app/components/LevelUpCelebration";

interface ViralLeaderboardSectionsProps {
  activeTab: "squads" | "referrals";
  user: PortalUser | null;
  myXp: number;
}

export default function ViralLeaderboardSections({
  activeTab,
  user,
  myXp,
}: ViralLeaderboardSectionsProps) {
  const referrals = useReferrals();
  const [squads, setSquads] = useState<AcademySquad[]>([]);
  const [newSquadName, setNewSquadName] = useState("");
  const [newSquadEmblem, setNewSquadEmblem] = useState(SQUAD_EMBLEMS[0]);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [squadFeedback, setSquadFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [copiedSquadCode, setCopiedSquadCode] = useState<string | null>(null);
  const [pendingInviteSquad, setPendingInviteSquad] =
    useState<AcademySquad | null>(null);
  const [clientOrigin, setClientOrigin] = useState("https://level-academy.uz");

  useEffect(() => {
    const sync = () => setSquads(loadLocalSquads());
    sync();
    window.addEventListener(SQUADS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SQUADS_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    setClientOrigin(window.location.origin);
    const sp = new URLSearchParams(window.location.search);
    const joinToken = sp.get("joinSquad");
    const decoded = decodeSquadInviteToken(joinToken);
    if (decoded) {
      setPendingInviteSquad(decoded);
    }
  }, []);

  const currentUid = user?.id || "guest-player";
  const currentName = user?.name || "Mehmon Öquvçi";

  const mySquad = useMemo(
    () =>
      squads.find((s) => s.members.some((m) => m.uid === currentUid)) ?? null,
    [squads, currentUid],
  );

  const rankedSquads = useMemo(() => {
    return [...squads]
      .map((sq) => ({ squad: sq, score: computeSquadTotalXp(sq) }))
      .sort((a, b) => b.score.totalXp - a.score.totalXp);
  }, [squads]);

  const rankedReferrers = useMemo(() => {
    return [...referrals]
      .filter((r) => r.ownerName && r.code)
      .sort(
        (a, b) =>
          b.usageCount - a.usageCount ||
          b.bonusBalanceSom - a.bonusBalanceSom,
      )
      .slice(0, 20);
  }, [referrals]);

  const myReferral = useMemo(() => {
    if (!user) return null;
    return (
      referrals.find(
        (r) =>
          r.ownerUid === user.id ||
          (user.referralCode && r.code === user.referralCode),
      ) ?? null
    );
  }, [referrals, user]);

  const handleCreateSquad = (e: React.FormEvent) => {
    e.preventDefault();
    setSquadFeedback(null);
    const clean = newSquadName.trim();
    if (clean.length < 2) {
      setSquadFeedback({
        type: "err",
        text: "Jamoa nomini kamida 2 ta harf bilan kiriting.",
      });
      return;
    }
    const created = createLocalSquad({
      name: clean,
      emblem: newSquadEmblem,
      leaderUid: currentUid,
      leaderName: currentName,
      leaderXp: myXp,
    });
    setNewSquadName("");
    setSquadFeedback({
      type: "ok",
      text: `«${created.emblem} ${created.name}» jamoasi tuzildi! Kod: ${created.code}. Endi 2–4 nafar döstingizni taklif qiling.`,
    });
    dispatchLevelUpCelebration({
      kind: "level_up",
      kicker: "YANGI JAMOA TUZILDI",
      title: `${created.emblem} ${created.name}`,
      subtitle:
        "3 nafar a’zo yiğilganda haftalik XP’ga +15%, 5 nafar bölsa +25% klan bonusi qöşiladi!",
      badgeText: created.code,
    });
  };

  const handleJoinSquadObject = (target: AcademySquad) => {
    setSquadFeedback(null);
    const res = joinLocalSquad({
      squad: target,
      userUid: currentUid,
      userName: currentName,
      userXp: myXp,
    });
    if (!res.ok) {
      setSquadFeedback({ type: "err", text: res.error || "Qöşilib bölmadi." });
      return;
    }
    setPendingInviteSquad(null);
    setSquadFeedback({
      type: "ok",
      text: `Tabriklaymiz! Siz «${target.emblem} ${target.name}» jamoasiga qöşildingiz!`,
    });
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCodeInput.trim().toUpperCase();
    if (clean.length < 4) {
      setSquadFeedback({ type: "err", text: "Jamoa kodini kiriting (masalan: SQ-LVL123)." });
      return;
    }
    const found = squads.find((s) => s.code.toUpperCase() === clean);
    if (!found) {
      setSquadFeedback({
        type: "err",
        text: "Bu kod böyiça jamoa topilmadi. Döstingizdan Telegram taklif havolasini sörang.",
      });
      return;
    }
    handleJoinSquadObject(found);
    setJoinCodeInput("");
  };

  const buildSquadInviteShare = (sq: AcademySquad) => {
    const token = encodeSquadInviteToken(sq);
    const url = `${clientOrigin}/leaderboard?tab=squads&joinSquad=${encodeURIComponent(token)}`;
    const text = `${sq.emblem} Men LEVEL Academy’da «${sq.name}» (Kod: ${sq.code}) jamoasini tuzdim! Kel birga haftalik XP yiğib TOP-1 bölamiz (+25% jamoa bonusi):`;
    return {
      url,
      telegramHref: buildTelegramShareUrl(url, text),
    };
  };

  if (activeTab === "squads") {
    return (
      <section className="viral-lb-section" aria-label="Haftalik Jamoalar va Klanlar reytingi">
        {pendingInviteSquad && (
          <div className="squad-invite-receive-card" role="status">
            <div>
              <span className="section-kicker">
                <UserPlus size={13} /> JAMOA TAKLIFI KELDI
              </span>
              <h3>
                {pendingInviteSquad.emblem} {pendingInviteSquad.name} jamoasiga qöşiling!
              </h3>
              <p>
                Sardor: <strong>{pendingInviteSquad.leaderName}</strong> · Hozirça{" "}
                <strong>{pendingInviteSquad.members.length}/5 nafar</strong> a’zo bor.
              </p>
            </div>
            <div className="squad-invite-receive-actions">
              <button
                type="button"
                className="button-primary"
                onClick={() => handleJoinSquadObject(pendingInviteSquad)}
              >
                <UserPlus size={15} /> Jamoaga qöşiliş
              </button>
              <button
                type="button"
                className="header-login"
                onClick={() => setPendingInviteSquad(null)}
              >
                Keyinroq
              </button>
            </div>
          </div>
        )}

        {squadFeedback && (
          <div
            className={`viral-lb-feedback ${squadFeedback.type === "ok" ? "is-ok" : "is-err"}`}
            role="status"
          >
            {squadFeedback.text}
          </div>
        )}

        <div className="squad-workspace-grid">
          {mySquad ? (() => {
            const score = computeSquadTotalXp(mySquad);
            const share = buildSquadInviteShare(mySquad);
            return (
              <div className="my-squad-card">
                <div className="my-squad-head">
                  <div className="my-squad-emblem">{mySquad.emblem}</div>
                  <div>
                    <span className="section-kicker">MENING JAMOAM (KLAN)</span>
                    <h3>{mySquad.name}</h3>
                    <small>
                      Kod: <code>{mySquad.code}</code> · {mySquad.members.length}/5 a’zo ·{" "}
                      {score.bonusMultiplier > 1
                        ? `+${Math.round((score.bonusMultiplier - 1) * 100)}% jamoa XP bonusi faol!`
                        : `Yana ${Math.max(0, 3 - mySquad.members.length)} döst → +15% XP bonus`}
                    </small>
                  </div>
                </div>

                <div className="my-squad-xp-strip">
                  <div>
                    <span>Haftalik jamoa XP</span>
                    <strong className="tabular-nums">
                      <Zap size={16} /> {score.totalXp.toLocaleString("ru-RU")} XP
                    </strong>
                  </div>
                  <div className="my-squad-share-btns">
                    <button
                      type="button"
                      className="header-login"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(share.url);
                          setCopiedSquadCode(mySquad.code);
                          setTimeout(() => setCopiedSquadCode(null), 2200);
                        } catch {
                          // ignore
                        }
                      }}
                    >
                      {copiedSquadCode === mySquad.code ? (
                        <Check size={14} />
                      ) : (
                        <Copy size={14} />
                      )}
                      {copiedSquadCode === mySquad.code
                        ? "Taklif nusxalandi"
                        : "Taklif havolasi"}
                    </button>
                    <a
                      href={share.telegramHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="button-primary is-tg-cta"
                    >
                      <Send size={14} /> Telegramda döst çoriş
                    </a>
                  </div>
                </div>

                <div className="my-squad-members">
                  {mySquad.members.map((mem) => (
                    <div key={mem.uid} className="my-squad-member-chip">
                      <span>{mem.name}</span>
                      <strong className="tabular-nums">
                        {mem.xp.toLocaleString("ru-RU")} XP
                      </strong>
                    </div>
                  ))}
                  {Array.from({ length: Math.max(0, 5 - mySquad.members.length) }).map(
                    (_, i) => (
                      <div key={`slot-${i}`} className="my-squad-member-chip is-empty">
                        <span>+ Boş örin</span>
                      </div>
                    ),
                  )}
                </div>
              </div>
            );
          })() : (
            <form className="create-squad-card" onSubmit={handleCreateSquad}>
              <span className="section-kicker">
                <Shield size={13} /> 3–5 KIŞILIK KLAN TUZIŞ
              </span>
              <h3>Öz jamoangizni oçing va döstlarni yiğing</h3>
              <p>
                Sinfdoşlar yoki döstlar bilan 3–5 kişilik jamoa tuzing. 3+ a’zo
                bölgan jamoaga <strong>+15% XP</strong>, 5 a’zoga esa{" "}
                <strong>+25% haftalik XP bonusi</strong> beriladi!
              </p>

              <div className="squad-emblem-picker" role="radiogroup" aria-label="Jamoa ramzi">
                {SQUAD_EMBLEMS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`squad-emblem-btn ${newSquadEmblem === em ? "is-active" : ""}`}
                    onClick={() => setNewSquadEmblem(em)}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <div className="create-squad-row">
                <input
                  type="text"
                  value={newSquadName}
                  onChange={(e) => setNewSquadName(e.target.value)}
                  placeholder="Jamoa nomi (masalan: Kiber Yiğitlar)"
                  maxLength={32}
                />
                <button type="submit" className="button-primary">
                  <Plus size={15} /> Jamoa tuziş
                </button>
              </div>
            </form>
          )}

          <form className="join-squad-card" onSubmit={handleJoinByCode}>
            <span className="section-kicker">
              <UserPlus size={13} /> KOD BILAN QÖŞILIŞ
            </span>
            <h3>Döstingiz jamoasiga kiring</h3>
            <p>
              Döstingiz yuborgan Telegram taklif havolasini bosing yoki jamoa
              kodini (masalan, <code>SQ-LVL104</code>) kiriting:
            </p>
            <div className="create-squad-row">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="SQ-XXXX"
                maxLength={18}
              />
              <button type="submit" className="header-login">
                Qöşiliş
              </button>
            </div>
          </form>
        </div>

        <div className="viral-lb-table-card">
          <div className="viral-lb-table-head">
            <div>
              <span className="section-kicker">
                <Users size={13} /> HAFTALIK KLANLAR REYTINGI
              </span>
              <h3>TOP Jamoalar ({rankedSquads.length})</h3>
            </div>
          </div>

          {rankedSquads.length === 0 ? (
            <div className="viral-lb-empty">
              <Sparkles size={20} />
              <p>
                Hali birinçi jamoa tuzilmagan. Yuqorida öz jamoangizni yarating va
                döstlaringizni Telegram orqali taklif qilib 1-örinni egallang!
              </p>
            </div>
          ) : (
            <div className="viral-lb-list">
              {rankedSquads.map(({ squad, score }, idx) => (
                <div key={squad.code} className="viral-lb-row">
                  <span className="viral-lb-rank">
                    {idx === 0 ? <Crown size={15} /> : `#${idx + 1}`}
                  </span>
                  <span className="viral-lb-emblem">{squad.emblem}</span>
                  <div className="viral-lb-info">
                    <strong>{squad.name}</strong>
                    <small>
                      {squad.members.length}/5 a’zo · Sardor: {squad.leaderName}
                      {score.bonusMultiplier > 1
                        ? ` · x${score.bonusMultiplier} bonus`
                        : ""}
                    </small>
                  </div>
                  <div className="viral-lb-metric tabular-nums">
                    <Zap size={14} /> {score.totalXp.toLocaleString("ru-RU")} XP
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  // TAB: ENG FAOL TAKLIFÇILAR (TOP INVITERS)
  const myBotRefUrl = myReferral
    ? buildTelegramBotRefUrl(myReferral.code)
    : buildTelegramBotRefUrl("");
  const myRefTelegramHref = buildTelegramShareUrl(
    myBotRefUrl,
    `🎁 LEVEL Academy’da zamonaviy kurslarni örganing! Mening taklif havolam bilan kirsangiz birinçi kursga ${REFERRAL_DISCOUNT_PERCENT}% çegirma olasiz:`,
  );

  return (
    <section className="viral-lb-section" aria-label="Haftalik Eng faol taklifçilar reytingi">
      <div className="referral-lb-promo-banner">
        <div>
          <span className="section-kicker">
            <Gift size={13} /> ENG FAOL TAKLIFÇILAR · HAFTALIK REYTING
          </span>
          <h3>
            Har bir döstingizga -{REFERRAL_DISCOUNT_PERCENT}% çegirma, sizga{" "}
            +{formatSom(REFERRAL_BONUS_SOM)} bonus puli!
          </h3>
          <p>
            Şaxsiy havolangizni Telegram orqali döstlaringizga yuboring. 3 nafar
            döst taklif qilsangiz, profil pasportingizda eksklyuziv{" "}
            <strong>«LEVEL Elçisi»</strong> ramkasi ham oçiladi!
          </p>
        </div>
        <div className="referral-lb-cta-group">
          <a
            href={myRefTelegramHref}
            target="_blank"
            rel="noopener noreferrer"
            className="button-primary is-tg-cta"
          >
            <Send size={15} /> Telegramda taklif qiliş
          </a>
          <Link href="/profile?tab=passport" className="header-login">
            Referal kodimni oliş <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      <div className="viral-lb-table-card">
        <div className="viral-lb-table-head">
          <div>
            <span className="section-kicker">REFERAL HAMKORLAR TOP</span>
            <h3>Eng faol taklifçilar ({rankedReferrers.length})</h3>
          </div>
        </div>

        {rankedReferrers.length === 0 ? (
          <div className="viral-lb-empty">
            <Gift size={20} />
            <p>
              Birinçi bölib döstlaringizni taklif qiling va +{formatSom(REFERRAL_BONUS_SOM)}{" "}
              bonus puli hamda 1-örinni qölga kiriting!
            </p>
          </div>
        ) : (
          <div className="viral-lb-list">
            {rankedReferrers.map((ref, idx) => (
              <div key={ref.code} className="viral-lb-row">
                <span className="viral-lb-rank">
                  {idx === 0 ? <Crown size={15} /> : `#${idx + 1}`}
                </span>
                <span
                  className="viral-lb-avatar"
                  style={{ background: getAvatarGradient("ocean") }}
                >
                  {getUserInitials(ref.ownerName)}
                </span>
                <div className="viral-lb-info">
                  <strong>{ref.ownerName}</strong>
                  <small>
                    Kod: <code>{ref.code}</code> · {ref.usageCount} nafar döst taklif qildi
                  </small>
                </div>
                <div className="viral-lb-metric is-gold tabular-nums">
                  {formatSom(ref.bonusBalanceSom)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
