import { useEffect, useMemo, useRef, useState } from "react";
import { Contacts } from "@capacitor-community/contacts";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { useApp } from "../context/AppContext";
import type { Emoji, Friend } from "../types";
import { CheckBadgeIcon } from "../components/Icons";
import Avatar from "../components/Avatar";
import { supabase } from "../lib/supabase";
import SpinWheelSheet from "../components/SpinWheelSheet";
import {
  fetchTodayCirclePhotos,
  uploadCirclePhoto,
  deleteMyPhotoToday,
  compressImage,
  type CirclePhoto,
} from "../lib/circlePhotos";
import {
  getHistory,
  formatWeekLabel,
  type WeekRecord,
} from "../lib/circleHistory";
import ShareCard, { type ShareCardData } from "../components/ShareCard";
import PaywallSheet from "../components/PaywallSheet";
import { purchaseSubscription, restorePurchases } from "../lib/billing";

interface PhoneContact {
  name: string;
  phone: string;
}

const DEMO_MEMBERS = [
  { name: "Alex", initials: "AX", color: "from-blue-400 to-indigo-500", streak: 14, pct: 91 },
  { name: "Jordan", initials: "JD", color: "from-orange-400 to-red-500", streak: 9, pct: 78 },
  { name: "Sam", initials: "SM", color: "from-purple-400 to-pink-500", streak: 6, pct: 64 },
  { name: "Riley", initials: "RL", color: "from-emerald-400 to-teal-500", streak: 3, pct: 45 },
];

const DEMO_NOTIFS = [
  "Alex already went. Alex. The guy who skipped all of January.",
  "Jordan hasn't checked in. The group chat is starting to notice.",
  "3 of 4 members already in. Don't be the one who owes drinks.",
];

const STAKES_EXAMPLES = [
  { emoji: "🎉", text: "Loser throws a house party" },
  { emoji: "🍺", text: "Loser buys drinks on Friday" },
  { emoji: "💸", text: "Loser Venmos everyone $20" },
  { emoji: "🍕", text: "Loser pays for pizza night" },
];

