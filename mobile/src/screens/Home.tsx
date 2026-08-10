import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { BellIcon } from "../components/Icons";
import { getWorkoutHistory, getCheckInDates } from "../lib/workoutStorage";
import { hapticHeavy } from "../lib/haptics";
import Avatar from "../components/Avatar";
import type { Friend } from "../types";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function timeAgo(ts: number) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

// ─── Notification sheet ───────────────────────────────────────────────────────

function NotifSheet({ onClose }: { onClose: () => void }) {
  const { feedNotifications, markNotifsRead } = useApp();
  useEffect(() => { markNotifsRead(); }, [markNotifsRead]);
  return (
    <div className="absolute inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={onClose} />
      <div className="relative w-full bg-[#1c1c1e] rounded-t-[28px] max-h-[70%] flex flex-col animate-sheet-up">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-white/[0.08] shrink-0">
          <h2 className="text-[18px] font-bold text-white">Notifications</h2>
          <button onClick={onClose} className="text-[#007aff] text-[15px] font-medium">Done</button>
        </div>
        <div className="overflow-y-auto no-scrollbar flex-1">
          {feedNotifications.length === 0 ? (
            <div className="py-14 flex flex-col items-center gap-3">
              <span className="text-4xl">🔔</span>
              <p className="text-[15px] font-bold text-white">All caught up</p>
              <p className="text-[13px] text-white/40 text-center px-8">Streak milestones and circle reactions show here.</p>
            </div>
          ) : (
            <div className="px-5 py-3 flex flex-col gap-2">
              {feedNotifications.map((n) => (
                <div key={n.id} className="bg-[#2c2c2e] rounded-2xl px-4 py-3.5 flex items-start gap-3">
                  <span className="text-[20px] shrink-0">{n.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-bold text-white">{n.title}</p>
                    <p className="text-[12px] text-white/40 mt-0.5">{n.body}</p>
                  </div>
                  <span className="text-[11px] text-white/30 shrink-0 mt-0.5">{timeAgo(n.timestamp)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Circle members strip ─────────────────────────────────────────────────────

function CircleStrip({ members, onTap }: { members: Friend[]; onTap: () => void }) {
  if (members.length === 0) return null;
  const checkedIn = members.filter(m => m.todayStatus === "checked-in").length;
  return (
    <button onClick={onTap} className="w-full text-left active:opacity-70 transition-opacity">
      <div className="flex items-center justify-between mb-2.5">
        <p className="text-[11px] font-bold text-white/30 uppercase tracking-widest">Circle</p>
        <span className="text-[11px] font-semibold text-[#34c759]">{checkedIn}/{members.length} checked in</span>
      </div>
      <div className="flex items-center gap-2.5">
        {members.slice(0, 6).map(m => (
          <div key={m.id} className="flex flex-col items-center gap-1">
            <div className={`p-[2px] rounded-full ${m.todayStatus === "checked-in" ? "bg-gradient-to-br from-[#34c759] to-[#28a745]" : "bg-white/[0.08]"}`}>
              <Avatar photo={m.profilePhotoUrl} initials={m.initials} color={m.color} size={40} className="ring-[2px] ring-[#111111]" />
            </div>
            <p className="text-[9px] font-medium text-white/30">{m.name.split(" ")[0]}</p>
          </div>
        ))}
      </div>
    </button>
  );
}

// ─── Last workout ─────────────────────────────────────────────────────────────

function LastWorkout({ onTap }: { onTap: () => void }) {
  const history = useMemo(() => getWorkoutHistory(), []);
  if (history.length === 0) return null;
  const last = history[0];
  const daysAgo = Math.floor((Date.now() - last.date) / 86_400_000);
  const label = daysAgo === 0 ? "Today" : daysAgo === 1 ? "Yesterday" : `${daysAgo}d ago`;
  return (
    <button onClick={onTap} className="w-full text-left flex items-center gap-3 active:opacity-70 transition-opacity">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff6b00]/20 to-[#ff3b7a]/20 flex items-center justify-center text-base shrink-0">💪</div>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-bold text-white">{label} · {last.durationMin} min</p>
        {last.exercises.length > 0 && (
          <p className="text-[12px] text-white/30 truncate">{last.exercises.slice(0, 3).map(e => e.name).join(" · ")}</p>
        )}
      </div>
      <span className="text-white/20 shrink-0">›</span>
    </button>
  );
}

// ─── Animated number ─────────────────────────────────────────────────────────

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    const from = prev.current;
    const to = value;
    if (from === to) return;
    const duration = 700;
    const start = performance.now();
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) raf.current = requestAnimationFrame(frame);
      else { prev.current = to; setDisplay(to); }
    };
    raf.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf.current);
  }, [value]);

  return <>{display}</>;
}

// ─── Fire tier ────────────────────────────────────────────────────────────────

function getFireTier(streak: number) {
  if (streak >= 365) return { icons: "👑🌟🔥", label: "LEGENDARY", color: "#f4d020" };
  if (streak >= 100) return { icons: "👑🔥", label: "ELITE",       color: "#f4d020" };
  if (streak >= 30)  return { icons: "🔥🔥🔥", label: "ON FIRE",   color: "#ff6b00" };
  if (streak >= 14)  return { icons: "🔥🔥", label: "LOCKED IN",   color: "#ff8c40" };
  if (streak >= 7)   return { icons: "🔥", label: "WEEK 1",        color: "#ff8c40" };
  return null;
}

// ─── Danger countdown ─────────────────────────────────────────────────────────

function calcTimeLeft() {
  const now = new Date();
  const deadline = new Date(now);
  deadline.setHours(21, 0, 0, 0);
  const diff = deadline.getTime() - now.getTime();
  if (diff <= 0) return null;
  return {
    h: Math.floor(diff / 3600000),
    m: Math.floor((diff % 3600000) / 60000),
    urgent: diff < 2 * 3600000,
  };
}

function useCountdown() {
  const [timeLeft, setTimeLeft] = useState(calcTimeLeft);
  useEffect(() => {
    const t = setInterval(() => setTimeLeft(calcTimeLeft()), 30000);
    return () => clearInterval(t);
  }, []);
  return timeLeft;
}

// ─── Share streak modal ───────────────────────────────────────────────────────

function getWeekKey() {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return `${monday.getFullYear()}-${monday.getMonth()}-${monday.getDate()}`;
}

function ShareStreakModal({ onClose }: { onClose: () => void }) {
  const { me } = useApp();
  const checkIns = useMemo(() => getCheckInDates(), []);

  const today = new Date();
  const dow = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dow + 6) % 7));
  monday.setHours(0, 0, 0, 0);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      label: ["M", "T", "W", "T", "F", "S", "S"][i],
      done: checkIns.some((ts) => {
        const cd = new Date(ts);
        cd.setHours(0, 0, 0, 0);
        return cd.getTime() === d.getTime();
      }) || (me.todayStatus === "checked-in" && d.toDateString() === today.toDateString()),
    };
  });

  async function share() {
    try {
      const { Share } = await import("@capacitor/share");
      await Share.share({
        title: `${me.streak} day streak — NeverSkip`,
        text: `🔥 ${me.streak} day streak and still showing up.\n\nI track gym accountability with NeverSkip.\n— ${me.name}`,
        dialogTitle: "Share your streak",
      });
    } catch {}
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-end justify-end">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-full bg-[#0d0d0f] rounded-t-[32px] animate-sheet-up pb-[max(env(safe-area-inset-bottom),28px)]">
        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mt-3 mb-4" />
        <p className="text-[11px] font-bold text-white/25 text-center uppercase tracking-widest mb-4">Screenshot &amp; Share</p>

        <div
          className="mx-5 rounded-3xl overflow-hidden mb-5"
          style={{ background: "linear-gradient(135deg, #0d0820 0%, #13102e 60%, #0d0d0f 100%)", border: "1px solid rgba(255,107,0,0.2)" }}
        >
          <div className="h-[3px] bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a]" />
          <div className="px-6 pt-5 pb-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-[10px] font-black text-white/25 uppercase tracking-widest">NEVERSKIP</p>
                <p className="text-[16px] font-bold text-white">{me.name && me.name !== "You" ? me.name : "Your Streak"}</p>
              </div>
              <span className="text-[26px]">🏋️</span>
            </div>

            <p
              className="text-[80px] font-black text-white leading-none mb-1 tabular-nums"
              style={{ textShadow: "0 0 60px rgba(255,107,0,0.5)" }}
            >
              {me.streak}
            </p>
            <p className="text-[16px] font-bold text-white/40 mb-6">day streak</p>

            <div className="flex gap-1.5 mb-5">
              {weekDays.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                  <div
                    className="w-full aspect-square rounded-lg"
                    style={d.done
                      ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }
                      : { background: "rgba(255,255,255,0.07)" }}
                  />
                  <span className="text-[9px] font-bold text-white/25">{d.label}</span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-white/20">
              {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>
          </div>
        </div>

        <div className="px-5 flex gap-3">
          <button
            onClick={share}
            className="flex-1 text-white rounded-2xl py-4 text-[16px] font-black active:opacity-80 shadow-lg shadow-orange-900/30"
            style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
          >
            Share ↗
          </button>
          <button onClick={onClose} className="px-6 bg-white/[0.08] text-white rounded-2xl py-4 text-[16px] font-bold active:opacity-70">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── First-session card (new users only) ──────────────────────────────────────

function FirstSessionCard() {
  const history = useMemo(() => getWorkoutHistory(), []);
  const checkIns = useMemo(() => getCheckInDates(), []);
  if (history.length > 0 || checkIns.length > 0) return null;

  return (
    <div
      className="rounded-3xl p-5 overflow-hidden relative"
      style={{
        background: "linear-gradient(135deg, #0d0820 0%, #13102e 55%, #1a0d0f 100%)",
        border: "1px solid rgba(255,107,0,0.18)",
      }}
    >
      <div
        className="absolute -top-8 -right-8 w-32 h-32 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(255,107,0,0.14), transparent 65%)" }}
      />
      <div className="relative">
        <p className="text-[10px] font-black text-[#ff6b00]/55 uppercase tracking-widest mb-2">Getting started</p>
        <p className="text-[18px] font-black text-white mb-1.5">Your streak starts today 🏁</p>
        <p className="text-[13px] text-white/35 leading-relaxed">
          Hold the check-in button above after your workout. Every day you show up adds to your streak.
        </p>
        <div className="flex items-center gap-5 mt-4">
          {[["🎯", "Set a goal"], ["🔥", "Build streak"], ["👥", "Join circle"]].map(([icon, label]) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="text-[12px]">{icon}</span>
              <span className="text-[11px] text-white/30">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Weekly wrap-up card ──────────────────────────────────────────────────────

function WeeklyWrapUp() {
  const history = useMemo(() => getWorkoutHistory(), []);
  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem(`wrapup-${getWeekKey()}`) === "true";
  });

  if (dismissed) return null;

  const today = new Date();
  const dow = today.getDay();
  const daysSinceMon = (dow + 6) % 7;
  const thisMonStart = new Date(today);
  thisMonStart.setDate(today.getDate() - daysSinceMon);
  thisMonStart.setHours(0, 0, 0, 0);
  const lastMonday = new Date(thisMonStart);
  lastMonday.setDate(thisMonStart.getDate() - 7);
  const lastSunday = new Date(thisMonStart);
  lastSunday.setDate(thisMonStart.getDate() - 1);
  lastSunday.setHours(23, 59, 59, 999);

  const lastWeek = history.filter(
    (s) => s.date >= lastMonday.getTime() && s.date <= lastSunday.getTime(),
  );

  // Nothing to recap — don't show the card
  if (lastWeek.length === 0) return null;

  const totalMins = lastWeek.reduce((a, s) => a + (s.durationMin ?? 0), 0);

  function dismiss() {
    localStorage.setItem(`wrapup-${getWeekKey()}`, "true");
    setDismissed(true);
  }

  const headline =
    lastWeek.length >= 5 ? "You crushed it 🔥"
    : lastWeek.length >= 3 ? "Solid week 💪"
    : lastWeek.length >= 1 ? "Good start 📈"
    : "";

  // Mini day bar — which days of last week had sessions
  const dayLabels = ["M", "T", "W", "T", "F", "S", "S"];
  const sessionDays = new Set(
    lastWeek.map((s) => {
      const d = new Date(s.date);
      return ((d.getDay() + 6) % 7); // 0=Mon … 6=Sun
    }),
  );

  return (
    <div
      className="relative rounded-3xl p-5 overflow-hidden animate-fade-in"
      style={{
        background: "linear-gradient(135deg, #0d1a14 0%, #0a1610 55%, #161618 100%)",
        border: "1px solid rgba(52,199,89,0.18)",
      }}
    >
      <div
        className="absolute -top-8 -right-8 w-32 h-32 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(52,199,89,0.14), transparent 65%)" }}
      />
      <button
        onClick={dismiss}
        className="absolute top-4 right-4 text-white/20 text-[20px] leading-none w-7 h-7 flex items-center justify-center active:opacity-60"
      >
        ×
      </button>

      <div className="relative">
        <p className="text-[10px] font-black text-[#34c759]/55 uppercase tracking-widest mb-1.5">Last Week</p>
        <p className="text-[18px] font-black text-white mb-4">{headline}</p>

        {/* Mini day chart */}
        <div className="flex items-end gap-1.5 mb-4">
          {dayLabels.map((label, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 flex-1">
              <div
                className="w-full rounded-md"
                style={{
                  height: sessionDays.has(i) ? 28 : 10,
                  background: sessionDays.has(i)
                    ? "linear-gradient(to top, #34c759, #28a745)"
                    : "rgba(255,255,255,0.06)",
                  transition: "height 0.3s ease",
                }}
              />
              <span className="text-[8px] font-black text-white/20">{label}</span>
            </div>
          ))}
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-5">
          <div>
            <p className="text-[28px] font-black text-white leading-none">{lastWeek.length}</p>
            <p className="text-[11px] text-white/30 mt-0.5">sessions</p>
          </div>
          <div className="w-px h-7 bg-white/10" />
          <div>
            <p className="text-[28px] font-black text-white leading-none">{totalMins}</p>
            <p className="text-[11px] text-white/30 mt-0.5">minutes</p>
          </div>
          <div className="w-px h-7 bg-white/10" />
          <div>
            <p className="text-[28px] font-black text-white leading-none">{Math.round(totalMins / lastWeek.length)}</p>
            <p className="text-[11px] text-white/30 mt-0.5">avg / session</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Week dots ────────────────────────────────────────────────────────────────

function WeekDots({ todayCheckedIn }: { todayCheckedIn: boolean }) {
  const checkInDates = useMemo(() => getCheckInDates(), []);

  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);

  const dow = todayMidnight.getDay();
  const monday = new Date(todayMidnight);
  monday.setDate(todayMidnight.getDate() - ((dow + 6) % 7));

  const LABELS = ["M", "T", "W", "T", "F", "S", "S"];
  const dayDates = LABELS.map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });

  const checkedSet = useMemo(() => {
    const s = new Set(checkInDates.map(ts => {
      const d = new Date(ts);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }));
    if (todayCheckedIn) s.add(todayMidnight.getTime());
    return s;
  }, [checkInDates, todayCheckedIn]);

  return (
    <div className="flex items-end justify-between px-1 mb-8">
      {dayDates.map((date, i) => {
        const isToday = date.getTime() === todayMidnight.getTime();
        const checked = checkedSet.has(date.getTime());
        const future = date > todayMidnight;
        return (
          <div key={i} className="flex flex-col items-center gap-2">
            <span className={`text-[9px] font-black uppercase tracking-widest ${isToday ? "text-white/50" : "text-white/15"}`}>
              {LABELS[i]}
            </span>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 ${
              checked ? "shadow-lg shadow-orange-900/50" : ""
            }`}
              style={checked
                ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }
                : isToday
                  ? { border: "1.5px dashed rgba(255,255,255,0.2)" }
                  : future
                    ? { background: "rgba(255,255,255,0.03)" }
                    : { background: "rgba(255,255,255,0.07)" }
              }
            >
              {checked && <span className="text-[11px] font-black text-white">✓</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Post check-in: month calendar + milestone ────────────────────────────────

const STREAK_MILESTONES = [7, 14, 30, 50, 100, 365];

function PostCheckInInsight({
  streak,
  skipPassUsedToday,
  todayDurationMin,
}: {
  streak: number;
  skipPassUsedToday: boolean;
  todayDurationMin: number | null;
}) {
  const checkInDates = useMemo(() => getCheckInDates(), []);

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const monthName = today.toLocaleString("default", { month: "long" });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Mon-based

  const checkedSet = useMemo(() => {
    const s = new Set(checkInDates.map(ts => {
      const d = new Date(ts);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }));
    // Today is always checked in when this component renders
    const todayMid = new Date(today);
    todayMid.setHours(0, 0, 0, 0);
    s.add(todayMid.getTime());
    return s;
  }, [checkInDates]);

  const todayMidTs = (() => { const d = new Date(today); d.setHours(0,0,0,0); return d.getTime(); })();

  const totalThisMonth = Array.from({ length: daysInMonth }, (_, i) => {
    const d = new Date(year, month, i + 1);
    return checkedSet.has(d.getTime());
  }).filter(Boolean).length;

  const nextMilestone = STREAK_MILESTONES.find(m => m > streak);
  const daysToNext = nextMilestone ? nextMilestone - streak : null;

  // Grid cells: nulls for leading empty slots, then day numbers
  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="flex flex-col gap-3 w-full animate-fade-in">
      {/* Status line */}
      <div className="flex items-center justify-center gap-2">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
          style={{ background: "rgba(52,199,89,0.12)", border: "1.5px solid rgba(52,199,89,0.25)" }}
        >
          <span className="text-xs">✅</span>
        </div>
        <p className="text-[14px] font-bold text-white">
          {skipPassUsedToday ? "Streak frozen ❄️" : "You showed up"}
        </p>
        {!skipPassUsedToday && todayDurationMin != null && todayDurationMin > 0 && (
          <span className="text-[12px] text-white/35">· {todayDurationMin} min</span>
        )}
      </div>

      {/* Month calendar */}
      <div
        className="rounded-2xl px-4 pt-3.5 pb-4"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
      >
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-[11px] font-black text-white/25 uppercase tracking-widest">{monthName}</p>
          <span className="text-[11px] font-bold text-white/40">{totalThisMonth} / {daysInMonth} days</span>
        </div>

        {/* Day-of-week labels */}
        <div className="grid grid-cols-7 mb-1">
          {["M","T","W","T","F","S","S"].map((l, i) => (
            <div key={i} className="flex justify-center">
              <span className="text-[8px] font-black text-white/15">{l}</span>
            </div>
          ))}
        </div>

        {/* Day dots */}
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((day, i) => {
            if (day === null) return <div key={i} />;
            const ts = new Date(year, month, day).getTime();
            const isToday = ts === todayMidTs;
            const isFuture = ts > todayMidTs;
            const checked = checkedSet.has(ts);
            return (
              <div key={i} className="flex justify-center">
                <div
                  className="w-[26px] h-[26px] rounded-full flex items-center justify-center"
                  style={checked
                    ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }
                    : isToday
                      ? { border: "1.5px dashed rgba(255,255,255,0.25)" }
                      : isFuture
                        ? { background: "rgba(255,255,255,0.02)" }
                        : { background: "rgba(255,255,255,0.06)" }
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Next milestone */}
      {daysToNext && (
        <div
          className="flex items-center gap-3 px-4 py-3 rounded-2xl"
          style={{ background: "rgba(255,107,0,0.07)", border: "1px solid rgba(255,107,0,0.13)" }}
        >
          <span className="text-lg shrink-0">🎯</span>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] text-white/50 leading-snug">
              <span className="font-black text-white">{daysToNext} more day{daysToNext !== 1 ? "s" : ""}</span>
              {" "}to your <span className="text-[#ff8c40] font-bold">{nextMilestone}-day streak</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const { me, members, setActiveTab, hasCircle, openCheckIn, unreadNotifCount, skipPassCount, skipPassUsedToday, useSkipPass, meHeadingIn, broadcastHeadingIn, trialDaysLeft, trialExpired } = useApp();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeLeft = useCountdown();

  const checkedIn = me.todayStatus === "checked-in";
  const displayName = me.name && me.name !== "You" ? me.name : null;
  const hasWorkout = getWorkoutHistory().length > 0;
  const fireTier = getFireTier(me.streak);

  function startHold() {
    if (checkedIn) return;
    const startTime = Date.now();
    progressTimer.current = setInterval(() => {
      setHoldProgress(Math.min(100, ((Date.now() - startTime) / 800) * 100));
    }, 16);
    holdTimer.current = setTimeout(() => {
      clearInterval(progressTimer.current!);
      setHoldProgress(100);
      hapticHeavy();
      openCheckIn();
      setTimeout(() => setHoldProgress(0), 300);
    }, 800);
  }

  function cancelHold() {
    if (holdTimer.current) { clearTimeout(holdTimer.current); holdTimer.current = null; }
    if (progressTimer.current) { clearInterval(progressTimer.current); progressTimer.current = null; }
    setHoldProgress(0);
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar relative bg-[#0d0d0f]">
      {showNotifs && <NotifSheet onClose={() => setShowNotifs(false)} />}
      {showShare && <ShareStreakModal onClose={() => setShowShare(false)} />}

      {/* ── HERO ── */}
      <div className="relative overflow-hidden px-5 pt-4 pb-10 bg-[#0c0b14]">

        {/* Background blobs — purple + orange, always on */}
        <div className="absolute inset-0 pointer-events-none select-none">
          <div
            className="absolute -top-28 -left-20 w-80 h-80 rounded-full animate-blob-1"
            style={{ background: "radial-gradient(circle, rgba(107,33,168,0.28) 0%, transparent 65%)" }}
          />
          <div
            className="absolute -top-10 -right-16 w-64 h-64 rounded-full animate-blob-2"
            style={{ background: "radial-gradient(circle, rgba(255,107,0,0.18) 0%, transparent 65%)" }}
          />
          <div
            className="absolute -bottom-16 left-1/2 -translate-x-1/2 w-72 h-40 rounded-full"
            style={{ background: "radial-gradient(circle, rgba(255,59,122,0.08) 0%, transparent 70%)" }}
          />
        </div>

        {/* Top bar */}
        <div className="relative flex items-center mb-8">
          <button onClick={() => setActiveTab("settings")} className="active:opacity-70 shrink-0">
            <Avatar photo={me.profilePhotoUrl} initials={me.initials} color={me.color} size={38} />
          </button>
          <div className="flex-1" />
          {!trialExpired && trialDaysLeft <= 7 && (
            <button
              onClick={() => setActiveTab("circle")}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1 mr-2 active:opacity-70"
              style={{ background: "rgba(255,107,0,0.12)", border: "1px solid rgba(255,107,0,0.25)" }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-[#ff6b00]" />
              <span className="text-[10px] font-black text-[#ff6b00]">{trialDaysLeft}d left</span>
            </button>
          )}
          <button
            onClick={() => setShowNotifs(true)}
            className="relative w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center active:opacity-70"
          >
            <BellIcon className="w-4 h-4 text-white/50" />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] rounded-full bg-[#ff3b30] text-white text-[9px] font-black flex items-center justify-center px-0.5">
                {unreadNotifCount > 9 ? "9+" : unreadNotifCount}
              </span>
            )}
          </button>
        </div>

        {/* Streak number */}
        {me.streak > 0 && (
          <div className="relative flex flex-col items-center mb-4">
            <p
              className="text-[76px] font-black text-white leading-none tabular-nums"
              style={{ textShadow: "0 0 80px rgba(255,107,0,0.45)" }}
            >
              <AnimatedNumber value={me.streak} />
            </p>
            <span className="text-[12px] font-bold text-white/30 tracking-widest uppercase mt-1">day streak</span>
            {fireTier && (
              <p className="text-[11px] font-black tracking-[0.2em] uppercase mt-1.5 animate-fade-in" style={{ color: fireTier.color }}>
                {fireTier.icons} {fireTier.label}
              </p>
            )}
            <button
              onClick={() => setShowShare(true)}
              className="mt-2.5 flex items-center gap-1 bg-white/[0.06] border border-white/[0.08] rounded-full px-3 py-1.5 active:opacity-60 transition-opacity"
            >
              <span className="text-[11px] font-bold text-white/40">Share</span>
              <span className="text-[11px] text-white/25">↗</span>
            </button>
          </div>
        )}

        {/* Greeting */}
        <div className="relative text-center mb-6">
          <p className="text-[11px] text-white/20 mb-1 tracking-widest uppercase">{getGreeting()}</p>
          {checkedIn ? (
            <h1 className="text-[22px] font-black text-white tracking-tight">
              {skipPassUsedToday
                ? "Streak frozen ❄️"
                : displayName ? `${displayName} showed up 💪` : "You showed up 💪"}
            </h1>
          ) : (
            <h1 className="text-[22px] font-black text-white tracking-tight">
              {displayName
                ? `${displayName} 👋`
                : hasCircle ? "Your circle is watching." : "Show up. Build the streak."}
            </h1>
          )}
        </div>

        {/* Week dots */}
        <WeekDots todayCheckedIn={checkedIn} />

        {/* Main action area */}
        <div className="relative">
          {checkedIn ? (
            <PostCheckInInsight
              streak={me.streak}
              skipPassUsedToday={skipPassUsedToday}
              todayDurationMin={me.todayDurationMin}
            />
          ) : (
            <>
              {/* Hold-to-check-in button */}
              <div className="flex justify-center">
                <div className="relative w-44 h-44 select-none">
                  <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 176 176">
                    <circle
                      cx="88" cy="88" r="82"
                      fill="none"
                      stroke="rgba(255,255,255,0.95)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 82}
                      strokeDashoffset={2 * Math.PI * 82 * (1 - holdProgress / 100)}
                      style={{ transition: holdProgress === 0 ? "stroke-dashoffset 0.2s ease" : "none" }}
                    />
                  </svg>
                  <button
                    onPointerDown={startHold}
                    onPointerUp={cancelHold}
                    onPointerLeave={cancelHold}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`w-full h-full rounded-full flex flex-col items-center justify-center transition-transform ${holdProgress > 0 ? "scale-95" : "animate-pulse-orange"}`}
                    style={{ background: timeLeft?.urgent
                      ? `linear-gradient(135deg, #cc2200 0%, #ff3b30 100%)`
                      : `linear-gradient(135deg, #ff6b00 0%, #ff3b7a 100%)` }}
                  >
                    {holdProgress > 0 ? (
                      <>
                        <span className="text-[11px] font-black text-white/60 tracking-[0.2em] uppercase mb-1">holding…</span>
                        <span className="text-[20px] font-black text-white">{Math.round(holdProgress)}%</span>
                      </>
                    ) : (
                      <>
                        {/* Barbell icon */}
                        <svg width="44" height="20" viewBox="0 0 44 20" fill="none" className="mb-2.5">
                          {/* Left plate */}
                          <rect x="0" y="4" width="6" height="12" rx="1.5" fill="rgba(255,255,255,0.9)" />
                          <rect x="5" y="2" width="4" height="16" rx="1" fill="white" />
                          {/* Bar */}
                          <rect x="9" y="8.5" width="26" height="3" rx="1.5" fill="white" />
                          {/* Right plate */}
                          <rect x="35" y="2" width="4" height="16" rx="1" fill="white" />
                          <rect x="38" y="4" width="6" height="12" rx="1.5" fill="rgba(255,255,255,0.9)" />
                        </svg>
                        <span className="text-[10px] font-black text-white/60 tracking-[0.2em] uppercase">hold to</span>
                        <span className="text-[18px] font-black text-white tracking-widest mt-0.5">CHECK IN</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Countdown or hint */}
              {timeLeft ? (
                <p className={`text-[12px] font-bold text-center mt-4 ${timeLeft.urgent ? "text-[#ff3b30] animate-danger-pulse" : "text-white/30"}`}>
                  {timeLeft.urgent ? "⚠️ " : ""}{timeLeft.h > 0 ? `${timeLeft.h}h ` : ""}{timeLeft.m}m left · streak at risk
                </p>
              ) : (
                <p className="text-[10px] text-white/15 text-center mt-4 tracking-widest uppercase">
                  Hold the button to check in
                </p>
              )}

              {/* "I'm heading in" — only when in a circle */}
              {hasCircle && (
                <div className="flex justify-center mt-4">
                  {meHeadingIn ? (
                    <div className="flex items-center gap-2 animate-fade-in">
                      <span className="text-[13px] animate-pulse">🏃</span>
                      <span className="text-[12px] font-bold text-[#ff9500]">On your way</span>
                      <span className="text-[11px] text-white/25">· circle notified</span>
                    </div>
                  ) : (
                    <button
                      onClick={broadcastHeadingIn}
                      className="flex items-center gap-2 rounded-full px-5 py-2.5 active:opacity-60 transition-opacity"
                      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
                    >
                      <span className="text-[14px]">🏋️</span>
                      <span className="text-[13px] font-bold text-white/60">I'm heading in</span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── CARDS ── */}
      <div className="px-4 mt-4 flex flex-col gap-3 pb-8">

        {/* Streak freeze — urgent, show first */}
        {!checkedIn && skipPassCount > 0 && (
          <div
            className="rounded-3xl px-5 py-4 flex items-center gap-3.5 animate-fade-in"
            style={{ background: "linear-gradient(135deg, #0a1a24, #081318)", border: "1px solid rgba(100,216,255,0.15)" }}
          >
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 text-xl"
              style={{ background: "rgba(100,216,255,0.08)" }}>
              ❄️
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-bold text-white">Streak Freeze</p>
              <p className="text-[12px] text-white/35">
                {skipPassCount} pass{skipPassCount !== 1 ? "es" : ""} available · streak won't break
              </p>
            </div>
            <button
              onClick={useSkipPass}
              className="bg-[#007aff] text-white rounded-xl px-4 py-2 text-[13px] font-bold active:opacity-70 shrink-0"
            >
              Use
            </button>
          </div>
        )}

        {/* New user — shown only on first day, no history */}
        <FirstSessionCard />

        {/* Circle — social pressure first */}
        {hasCircle && members.length > 0 && (
          <div className="bg-[#1c1c1e] rounded-3xl px-5 py-4">
            <CircleStrip members={members} onTap={() => setActiveTab("circle")} />
          </div>
        )}

        {/* Last week recap — only shows when last week had sessions */}
        <WeeklyWrapUp />

        {/* Last workout */}
        <div className="bg-[#1c1c1e] rounded-3xl px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] font-bold text-white/30 uppercase tracking-widest">Last Workout</p>
            <button onClick={() => setActiveTab("log")} className="text-[12px] font-bold text-[#ff8c40] active:opacity-60">
              + Log
            </button>
          </div>
          {hasWorkout ? (
            <LastWorkout onTap={() => setActiveTab("progress")} />
          ) : (
            <button onClick={() => setActiveTab("log")} className="w-full flex items-center gap-3 active:opacity-70">
              <div className="w-9 h-9 rounded-xl bg-white/[0.05] flex items-center justify-center text-base shrink-0">💪</div>
              <p className="text-[13px] text-white/25">Tap + Log to track your first session</p>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