function PaywallPreview({ onCTA }: { onCTA?: () => void }) {
  const [checkedIn, setCheckedIn] = useState<Set<number>>(new Set([0]));
  const [notif, setNotif] = useState<string | null>(null);
  const [stakeIdx, setStakeIdx] = useState(0);
  const notifIdx = useRef(0);

  useEffect(() => {
    const checkTimer = setInterval(() => {
      setCheckedIn((prev) => {
        const next = new Set(prev);
        const pending = DEMO_MEMBERS.findIndex((_, i) => !next.has(i));
        if (pending !== -1) { next.add(pending); } else { return new Set([0]); }
        return next;
      });
    }, 2200);

    const notifTimer = setInterval(() => {
      setNotif(DEMO_NOTIFS[notifIdx.current % DEMO_NOTIFS.length]);
      notifIdx.current += 1;
      setTimeout(() => setNotif(null), 2800);
    }, 4500);

    const stakeTimer = setInterval(() => {
      setStakeIdx(i => (i + 1) % STAKES_EXAMPLES.length);
    }, 2500);

    return () => { clearInterval(checkTimer); clearInterval(notifTimer); clearInterval(stakeTimer); };
  }, []);

  return (
    <div className="mt-2 mb-2 flex flex-col gap-3">

      {/* How it works */}
      <div className="bg-[#1c1c1e] rounded-3xl p-5">
        <p className="text-[11px] font-bold text-white/25 uppercase tracking-widest mb-4">How circles work</p>
        <div className="flex flex-col gap-4">
          {[
            { icon: "🏋️", title: "Show up every week", body: "Each member checks in from the gym. Your circle sees it in real time." },
            { icon: "📊", title: "Weekly leaderboard resets", body: "Every Monday is a fresh start. Consistency % is tracked across the week." },
            { icon: "🏆", title: "Whoever skips the most… loses", body: "Last place at week's end owes the group. You set the stakes." },
          ].map((item) => (
            <div key={item.icon} className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-white/[0.06] flex items-center justify-center text-xl shrink-0">{item.icon}</div>
              <div>
                <p className="text-[14px] font-bold text-white mb-0.5">{item.title}</p>
                <p className="text-[12px] text-white/35 leading-relaxed">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stakes examples — animated */}
      <div className="bg-gradient-to-br from-[#2d0f0f] to-[#1a0808] rounded-3xl p-5 border border-[#ff3b30]/15">
        <p className="text-[11px] font-bold text-[#ff6b6b]/60 uppercase tracking-widest mb-3">This week's stakes</p>
        <div
          key={stakeIdx}
          className="flex items-center gap-3 animate-fade-in"
        >
          <span className="text-[28px] leading-none shrink-0">{STAKES_EXAMPLES[stakeIdx].emoji}</span>
          <p className="text-[16px] font-black text-white leading-snug">{STAKES_EXAMPLES[stakeIdx].text}</p>
        </div>
        <p className="text-[12px] text-white/25 mt-3">You decide the consequences. The group enforces them.</p>
      </div>

      {/* Live leaderboard preview */}
      <div className="bg-[#1c1c1e] rounded-3xl overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <p className="text-[11px] font-bold text-white/25 uppercase tracking-widest">Live this week</p>
          <div className={`flex items-center gap-1.5 transition-all duration-500 ${notif ? "opacity-100" : "opacity-0"}`}>
            <span className="text-[13px]">😤</span>
            <p className="text-[11px] text-white/50 truncate max-w-[180px]">{notif}</p>
          </div>
        </div>

        <div className="relative">
          {DEMO_MEMBERS.map((m, i) => {
            const isIn = checkedIn.has(i);
            const blurred = i >= 2;
            return (
              <div
                key={m.name}
                className={`flex items-center gap-3 px-4 py-3 border-b border-white/[0.05] last:border-0 transition-all duration-700`}
                style={blurred ? { filter: "blur(4px)", opacity: 0.4, userSelect: "none" } : {}}
              >
                <span className={`text-[12px] font-black w-4 shrink-0 ${i === 0 ? "text-[#f4d020]" : "text-white/25"}`}>{i + 1}</span>
                <div className="relative shrink-0">
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${m.color} flex items-center justify-center text-white text-[12px] font-bold`}>
                    {m.initials}
                  </div>
                  <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#1c1c1e] transition-colors duration-700 ${isIn ? "bg-[#34c759]" : "bg-white/20"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold text-white truncate">{m.name}</p>
                  <p className="text-[11px] text-white/30">🔥 {m.streak}d · {m.pct}%</p>
                </div>
                <p className={`text-[12px] font-bold shrink-0 ${isIn ? "text-[#34c759]" : "text-white/20"}`}>
                  {isIn ? "in ✓" : "—"}
                </p>
              </div>
            );
          })}
          <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-[#1c1c1e] to-transparent pointer-events-none" />
          <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none">
            <div className="bg-black/80 backdrop-blur-sm rounded-full px-3 py-1 flex items-center gap-1.5">
              <span className="text-[11px]">🔒</span>
              <span className="text-white text-[10px] font-bold">Full leaderboard · Pro</span>
            </div>
          </div>
        </div>
      </div>

      {/* Social pressure line */}
      <div className="bg-[#1c1c1e] rounded-3xl p-5">
        <p className="text-[11px] font-bold text-white/25 uppercase tracking-widest mb-3">Why it works</p>
        <div className="flex flex-col gap-2.5">
          {[
            "Nobody wants to be the one who lost",
            "Your friends see every skip in real time",
            "Real consequences make real habits",
          ].map((line) => (
            <div key={line} className="flex items-start gap-2.5">
              <span className="text-[#34c759] text-[14px] mt-0.5 shrink-0">✓</span>
              <p className="text-[13px] text-white/60 leading-snug">{line}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="bg-gradient-to-br from-[#0d0820] to-[#111111] border border-white/[0.08] rounded-3xl p-5">
        <p className="text-[22px] font-black text-white tracking-tight leading-tight mb-1">
          Start your circle.<br />Set the stakes.
        </p>
        <p className="text-[13px] text-white/35 mb-5 leading-relaxed">
          Invite 2–5 friends. Pick your consequences. Check in every week — or owe the group.
        </p>
        <button onClick={onCTA} className="w-full bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a] text-white rounded-2xl py-4 text-[15px] font-black active:opacity-80 shadow-lg shadow-orange-900/25 mb-2.5">
          Create a Circle
        </button>
        <p className="text-white/20 text-[11px] text-center">$9.99 / month · $49.99 / year · Cancel anytime</p>
      </div>
    </div>
  );
}

const EMOJIS: Emoji[] = ["🔥", "👏", "💀", "😤", "💪"];

// ─── Instagram-style story ring ──────────────────────────────────────────────

function StoryRing({ size, children }: { size: number; children: React.ReactNode }) {
  const border = Math.round(size * 0.04);
  const gap = Math.round(size * 0.03);
  const innerSize = size - (border + gap) * 2;
  return (
    <div
      className="relative shrink-0 rounded-full flex items-center justify-center"
      style={{
        width: size, height: size,
        background: "linear-gradient(135deg, #ff6b00, #ff3b7a)",
        padding: border,
      }}
    >
      <div
        className="rounded-full flex items-center justify-center overflow-hidden"
        style={{ width: size - border * 2, height: size - border * 2, background: "#0d0d0f", padding: gap }}
      >
        <div className="w-full h-full rounded-full overflow-hidden" style={{ width: innerSize, height: innerSize }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// kept for scoreboard rows
function PlateRing({
  size,
  status,
  children,
}: {
  size: number;
  status: "checked-in" | "missed" | "pending";
  children: React.ReactNode;
}) {
  const cx = size / 2;
  const outerPad = size * 0.03;
  const ringW = size * 0.11;
  const contentGap = size * 0.015;
  const ringR = cx - outerPad - ringW / 2;
  const avatarOffset = outerPad + ringW + contentGap;
  const avatarSize = Math.round(size - 2 * avatarOffset);

  const circ = 2 * Math.PI * ringR;
  const segArc = circ * 75 / 360;
  const gapArc = circ * 15 / 360;
  const dashOffset = circ * 82.5 / 360;

  const boltR = Math.max(1.2, size * 0.036);
  const bolts = [0, 90, 180, 270].map(deg => ({
    x: cx + ringR * Math.cos(deg * Math.PI / 180),
    y: cx + ringR * Math.sin(deg * Math.PI / 180),
  }));

  const ringColor =
    status === "checked-in" ? "#ff6b00"
    : status === "missed"   ? "#ff3b30"
    : "rgba(255,255,255,0.13)";

  const glowColor =
    status === "checked-in" ? "rgba(255,107,0,0.55)"
    : status === "missed"   ? "rgba(255,59,48,0.4)"
    : "transparent";

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size} height={size}
        className="absolute inset-0"
        viewBox={`0 0 ${size} ${size}`}
        style={status !== "pending" ? { filter: `drop-shadow(0 0 ${size * 0.09}px ${glowColor})` } : undefined}
      >
        <circle
          cx={cx} cy={cx} r={ringR}
          fill="none"
          stroke={ringColor}
          strokeWidth={ringW}
          strokeDasharray={`${segArc} ${gapArc}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="butt"
        />
        {bolts.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={boltR} fill="#0d0d0f" />
        ))}
      </svg>
      <div
        className="absolute rounded-full overflow-hidden"
        style={{ top: avatarOffset, left: avatarOffset, width: avatarSize, height: avatarSize }}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Compact scoreboard row ───────────────────────────────────────────────────

function CompactRow({
  friend,
  rank,
  reactions,
  onOpenReactions,
}: {
  friend: Friend;
  rank: number;
  reactions?: Record<string, number>;
  onOpenReactions: (f: Friend) => void;
}) {
  const isMe = friend.id === "me";
  const checkedIn = friend.todayStatus === "checked-in";
  const missed = friend.todayStatus === "missed";
  const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : null;

  const accentColor = checkedIn ? "#34c759" : missed ? "#ff3b30" : "rgba(255,255,255,0.08)";

  return (
    <button
      onClick={() => !isMe && onOpenReactions(friend)}
      className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-2xl active:opacity-80 transition-opacity border ${
        isMe ? "border-[#ff6b00]/20" : "border-white/[0.05]"
      }`}
      style={{
        background: isMe ? "linear-gradient(135deg, #150e05, #1a1010)" : "#1c1c1e",
        boxShadow: `inset 3px 0 0 ${accentColor}`,
      }}
    >
      {/* Rank */}
      <div className="w-7 shrink-0 text-center">
        {medal ? (
          <span className="text-[17px] leading-none">{medal}</span>
        ) : (
          <span className={`text-[14px] font-black tabular-nums ${missed ? "text-[#ff3b30]/60" : checkedIn ? "text-[#34c759]/50" : "text-white/20"}`}>{rank}</span>
        )}
      </div>

      {/* Avatar with plate ring */}
      <PlateRing size={32} status={checkedIn ? "checked-in" : missed ? "missed" : "pending"}>
        <Avatar photo={friend.profilePhotoUrl} initials={friend.initials} color={friend.color} size={22} />
      </PlateRing>

      {/* Name + stats */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <p className="text-[13px] font-bold text-white truncate">
            {isMe ? "You" : friend.name.split(" ")[0]}
          </p>
          {isMe && (
            <span className="text-[8px] font-black text-[#ff6b00]/70 bg-[#ff6b00]/10 rounded-full px-1.5 py-0.5 shrink-0 uppercase tracking-wide">
              YOU
            </span>
          )}
          {friend.verified && <CheckBadgeIcon className="w-3 h-3 text-[#34c759] shrink-0" />}
        </div>
        <p className="text-[11px] text-white/30">🔥 {friend.streak}d · {friend.consistencyPct}%</p>
      </div>

      {/* Reaction badges (up to 2) */}
      {reactions && Object.keys(reactions).length > 0 && (
        <div className="flex items-center gap-0.5 shrink-0">
          {Object.entries(reactions).slice(0, 2).map(([emoji]) => (
            <span key={emoji} className="text-[13px]">{emoji}</span>
          ))}
        </div>
      )}

      {/* Duration / status */}
      <div className="shrink-0 text-right min-w-[40px]">
        {friend.todayDurationMin !== null ? (
          <>
            <p className="text-[13px] font-black text-white tabular-nums">{friend.todayDurationMin}m</p>
            <p className="text-[8px] font-black text-[#34c759] tracking-widest">IN ✓</p>
          </>
        ) : (
          <p className={`text-[10px] font-black tracking-widest ${missed ? "text-[#ff3b30]" : "text-white/20"}`}>
            {missed ? "MISSED" : "—"}
          </p>
        )}
      </div>
    </button>
  );
}

function ScoreboardRow({
  friend,
  rank,
  isLeader,
  isTrailing,
  stakesText,
  gymPhotoUrl,
  onOpenReactions,
  isFlashing,
  reactions,
}: {
  friend: Friend;
  rank: number;
  isLeader: boolean;
  isTrailing: boolean;
  stakesText: string;
  gymPhotoUrl?: string | null;
  onOpenReactions: (f: Friend) => void;
  isFlashing?: boolean;
  reactions?: Record<string, number>;
}) {
  const isMe = friend.id === "me";
  const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : null;
  const checkedIn = friend.todayStatus === "checked-in";
  const missed = friend.todayStatus === "missed";

  return (
    <button
      onClick={() => !isMe && onOpenReactions(friend)}
      className={`w-full text-left rounded-2xl overflow-hidden active:opacity-80 transition-opacity ${
        isLeader
          ? "border border-[#f4d020]/30"
          : isTrailing
            ? "border border-[#ff3b30]/25"
            : isMe
              ? "border border-[#ff6b00]/20"
              : "border border-white/[0.06]"
      }`}
      style={
        isLeader
          ? { background: "linear-gradient(135deg, #1e1608, #2a1c08)" }
          : isTrailing
            ? { background: "#160808" }
            : isMe
              ? { background: "linear-gradient(135deg, #150e05, #1a1010)" }
              : { background: "#1c1c1e" }
      }
    >
      {/* Top accent bar */}
      {isLeader && <div className="h-[2px] bg-gradient-to-r from-[#f4d020] to-[#ffa500]" />}
      {isMe && !isLeader && <div className="h-[2px] bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a]" />}
      {isTrailing && <div className="h-[2px] bg-[#ff3b30]" />}

      <div className="flex items-center gap-3 px-3.5 py-3">
        {/* Rank / Medal */}
        <div className={`w-8 shrink-0 text-center ${isFlashing ? "animate-rank-flash" : ""}`}>
          {medal ? (
            <span className="text-[22px] leading-none">{medal}</span>
          ) : (
            <span className={`text-[14px] font-black tabular-nums ${missed ? "text-[#ff3b30]/50" : "text-white/20"}`}>{rank}</span>
          )}
        </div>

        {/* Avatar with plate ring */}
        <PlateRing size={40} status={checkedIn ? "checked-in" : missed ? "missed" : "pending"}>
          <Avatar photo={friend.profilePhotoUrl} initials={friend.initials} color={friend.color} size={28} />
        </PlateRing>

        {gymPhotoUrl && (
          <img
            src={gymPhotoUrl}
            alt="Today's proof"
            className="w-9 h-9 rounded-xl object-cover shrink-0 border border-white/10"
          />
        )}

        {/* Name + stats */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <p className={`text-[14px] font-bold truncate ${isLeader ? "text-[#f4d020]" : "text-white"}`}>
              {isMe ? "You" : friend.name.split(" ")[0]}
            </p>
            {friend.verified && <CheckBadgeIcon className="w-3 h-3 text-[#34c759] shrink-0" />}
            {isMe && <span className="text-[9px] font-black text-[#ff6b00]/70 bg-[#ff6b00]/10 rounded-full px-1.5 py-0.5 shrink-0 uppercase tracking-wide">YOU</span>}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-white/30">🔥 {friend.streak}d</span>
            <span className="text-[11px] text-white/15">·</span>
            <div className="flex items-center gap-1">
              <div className="w-14 h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${friend.consistencyPct}%`,
                    background: friend.consistencyPct >= 80
                      ? "linear-gradient(to right, #34c759, #28a745)"
                      : friend.consistencyPct >= 50
                        ? "linear-gradient(to right, #ff9500, #ff6b00)"
                        : "linear-gradient(to right, #ff3b30, #c0392b)",
                  }}
                />
              </div>
              <span className="text-[10px] text-white/25 font-bold">{friend.consistencyPct}%</span>
            </div>
          </div>
        </div>

        {/* Duration / status */}
        <div className="text-right shrink-0 ml-1">
          {friend.todayDurationMin !== null ? (
            <>
              <p className="text-[16px] font-black text-white tabular-nums">{friend.todayDurationMin}m</p>
              <p className="text-[9px] font-black text-[#34c759] tracking-widest">IN ✓</p>
            </>
          ) : (
            <>
              <p className="text-[16px] font-black text-white/15">—</p>
              <p className={`text-[9px] font-black tracking-widest ${missed ? "text-[#ff3b30]" : "text-white/20"}`}>
                {missed ? "MISSED" : "PENDING"}
              </p>
            </>
          )}
        </div>
      </div>

      {isTrailing && (
        <div className="flex items-center gap-2 px-4 pb-3">
          <span className="text-[12px]">😬</span>
          <p className="text-[12px] font-medium text-[#ff6b6b]/70">On the hook for: {stakesText}</p>
        </div>
      )}

      {/* Inline reaction bubbles */}
      {reactions && Object.keys(reactions).length > 0 && (
        <div className="flex items-center gap-1.5 px-4 pb-3">
          {Object.entries(reactions).map(([emoji, count]) => (
            <div
              key={emoji}
              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <span>{emoji}</span>
              <span className="text-white/40 font-bold">{count}</span>
            </div>
          ))}
        </div>
      )}
    </button>
  );
}

function ReactionSheet({
  friend,
  onClose,
  onPick,
}: {
  friend: Friend;
  onClose: () => void;
  onPick: (emoji: Emoji) => void;
}) {
  return (
    <div className="absolute inset-0 z-40 flex items-end">
      <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={onClose} />
      <div className="relative w-full bg-[#1c1c1e] rounded-t-[28px] p-6 pb-9 animate-sheet-up">
        <div className="w-9 h-1 bg-white/15 rounded-full mx-auto mb-5" />
        <p className="text-[15px] font-semibold text-white text-center mb-1">
          React to {friend.name}
        </p>
        <p className="text-[13px] text-[#8e8e93] text-center mb-5">
          Sends instantly, shows up on their Home screen.
        </p>
        <div className="flex justify-between px-2">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => onPick(emoji)}
              className="text-[32px] w-14 h-14 rounded-full bg-[#2c2c2e] flex items-center justify-center active:scale-90 transition-transform"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function WeekEndReveal() {
  const { weekEndResult, circle, startNewWeek, members, me, weekSettled, settleWeek } = useApp();
  if (!weekEndResult) return null;
  const { winners, losers, tie, allHitTarget } = weekEndResult;

  const meIsLoser = losers.some((l) => l.id === "me");
  const winnerNames = winners.map((w) => (w.id === "me" ? "You" : w.name)).join(" & ");
  const loserNames = losers.map((l) => (l.id === "me" ? "You" : l.name)).join(" & ");

  async function shareRecap() {
    try {
      const { Share } = await import("@capacitor/share");
      const allSorted = [...members, me].sort((a, b) => b.consistencyPct - a.consistencyPct);
      const standings = allSorted
        .map((f, i) => `${i + 1}. ${f.id === "me" ? "Me" : f.name} — ${f.consistencyPct}% · 🔥${f.streak}d`)
        .join("\n");
      await Share.share({
        title: `${circle.name} — Week Recap`,
        text: `This week in ${circle.name}:\n\n🏆 ${winnerNames} won\n😬 ${loserNames} owes: ${circle.stakesText}\n\n${standings}\n\nTracked with NeverSkip 💪`,
        dialogTitle: "Share week recap",
      });
    } catch {
      // share not available on web
    }
  }

  return (
    <div className="absolute inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" />
      <div className="relative w-full bg-[#1c1c1e] rounded-t-[32px] p-7 pb-9 animate-sheet-up max-h-[90%] overflow-y-auto no-scrollbar">
        <div className="w-9 h-1 bg-white/15 rounded-full mx-auto mb-6" />
        <p className="text-center text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide mb-1">
          Week complete
        </p>
        <h1 className="text-center text-[24px] font-bold text-white mb-6">
          {circle.name}
        </h1>

        {allHitTarget ? (
          /* Everyone hit the minimum — no loser */
          <div className="rounded-3xl bg-gradient-to-br from-[#0a3520] to-[#061810] border border-[#34c759]/30 p-6 mb-5 text-center">
            <p className="text-[44px] mb-2">🎉</p>
            <p className="text-[18px] font-black text-[#34c759] mb-1">Everyone hit {circle.minSessionsPerWeek}+ sessions!</p>
            <p className="text-[14px] text-white/40">No loser this week — everyone showed up.</p>
            <p className="text-[12px] text-white/20 mt-3">Stakes carry over to next week.</p>
          </div>
        ) : (
          <>
            {winners.length > 0 && (
              <div className="rounded-3xl bg-gradient-to-br from-[#2d2010] to-[#1e1608] border border-[#5a4a20] p-5 mb-4 text-center">
                <p className="text-[32px] mb-1">🏆</p>
                <p className="text-[13px] font-semibold text-[#c8a840] uppercase tracking-wide mb-1">
                  {tie && winners.length > 1 ? "Co-Winners" : "Winner"}
                </p>
                <p className="text-[19px] font-bold text-white">{winnerNames}</p>
                <p className="text-[13.5px] text-[#8e8e93] mt-1">{winners[0].consistencyPct}% consistency</p>
              </div>
            )}

            <div className="rounded-3xl bg-[#2d0f0f] p-5 mb-5 text-center">
              <p className="text-[32px] mb-1">😬</p>
              <p className="text-[13px] font-semibold text-[#ff6b6b] uppercase tracking-wide mb-1">
                {losers.length > 1 ? "Co-Losers" : "On the hook"}
              </p>
              <p className="text-[19px] font-bold text-white">{loserNames}</p>
              <p className="text-[12px] text-[#ff6b6b]/60 mt-1">
                Missed the {circle.minSessionsPerWeek} session minimum
              </p>
              <p className="text-[13.5px] text-[#8e8e93] mt-2">
                owes: <span className="font-medium text-white">{circle.stakesText}</span>
              </p>
            </div>
          </>
        )}

        {/* Settlement section — only when there's a loser */}
        {!allHitTarget && !weekSettled ? (
          <div className="bg-[#2c2c2e] rounded-3xl p-4 mb-5">
            <p className="text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide mb-3">
              Settle up
            </p>
            {meIsLoser && (
              <button
                onClick={() => { window.location.href = "venmo://"; }}
                className="w-full bg-[#3D95CE] text-white rounded-2xl py-3 text-[15px] font-semibold mb-2 active:opacity-80"
              >
                Pay via Venmo
              </button>
            )}
            <button
              onClick={settleWeek}
              className="w-full bg-[#1c1c1e] text-white rounded-2xl py-3 text-[15px] font-semibold active:opacity-70 border border-white/[0.08]"
            >
              {meIsLoser ? "Mark as paid" : "Mark as settled"}
            </button>
          </div>
        ) : (!allHitTarget && weekSettled) ? (
          <div className="bg-[#0a3520] rounded-3xl p-4 mb-5 flex items-center gap-3">
            <span className="text-2xl">✅</span>
            <p className="text-[15px] font-semibold text-[#34c759]">Stakes settled — clean slate!</p>
          </div>
        ) : null}

        <div className="flex gap-2.5">
          <button
            onClick={shareRecap}
            className="flex-1 bg-[#2c2c2e] text-white rounded-2xl py-3.5 text-[15px] font-semibold active:opacity-70"
          >
            Share recap
          </button>
          <button
            onClick={startNewWeek}
            className="flex-1 bg-[#007aff] text-white rounded-2xl py-3.5 text-[15px] font-semibold active:opacity-80"
          >
            New week
          </button>
        </div>
      </div>
    </div>
  );
}

function InviteContactsSheet({ code, onClose }: { code: string; onClose: () => void }) {
  const [contacts, setContacts] = useState<PhoneContact[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const perm = await Contacts.requestPermissions();
        if (perm.contacts !== "granted") {
          setError("Contacts access is needed to invite friends. Please enable it in Settings.");
          setLoading(false);
          return;
        }
        const { contacts: raw } = await Contacts.getContacts({
          projection: { name: true, phones: true },
        });
        const parsed = raw
          .filter((c) => c.phones?.length)
          .map((c) => ({
            name: c.name?.display ?? c.name?.given ?? "Unknown",
            phone: (c.phones!.find((p) => p.number)?.number ?? "").replace(/[\s\-()+]/g, ""),
          }))
          .filter((c) => c.phone.length >= 7)
          .sort((a, b) => a.name.localeCompare(b.name));
        setContacts(parsed);
      } catch {
        setError("Couldn't load contacts.");
      }
      setLoading(false);
    })();
  }, []);

  function toggle(phone: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(phone) ? next.delete(phone) : next.add(phone);
      return next;
    });
  }

  function sendInvites() {
    const sel = contacts.filter((c) => selected.has(c.phone));
    if (!sel.length) return;
    const phones = sel.map((c) => c.phone).join(",");
    const msg = `Hey! Join my NeverSkip accountability circle 💪 We bet real stakes to make each other show up to the gym. Use code ${code} in the app. Download: https://apps.apple.com/app/neverskip`;
    window.location.href = `sms:${phones}?body=${encodeURIComponent(msg)}`;
    onClose();
  }

  const filtered = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
  );

  return (
    <div className="absolute inset-0 z-40 flex items-end">
      <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={onClose} />
      <div className="relative w-full bg-[#1c1c1e] rounded-t-[28px] max-h-[85%] flex flex-col animate-sheet-up">
        <div className="sticky top-0 bg-[#1c1c1e] pt-4 pb-3 px-5 border-b border-white/[0.08]">
          <div className="w-9 h-1 bg-white/15 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[17px] font-bold text-white">Invite Friends</p>
              <p className="text-[13px] text-[#8e8e93]">They'll get your circle code via iMessage</p>
            </div>
            <button onClick={onClose} className="text-[#007aff] text-[15px] font-medium">
              Done
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-3">
          {loading && (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 rounded-full border-2 border-[#007aff]/20 border-t-[#007aff] animate-spin" />
            </div>
          )}
          {!!error && (
            <div className="bg-[#fdeeed] rounded-2xl p-4 mb-3">
              <p className="text-[14px] text-[#c2372e]">{error}</p>
            </div>
          )}
          {!loading && !error && contacts.length === 0 && (
            <p className="text-[14px] text-[#8e8e93] text-center py-8">No contacts with phone numbers found.</p>
          )}
          {!loading && contacts.length > 0 && (
            <>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts…"
                className="w-full bg-[#2c2c2e] rounded-xl px-4 py-3 text-[15px] text-white outline-none mb-3"
              />
              <div className="flex flex-col gap-1.5">
                {filtered.map((c) => {
                  const isSel = selected.has(c.phone);
                  return (
                    <button
                      key={c.phone}
                      onClick={() => toggle(c.phone)}
                      className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-2xl ${
                        isSel ? "bg-[#0a2a4a]" : "bg-[#2c2c2e]"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-[14px] font-bold shrink-0 ${
                          isSel ? "bg-[#007aff]" : "bg-[#48484a]"
                        }`}
                      >
                        {isSel ? "✓" : c.name[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-semibold text-white truncate">{c.name}</p>
                        <p className="text-[12px] text-[#8e8e93]">{c.phone}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {selected.size > 0 && (
          <div className="px-5 pb-8 pt-3 shrink-0 border-t border-white/[0.08]">
            <button
              onClick={sendInvites}
              className="w-full bg-[#007aff] text-white rounded-2xl py-4 text-[16px] font-semibold active:opacity-80"
            >
              Send {selected.size} Invite{selected.size !== 1 ? "s" : ""} via iMessage
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function InviteCodeCard({ code, onInvite }: { code: string; onInvite: () => void }) {
  const [copied, setCopied] = useState(false);
  const { circle } = useApp();

  const inviteText = `Hey! Join my gym accountability circle on NeverSkip 💪\n\nWe bet real stakes to keep each other showing up.\n\nCircle: ${circle.name}\nCode: ${code}\n\nDownload: https://neverskip.app`;

  function copy() {
    navigator.clipboard.writeText(inviteText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function shareLink() {
    try {
      if (navigator.share) {
        await navigator.share({ title: `Join ${circle.name} on NeverSkip`, text: inviteText });
      } else {
        copy();
      }
    } catch { /* cancelled */ }
  }

  return (
    <div className="rounded-3xl p-4 mb-4 mt-4" style={{ background: "#1c1c1e" }}>
      <p className="text-[11px] font-black text-white/25 uppercase tracking-widest mb-3">
        Invite Friends
      </p>

      {/* Code display */}
      <div
        className="rounded-2xl py-4 px-5 mb-3 text-center"
        style={{ background: "linear-gradient(135deg, #0d0820, #13102e)", border: "1px solid rgba(255,107,0,0.2)" }}
      >
        <p className="text-[10px] font-black text-white/25 uppercase tracking-[0.2em] mb-1">Circle Code</p>
        <p className="text-[28px] font-black text-white tracking-[0.25em]">{code}</p>
        <p className="text-[11px] text-white/25 mt-1">{circle.name}</p>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 mb-2">
        <button
          onClick={shareLink}
          className="flex-1 py-3 rounded-2xl text-[14px] font-bold text-white active:opacity-80"
          style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
        >
          Share Link ↗
        </button>
        <button
          onClick={copy}
          className={`px-4 py-3 rounded-2xl text-[14px] font-bold transition-colors active:opacity-80 ${
            copied ? "bg-[#34c759] text-white" : "bg-[#2c2c2e] text-white/70"
          }`}
        >
          {copied ? "✓" : "Copy"}
        </button>
      </div>

      <button
        onClick={onInvite}
        className="w-full bg-[#2c2c2e] text-[#007aff] rounded-2xl py-3 text-[14px] font-semibold active:opacity-70 transition-opacity"
      >
        Invite from Contacts
      </button>
    </div>
  );
}


function CreateCircleSheet({ onClose }: { onClose: () => void }) {
  const { createOwnCircle } = useApp();
  const [name, setName] = useState("");
  const [stakes, setStakes] = useState("");
  const [spinOpen, setSpinOpen] = useState(false);

  function handleCreate() {
    if (!name.trim()) return;
    createOwnCircle(name.trim(), stakes.trim() || "owes the group");
    onClose();
  }

  return (
    <>
      <div className="absolute inset-0 z-40 flex items-end">
        <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
        <div className="relative w-full bg-[#1c1c1e] rounded-t-[28px] p-6 pb-10 animate-sheet-up">
          <div className="w-9 h-1 bg-white/15 rounded-full mx-auto mb-5" />
          <p className="text-[20px] font-black text-white mb-1">Create a Circle</p>
          <p className="text-[13px] text-white/40 mb-1">Invite friends after — they'll use your circle code.</p>
          <p className="text-[11px] text-white/20 mb-6">👥 Up to 10 members per circle</p>

          <div className="flex flex-col gap-3">
            <div>
              <p className="text-[11px] font-bold text-white/30 uppercase tracking-widest mb-2">Circle Name</p>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Morning Crew"
                className="w-full bg-[#2c2c2e] rounded-2xl px-4 py-3.5 text-[16px] text-white outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-bold text-white/30 uppercase tracking-widest">Stakes — last place pays</p>
                <button
                  onClick={() => setSpinOpen(true)}
                  className="flex items-center gap-1 text-[11px] font-bold text-[#ff6b00] active:opacity-60"
                >
                  🎰 Spin for ideas
                </button>
              </div>
              <input
                value={stakes}
                onChange={(e) => setStakes(e.target.value)}
                placeholder="e.g. buys drinks on Friday"
                className="w-full bg-[#2c2c2e] rounded-2xl px-4 py-3.5 text-[16px] text-white outline-none"
              />
            </div>
          </div>

          <button
            onClick={handleCreate}
            disabled={!name.trim()}
            className="w-full mt-5 bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a] disabled:opacity-30 text-white rounded-2xl py-4 text-[16px] font-black active:opacity-80"
          >
            Create Circle
          </button>
        </div>
      </div>

      <SpinWheelSheet
        open={spinOpen}
        onClose={() => setSpinOpen(false)}
        onSelect={(stake) => setStakes(stake)}
      />
    </>
  );
}

function JoinCircleView() {
  const { joinCircleByCode } = useApp();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [joining, setJoining] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  async function handleJoin() {
    if (joining || code.trim().length < 6) return;
    setError("");
    setJoining(true);
    const result = await joinCircleByCode(code.trim());
    setJoining(false);
    if (result === "ok") {
      setSuccess(true);
    } else if (result === "full") {
      setError("This circle is full — max 10 members. Ask the owner to create a new one.");
    } else {
      setError("No circle found with that code. Double-check and try again.");
    }
  }

  if (success) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-[#0a3520] flex items-center justify-center text-3xl">✅</div>
        <p className="text-[20px] font-bold text-white text-center">You're in!</p>
        <p className="text-[14px] text-[#8e8e93] text-center">Your circle is loading…</p>
      </div>
    );
  }

  return (
    <div className="h-full relative">
      <div className="h-full overflow-y-auto no-scrollbar px-5 pt-4 pb-6">
        <div className="mb-5">
          <p className="text-[13px] font-medium text-[#8e8e93]">No circle yet</p>
          <h1 className="text-[28px] font-bold text-white tracking-tight">Circle</h1>
        </div>

        {/* Create circle — primary CTA */}
        <button
          onClick={() => setShowCreate(true)}
          className="w-full bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a] text-white rounded-2xl py-4 text-[15px] font-black active:opacity-80 shadow-lg shadow-orange-900/20 mb-2"
        >
          Create a Circle
        </button>

        {/* Circle rules hint */}
        <div className="flex items-center justify-center gap-3 mb-3 px-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px]">👥</span>
            <span className="text-[11px] font-semibold text-white/30">Up to 10 members</span>
          </div>
          <span className="text-white/15 text-[10px]">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px]">🔑</span>
            <span className="text-[11px] font-semibold text-white/30">Share a 6-char code to invite</span>
          </div>
        </div>

        {/* Join by code — compact row */}
        <div
          className="bg-[#1c1c1e] rounded-2xl px-4 mb-3 flex items-center gap-2"
          style={{ height: 54 }}
        >
          <span className="text-[16px] flex-shrink-0">🔗</span>
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <p className="text-[10px] font-semibold text-white/25 leading-none mb-0.5">
              Got a code from your friend?
            </p>
            <input
              value={code}
              onChange={(e) => { setCode(e.target.value.toUpperCase().slice(0, 6)); setError(""); }}
              placeholder="Enter 6-char code"
              maxLength={6}
              className="bg-transparent text-[14px] font-bold text-white tracking-[0.18em] outline-none placeholder:text-white/20 placeholder:font-medium placeholder:tracking-normal w-full"
            />
          </div>
          <button
            onClick={handleJoin}
            disabled={code.length < 6 || joining}
            className="flex-shrink-0 px-4 py-1.5 rounded-xl bg-[#007aff] disabled:opacity-25 text-white text-[13px] font-bold active:opacity-70 transition-opacity"
          >
            {joining ? "…" : "Join"}
          </button>
        </div>
        {error && (
          <p className="text-[12px] text-[#ff453a] px-1 -mt-2 mb-3">{error}</p>
        )}

        <PaywallPreview onCTA={() => setShowCreate(true)} />
      </div>

      {showCreate && <CreateCircleSheet onClose={() => setShowCreate(false)} />}
    </div>
  );
}

// ─── Photo helpers ────────────────────────────────────────────────────────────
async function takeOrPickPhoto(): Promise<File | null> {
  try {
    const photo = await Camera.getPhoto({
      quality: 80,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Camera, // camera only — no library picker
    });
    if (!photo.dataUrl) return null;
    const res = await fetch(photo.dataUrl);
    const blob = await res.blob();
    return new File([blob], "gym.jpg", { type: "image/jpeg" });
  } catch {
    // Web fallback — capture="environment" forces camera on mobile browsers
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/jpeg,image/png,image/heic,image/heif,image/webp";
      input.setAttribute("capture", "environment");
      input.onchange = () => resolve(input.files?.[0] ?? null);
      input.click();
    });
  }
}

// ─── Photo Viewer (full-screen, swipeable) ────────────────────────────────────
function PhotoViewer({
  photos,
  initialIndex,
  onClose,
}: {
  photos: CirclePhoto[];
  initialIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const touchStart = useRef<number | null>(null);
  const photo = photos[index];

  function handleTouchStart(e: React.TouchEvent) {
    touchStart.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStart.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStart.current;
    if (dx < -50 && index < photos.length - 1) setIndex((i) => i + 1);
    if (dx > 50 && index > 0) setIndex((i) => i - 1);
    touchStart.current = null;
  }

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col select-none"
      style={{ background: "rgba(0,0,0,0.97)" }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Progress bars — Stories-style */}
      {photos.length > 1 && (
        <div className="flex gap-1 px-4 pt-5 pb-1 shrink-0">
          {photos.map((_, i) => (
            <div
              key={i}
              className="flex-1 h-[2.5px] rounded-full transition-colors"
              style={{ background: i <= index ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.18)" }}
            />
          ))}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2 shrink-0">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-[15px] font-black text-white shrink-0"
            style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
          >
            {(photo.displayName[0] ?? "?").toUpperCase()}
          </div>
          <div>
            <p className="text-[15px] font-bold text-white leading-tight">{photo.displayName}</p>
            <p className="text-[11px] text-white/40">Today's gym proof 💪</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-full flex items-center justify-center text-white/50 text-[14px]"
          style={{ background: "rgba(255,255,255,0.08)" }}
        >
          ✕
        </button>
      </div>

      {/* Photo */}
      <div className="flex-1 flex items-center justify-center px-4 pb-2" onClick={onClose}>
        <img
          src={photo.photoUrl}
          className="max-w-full max-h-full rounded-3xl object-contain"
          alt={`${photo.displayName}'s proof`}
          onClick={(e) => e.stopPropagation()}
          style={{ boxShadow: "0 24px 64px rgba(0,0,0,0.8)" }}
        />
      </div>

      {/* Dot navigation */}
      {photos.length > 1 && (
        <div className="flex justify-center items-center gap-2 pb-8 pt-2 shrink-0">
          {photos.map((p, i) => (
            <button
              key={p.id}
              onClick={() => setIndex(i)}
              className="rounded-full transition-all duration-200"
              style={{
                width: i === index ? 24 : 8,
                height: 8,
                background: i === index ? "#fff" : "rgba(255,255,255,0.22)",
              }}
            />
          ))}
        </div>
      )}

      {/* Tap-zone navigation (left / right thirds) */}
      {index > 0 && (
        <button
          className="absolute left-0 top-16 bottom-20 w-1/3"
          onClick={(e) => { e.stopPropagation(); setIndex((i) => i - 1); }}
        />
      )}
      {index < photos.length - 1 && (
        <button
          className="absolute right-0 top-16 bottom-20 w-1/3"
          onClick={(e) => { e.stopPropagation(); setIndex((i) => i + 1); }}
        />
      )}
    </div>
  );
}

// ─── Photo Stories row ────────────────────────────────────────────────────────
function PhotoStories({
  circleCode,
  supabaseUserId,
  myDisplayName,
  checkedIn,
  onView,
}: {
  circleCode: string;
  supabaseUserId: string | null;
  myDisplayName: string;
  checkedIn: boolean;
  onView: (photos: CirclePhoto[], index: number) => void;
}) {
  const [photos, setPhotos] = useState<CirclePhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const myPhoto = photos.find((p) => p.userId === supabaseUserId) ?? null;
  const othersPhotos = photos.filter((p) => p.userId !== supabaseUserId);
  const canPost = !!(supabaseUserId && checkedIn && !myPhoto);

  useEffect(() => {
    if (!circleCode) return;
    void load();
    const channel = supabase
      .channel(`circle-photos-${circleCode}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ns_circle_photos", filter: `circle_code=eq.${circleCode}` },
        () => { void load(); },
      )
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [circleCode]);

  async function load() {
    const rows = await fetchTodayCirclePhotos(circleCode);
    setPhotos(rows);
  }

  async function handleAdd() {
    if (!supabaseUserId || uploading || myPhoto) return; // block if already posted today
    setUploading(true);
    try {
      const file = await takeOrPickPhoto();
      if (!file) return;
      const compressed = await compressImage(file);
      await uploadCirclePhoto(compressed, circleCode, supabaseUserId, myDisplayName);
      await load();
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete() {
    if (!supabaseUserId) return;
    await deleteMyPhotoToday(circleCode, supabaseUserId);
    setConfirmDelete(false);
    await load();
  }

  const hoursLeft = Math.ceil(
    (new Date(new Date().toDateString()).getTime() + 86400000 - Date.now()) / 3600000,
  );

  return (
    <div className="py-4" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 mb-3">
        <div className="flex items-center gap-2">
          <p className="text-[11px] font-black text-white/25 uppercase tracking-widest">Today's Proof</p>
          {photos.length > 0 && (
            <span
              className="text-[10px] font-black rounded-full px-2 py-0.5"
              style={{ background: "rgba(255,107,0,0.15)", color: "#ff6b00" }}
            >
              {photos.length}
            </span>
          )}
        </div>
        <p className="text-[10px] text-white/15">resets in {hoursLeft}h</p>
      </div>

      {/* "Post your proof" nudge — visible when checked in, no photo yet */}
      {canPost && (
        <div className="mx-4 mb-3">
          <button
            onClick={handleAdd}
            disabled={uploading}
            className="w-full flex items-center gap-3.5 p-4 rounded-2xl active:opacity-75 transition-opacity"
            style={{
              background: "linear-gradient(135deg, rgba(255,107,0,0.10), rgba(255,59,122,0.10))",
              border: "1px solid rgba(255,107,0,0.25)",
            }}
          >
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0"
              style={{ background: "rgba(255,107,0,0.15)" }}
            >
              {uploading ? (
                <div
                  className="w-5 h-5 rounded-full animate-spin"
                  style={{ border: "2px solid #ff6b00", borderTopColor: "transparent" }}
                />
              ) : (
                <span>📸</span>
              )}
            </div>
            <div className="flex-1 text-left">
              <p className="text-[14px] font-black text-white">Post your proof</p>
              <p className="text-[12px] text-white/35">
                {uploading ? "Uploading…" : "Let your circle see you showed up"}
              </p>
            </div>
            {!uploading && <span className="text-[#ff6b00] text-[16px] font-black">→</span>}
          </button>
        </div>
      )}

      {/* Stories row — Instagram-style circles */}
      <div className="flex gap-4 overflow-x-auto no-scrollbar px-4 pb-1">

        {/* MY SLOT */}
        <div className="flex flex-col items-center gap-1.5 shrink-0 w-[76px]">
          {myPhoto ? (
            <div className="relative">
              <button onClick={() => onView(photos, photos.indexOf(myPhoto))} className="block active:opacity-80">
                <StoryRing size={76}>
                  <img src={myPhoto.photoUrl} className="w-full h-full object-cover" alt="Your proof" />
                </StoryRing>
              </button>
              <button
                onClick={() => setConfirmDelete(true)}
                className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[9px] text-white/50 active:text-white"
                style={{ background: "#1c1c1e", border: "1px solid rgba(255,255,255,0.12)" }}
              >
                ✕
              </button>
            </div>
          ) : supabaseUserId && checkedIn ? (
            <button
              onClick={handleAdd}
              disabled={uploading}
              className="w-[76px] h-[76px] rounded-full flex items-center justify-center active:opacity-70 transition-opacity"
              style={{ border: "2px dashed rgba(255,107,0,0.55)", background: "rgba(255,107,0,0.05)" }}
            >
              {uploading ? (
                <div
                  className="w-5 h-5 rounded-full animate-spin"
                  style={{ border: "2px solid #ff6b00", borderTopColor: "transparent" }}
                />
              ) : (
                <span className="text-[24px]">📸</span>
              )}
            </button>
          ) : (
            <div
              className="w-[76px] h-[76px] rounded-full flex items-center justify-center"
              style={{ border: "2px dashed rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)" }}
            >
              <span className="text-[22px] opacity-20">{supabaseUserId ? "📸" : "🔒"}</span>
            </div>
          )}
          <p
            className="text-[10px] font-bold text-center leading-tight"
            style={{ color: myPhoto ? "#ff6b00" : "rgba(255,255,255,0.22)" }}
          >
            {myPhoto ? "You ✓" : supabaseUserId && checkedIn ? "Add" : supabaseUserId ? "Check in" : "Sign in"}
          </p>
        </div>

        {/* OTHERS' PHOTOS */}
        {othersPhotos.map((photo) => (
          <button
            key={photo.id}
            onClick={() => onView(photos, photos.indexOf(photo))}
            className="flex flex-col items-center gap-1.5 shrink-0 w-[76px] active:opacity-80 transition-opacity"
          >
            <StoryRing size={76}>
              <img src={photo.photoUrl} className="w-full h-full object-cover" alt={photo.displayName} />
            </StoryRing>
            <p className="text-[10px] font-bold text-white/40 text-center leading-tight max-w-full truncate">
              {photo.displayName.split(" ")[0]}
            </p>
          </button>
        ))}

        {/* Empty states */}
        {photos.length === 0 && (
          <div className="flex items-center self-center">
            <p className="text-[12px] text-white/15 italic">No photos yet today</p>
          </div>
        )}
        {othersPhotos.length === 0 && myPhoto && (
          <div className="flex items-center self-center pl-1">
            <p className="text-[12px] text-white/15 italic">Waiting for others…</p>
          </div>
        )}
      </div>

      {/* Delete confirm */}
      {confirmDelete && (
        <div className="mx-4 mt-2 flex items-center gap-2 p-3 rounded-2xl" style={{ background: "#1c1c1e" }}>
          <p className="flex-1 text-[13px] text-white/60">Remove your photo?</p>
          <button onClick={() => setConfirmDelete(false)} className="text-[13px] text-[#8e8e93] px-3 py-1.5">
            Cancel
          </button>
          <button onClick={handleDelete} className="text-[13px] font-semibold text-[#ff3b30] px-3 py-1.5">
            Remove
          </button>
        </div>
      )}
    </div>
  );
}

function WeekHistoryCard({
  record,
  onShare,
}: {
  record: WeekRecord;
  onShare: () => void;
}) {
  const winnerNames = record.winners.map(w => w.name.split(" ")[0]).join(", ");
  const loserNames  = record.losers.map(l => l.name.split(" ")[0]).join(", ");
  const isYouWinner = record.winners.some(w => w.id === "me");
  const isYouLoser  = record.losers.some(l => l.id === "me");

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: "#161616", border: "1px solid rgba(255,255,255,0.06)" }}
    >
      <div className="px-4 py-3.5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] font-black text-white/25 uppercase tracking-widest">
            {formatWeekLabel(record.weekStart, record.weekEnd)}
          </p>
          <button
            onClick={onShare}
            className="flex items-center gap-1 text-[10px] font-black text-[#ff6b00]/60 active:text-[#ff6b00] transition-colors"
          >
            Share ↗
          </button>
        </div>

        {/* Winner row */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[16px] leading-none shrink-0">👑</span>
          <div className="flex-1 min-w-0">
            <span className={`text-[13px] font-black ${isYouWinner ? "text-[#f4d020]" : "text-white/80"}`}>
              {winnerNames}
            </span>
            {isYouWinner && (
              <span className="ml-1.5 text-[9px] font-black text-[#f4d020]/60 uppercase tracking-wide">you!</span>
            )}
          </div>
          <span className="text-[10px] font-bold text-white/20 shrink-0">won</span>
        </div>

        {/* Loser row */}
        {record.losers.length > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-[16px] leading-none shrink-0">💀</span>
            <div className="flex-1 min-w-0">
              <span className={`text-[13px] font-black ${isYouLoser ? "text-[#ff3b30]" : "text-white/50"}`}>
                {loserNames}
              </span>
              <span className="text-[11px] text-white/20"> · </span>
              <span className="text-[11px] text-white/35 font-medium">{record.stakesText}</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-[15px] leading-none shrink-0">🎉</span>
            <p className="text-[12px] font-bold text-[#34c759]/70">Everyone showed up</p>
          </div>
        )}
      </div>
    </div>
  );
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function weekLabel(startDay: number) {
  return `${DAY_NAMES[startDay]} – ${DAY_NAMES[(startDay + 6) % 7]}`;
}
function daysUntilReset(startDay: number) {
  const todayDow = new Date().getDay();
  return (startDay - todayDow + 7) % 7 || 7;
}
function nextWeekStart(startDay: number) {
  const today = new Date();
  const todayDow = today.getDay();
  const days = (startDay - todayDow + 7) % 7 || 7;
  const next = new Date(today);
  next.setDate(today.getDate() + days);
  return next.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

export default function Circle() {
  const { allRanked, circle, sendReaction, me, hasCircle, openCheckIn, memberReactions, meHeadingIn, headingInMemberIds, joinedMidWeek, supabaseUserId, trialExpired, trialDaysLeft, activatePremium } = useApp();
  const [reactingTo, setReactingTo] = useState<Friend | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [viewerState, setViewerState] = useState<{ photos: CirclePhoto[]; index: number } | null>(null);
  const [flashingIds, setFlashingIds] = useState<Set<string>>(new Set());
  const [shareCard, setShareCard] = useState<ShareCardData | null>(null);
  const [history, setHistory] = useState<WeekRecord[]>([]);
  const prevRanks = useRef<Record<string, number>>({});
  const ranksMounted = useRef(false);

  useEffect(() => {
    if (!ranksMounted.current) {
      allRanked.forEach((f, i) => { prevRanks.current[f.id] = i; });
      ranksMounted.current = true;
      return;
    }
    const changed = new Set<string>();
    allRanked.forEach((f, i) => {
      if (prevRanks.current[f.id] !== undefined && prevRanks.current[f.id] !== i) changed.add(f.id);
      prevRanks.current[f.id] = i;
    });
    if (changed.size > 0) {
      setFlashingIds(changed);
      setTimeout(() => setFlashingIds(new Set()), 600);
    }
  }, [allRanked]);

  // Load history on mount
  useEffect(() => {
    if (!circle.inviteCode) return;
    setHistory(getHistory(circle.inviteCode));
  }, [circle.inviteCode]);

  // Detect streak milestone → show share card
  const prevStreak = useRef(me.streak);
  const MILESTONES = [7, 14, 30, 50, 100, 365];
  useEffect(() => {
    if (me.streak > prevStreak.current && MILESTONES.includes(me.streak)) {
      setShareCard({ kind: "streak", days: me.streak, circleName: circle.name });
    }
    prevStreak.current = me.streak;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.streak]);

  // Detect "first in circle today" for banner
  const firstInToday = useMemo(() => {
    const others = allRanked.filter(f => f.id !== "me");
    return me.todayStatus === "checked-in" && others.length > 0 && others.every(f => f.todayStatus !== "checked-in");
  }, [allRanked, me.todayStatus]);

  if (!hasCircle) {
    return (
      <div className="h-full relative">
        <JoinCircleView />
      </div>
    );
  }

  const trailingId = allRanked[allRanked.length - 1]?.id;
  const checkedInCount = allRanked.filter((f) => f.todayStatus === "checked-in").length;

  return (
    <div className="h-full relative">
      {trialExpired && (
        <PaywallSheet
          onSubscribe={async (plan) => {
            const success = await purchaseSubscription(plan);
            if (success) activatePremium();
          }}
          onRestore={async () => {
            const success = await restorePurchases();
            if (success) activatePremium();
          }}
        />
      )}
      {!trialExpired && trialDaysLeft <= 3 && trialDaysLeft > 0 && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#1c1c1e] border border-white/10 rounded-full px-3 py-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-[#ff6b00] animate-pulse" />
          <p className="text-[11px] font-bold text-white/50">{trialDaysLeft} day{trialDaysLeft !== 1 ? "s" : ""} left in trial</p>
        </div>
      )}
      <div className="h-full overflow-y-auto no-scrollbar pb-6">

        {/* ── HERO ── */}
        <div className="relative overflow-hidden px-5 pt-4 pb-4 mb-1" style={{ background: "linear-gradient(160deg, #0d0820 0%, #13102e 55%, #0d0d0f 100%)" }}>
          {/* Blobs */}
          <div className="absolute -top-16 -right-16 w-52 h-52 rounded-full pointer-events-none animate-blob-1"
            style={{ background: "radial-gradient(circle, rgba(255,107,0,0.18), transparent 65%)" }} />
          <div className="absolute -bottom-12 -left-10 w-40 h-40 rounded-full pointer-events-none animate-blob-2"
            style={{ background: "radial-gradient(circle, rgba(107,33,168,0.22), transparent 65%)" }} />

          {/* Top bar */}
          <div className="relative flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-black text-white/25 uppercase tracking-widest mb-0.5">Your Circle</p>
              <h1 className="text-[22px] font-black text-white tracking-tight leading-tight">{circle.name}</h1>
              <p className="text-[11px] text-white/30 mt-0.5 font-medium">
                {weekLabel(circle.weekStartDay)} · {circle.minSessionsPerWeek}x/week · Resets in {daysUntilReset(circle.weekStartDay)}d
              </p>
              {/* Stakes — prominent card */}
              <div
                className="relative rounded-2xl overflow-hidden mt-3"
                style={{
                  background: "linear-gradient(135deg, #220707, #160404)",
                  border: "1.5px solid rgba(255,59,48,0.5)",
                  boxShadow: "0 6px 28px -4px rgba(255,59,48,0.35)",
                }}
              >
                <div className="h-[2px] bg-gradient-to-r from-[#ff3b30] via-[#ff6b00] to-transparent" />
                <div className="flex items-center gap-3 px-3.5 py-2.5">
                  <span className="text-[24px] leading-none shrink-0">💀</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[9px] font-black text-[#ff3b30]/55 uppercase tracking-widest mb-0.5">Stakes · last place pays</p>
                    <p className="text-[15px] font-black text-white leading-tight">{circle.stakesText}</p>
                  </div>
                </div>
              </div>
            </div>
            {/* Live count */}
            <div className="flex flex-col items-center shrink-0 ml-3 mt-1">
              <p className="text-[26px] font-black leading-none" style={{
                color: checkedInCount === allRanked.length ? "#34c759" : checkedInCount > 0 ? "#ff9500" : "rgba(255,255,255,0.25)"
              }}>
                {checkedInCount}
              </p>
              <p className="text-[10px] text-white/25 font-bold">of {allRanked.length}</p>
            </div>
          </div>

          {/* Today's check-in progress bar */}
          <div className="flex items-center gap-2.5">
            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${(checkedInCount / allRanked.length) * 100}%`,
                  background: checkedInCount === allRanked.length
                    ? "linear-gradient(to right, #34c759, #28a745)"
                    : checkedInCount > 0
                      ? "linear-gradient(to right, #ff9500, #ff6b00)"
                      : "rgba(255,255,255,0.15)",
                }}
              />
            </div>
            <p className="text-[10px] font-black text-white/25 shrink-0 tabular-nums">
              {checkedInCount}/{allRanked.length} in
            </p>
          </div>

        </div>

        {/* ── CONTEXTUAL BANNERS (outside hero, don't inflate hero height) ── */}
        <div className="px-4">
          {(meHeadingIn || headingInMemberIds.size > 0) && (
            <div
              className="flex items-center gap-2 rounded-2xl px-3 py-2 mt-2 animate-fade-in"
              style={{ background: "rgba(255,149,0,0.07)", border: "1px solid rgba(255,149,0,0.18)" }}
            >
              <span className="text-[13px] animate-pulse">🏃</span>
              <p className="text-[11px] font-black text-[#ff9500]">
                {meHeadingIn && headingInMemberIds.size > 0
                  ? `You + ${headingInMemberIds.size} other${headingInMemberIds.size > 1 ? "s" : ""} heading in`
                  : meHeadingIn ? "You're on your way to the gym"
                    : (() => {
                        const names = [...headingInMemberIds].map(id => allRanked.find(f => f.id === id)?.name.split(" ")[0]).filter(Boolean);
                        return `${names.join(" & ")} heading in`;
                      })()}
              </p>
            </div>
          )}
          {joinedMidWeek && (
            <div
              className="flex items-center gap-2 rounded-2xl px-3 py-2 mt-2 animate-fade-in"
              style={{ background: "rgba(100,216,255,0.07)", border: "1px solid rgba(100,216,255,0.18)" }}
            >
              <span className="text-[13px]">🗓️</span>
              <p className="text-[11px] font-black text-[#64d8ff]">Joined mid-week · stakes start {nextWeekStart(circle.weekStartDay)}</p>
            </div>
          )}
          {firstInToday && (
            <div className="flex items-center gap-2 rounded-2xl px-3 py-2 mt-2 animate-fade-in"
              style={{ background: "rgba(244,208,32,0.07)", border: "1px solid rgba(244,208,32,0.18)" }}>
              <span className="text-[13px]">👑</span>
              <p className="text-[11px] font-black text-[#f4d020]">You went first today</p>
            </div>
          )}
        </div>

        {/* Slim check-in nudge — replaces the giant button, doesn't block content */}
        {me.todayStatus !== "checked-in" && (
          <button
            onClick={openCheckIn}
            className="mx-4 mt-2 mb-1 w-[calc(100%-2rem)] flex items-center gap-3 px-4 py-3 rounded-2xl active:opacity-70 transition-opacity"
            style={{ background: "rgba(255,107,0,0.07)", border: "1px dashed rgba(255,107,0,0.4)" }}
          >
            <span className="text-[18px] shrink-0">🏋️</span>
            <div className="flex-1 text-left min-w-0">
              <p className="text-[12px] font-black text-[#ff6b00]">You haven't checked in today</p>
              <p className="text-[10px] text-white/30">Tap to log your session →</p>
            </div>
          </button>
        )}

        {/* ── TODAY'S PROOF — photo stories row ── */}
        <PhotoStories
          circleCode={circle.inviteCode}
          supabaseUserId={supabaseUserId}
          myDisplayName={me.name}
          checkedIn={me.todayStatus === "checked-in"}
          onView={(photos, idx) => setViewerState({ photos, index: idx })}
        />

        {/* ── SCOREBOARD ── */}
        <div className="px-4 pt-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] font-black text-white/25 uppercase tracking-widest">This Week</p>
            {(() => {
              const myRank = allRanked.findIndex(f => f.id === "me") + 1;
              return myRank > 0 ? (
                <p className="text-[11px] text-white/20">
                  You're <span className={`font-black ${myRank === 1 ? "text-[#f4d020]" : myRank <= 3 ? "text-[#ff9500]" : "text-white/40"}`}>#{myRank}</span> of {allRanked.length}
                </p>
              ) : null;
            })()}
          </div>

          <div className="flex flex-col gap-2">
            {allRanked.map((friend, i) => {
              const isLeader = i === 0;
              const isTrailing = friend.id === trailingId && allRanked.length > 1;
              const isMe = friend.id === "me";
              // Large circles: use compact rows for middle-of-pack members
              const useCompact = allRanked.length > 5 && !isLeader && !isTrailing && !isMe;

              if (useCompact) {
                return (
                  <CompactRow
                    key={friend.id}
                    friend={friend}
                    rank={i + 1}
                    reactions={memberReactions[friend.id]}
                    onOpenReactions={setReactingTo}
                  />
                );
              }

              return (
                <ScoreboardRow
                  key={friend.id}
                  friend={friend}
                  rank={i + 1}
                  isLeader={isLeader}
                  isTrailing={isTrailing}
                  stakesText={circle.stakesText}
                  gymPhotoUrl={isMe ? me.gymPhotoUrl : null}
                  onOpenReactions={setReactingTo}
                  isFlashing={flashingIds.has(friend.id)}
                  reactions={memberReactions[friend.id]}
                />
              );
            })}
          </div>

          <InviteCodeCard code={circle.inviteCode} onInvite={() => setShowInvite(true)} />
        </div>

        {/* ── PAST WEEKS ── */}
        {history.length > 0 && (
          <div className="px-4 pt-5 pb-8">
            <p className="text-[11px] font-black text-white/25 uppercase tracking-widest mb-3">
              Past Weeks
            </p>
            <div className="flex flex-col gap-2">
              {history.map(record => (
                <WeekHistoryCard
                  key={record.id}
                  record={record}
                  onShare={() => setShareCard({ kind: "week", record })}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {viewerState && (
        <PhotoViewer
          photos={viewerState.photos}
          initialIndex={viewerState.index}
          onClose={() => setViewerState(null)}
        />
      )}

      {reactingTo && (
        <ReactionSheet
          friend={reactingTo}
          onClose={() => setReactingTo(null)}
          onPick={(emoji) => {
            sendReaction(reactingTo.id, emoji);
            setReactingTo(null);
          }}
        />
      )}

      {showInvite && (
        <InviteContactsSheet code={circle.inviteCode} onClose={() => setShowInvite(false)} />
      )}

      <WeekEndReveal />

      {shareCard && (
        <ShareCard data={shareCard} onClose={() => setShareCard(null)} />
      )}
    </div>
  );
}
