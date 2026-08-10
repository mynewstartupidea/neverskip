import { useMemo, useState } from "react";
import { useApp } from "../context/AppContext";
import { getWorkoutHistory } from "../lib/workoutStorage";
import type { WorkoutSession } from "../types";

// ── Epley 1RM formula (scientifically validated) ──────────────────────────────
// weight × (1 + reps/30) — most widely cited in sports science literature
function epley1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight);
  return Math.round(weight * (1 + reps / 30));
}

// ── Date helpers ───────────────────────────────────────────────────────────────

function startOfWeekMonday(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  const dow = r.getDay();
  r.setDate(r.getDate() - (dow === 0 ? 6 : dow - 1));
  return r;
}

// ── Analytics computations ─────────────────────────────────────────────────────

interface PREntry {
  name: string;
  bestWeight: number;
  bestReps: number;
  oneRM: number;
  date: number;
}

function computePRs(history: WorkoutSession[]): PREntry[] {
  const map = new Map<string, PREntry>();
  for (const session of history) {
    for (const ex of session.exercises) {
      for (const set of ex.sets) {
        const est = epley1RM(set.weightKg, set.reps);
        const curr = map.get(ex.name);
        if (!curr || est > curr.oneRM) {
          map.set(ex.name, {
            name: ex.name,
            bestWeight: set.weightKg,
            bestReps: set.reps,
            oneRM: est,
            date: session.date,
          });
        }
      }
    }
  }
  return [...map.values()].sort((a, b) => b.oneRM - a.oneRM);
}

interface WeekVolume {
  label: string;       // "Jul 14"
  volume: number;      // kg lifted
  sessions: number;
  isCurrent: boolean;
}

function computeWeeklyVolume(history: WorkoutSession[], weeksBack = 8): WeekVolume[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentWeekStart = startOfWeekMonday(today);

  return Array.from({ length: weeksBack }, (_, i) => {
    const weekStart = new Date(currentWeekStart);
    weekStart.setDate(currentWeekStart.getDate() - (weeksBack - 1 - i) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const weekSessions = history.filter(s => s.date >= weekStart.getTime() && s.date < weekEnd.getTime());
    const volume = weekSessions.reduce((acc, s) =>
      acc + s.exercises.reduce((a2, ex) =>
        a2 + ex.sets.reduce((a3, set) => a3 + set.reps * set.weightKg, 0), 0), 0);

    return {
      label: `${weekStart.toLocaleString("en-US", { month: "short" })} ${weekStart.getDate()}`,
      volume: Math.round(volume),
      sessions: weekSessions.length,
      isCurrent: i === weeksBack - 1,
    };
  });
}

function computeTopExercises(history: WorkoutSession[]): Array<{ name: string; count: number }> {
  const freq = new Map<string, number>();
  for (const s of history) {
    for (const ex of s.exercises) {
      freq.set(ex.name, (freq.get(ex.name) ?? 0) + 1);
    }
  }
  return [...freq.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

// ── Volume trend chart (8 weeks) ───────────────────────────────────────────────

function VolumeTrend({ weeks }: { weeks: WeekVolume[] }) {
  const maxVol = Math.max(...weeks.map(w => w.volume), 1000);
  const BAR_H = 60;
  const currentVol = weeks[weeks.length - 1]?.volume ?? 0;
  const prevVol = weeks[weeks.length - 2]?.volume ?? 0;
  const volDelta = currentVol - prevVol;

  return (
    <div>
      <div className="flex items-end justify-between mb-1">
        <div>
          <p className="text-[11px] font-black text-white/25 uppercase tracking-widest">Weekly Volume</p>
          <p className="text-[9px] text-white/20 mt-0.5">Total kg lifted per week</p>
        </div>
        {prevVol > 0 && (
          <div className="text-right">
            <p className={`text-[13px] font-black ${volDelta >= 0 ? "text-[#34c759]" : "text-[#ff3b30]"}`}>
              {volDelta >= 0 ? "+" : ""}
              {Math.abs(volDelta) >= 1000
                ? `${(Math.abs(volDelta) / 1000).toFixed(1)}t`
                : `${Math.abs(volDelta)}kg`}
            </p>
            <p className="text-[9px] text-white/20">vs last week</p>
          </div>
        )}
      </div>

      <div className="flex items-end gap-1 mt-3" style={{ height: `${BAR_H + 20}px` }}>
        {weeks.map((w, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 flex-1">
            <div className="w-full flex items-end" style={{ height: `${BAR_H}px` }}>
              <div className="w-full rounded-sm transition-all duration-700"
                style={{
                  height: w.volume > 0 ? `${Math.max(4, (w.volume / maxVol) * BAR_H)}px` : "3px",
                  background: w.isCurrent
                    ? "linear-gradient(to top, #ff6b00, #ff3b7a)"
                    : w.volume > 0
                      ? "rgba(255,107,0,0.35)"
                      : "rgba(255,255,255,0.05)",
                  boxShadow: w.isCurrent && w.volume > 0 ? "0 2px 12px rgba(255,107,0,0.4)" : undefined,
                }}
              />
            </div>
            <span className={`text-[8px] font-bold ${w.isCurrent ? "text-[#ff8c40]" : "text-white/15"}`}>
              {w.label}
            </span>
          </div>
        ))}
      </div>

      {/* Volume summary row */}
      <div className="flex gap-4 mt-3 pt-3 border-t border-white/[0.06]">
        <div>
          <p className="text-[15px] font-black text-white leading-none">
            {currentVol >= 1000 ? `${(currentVol / 1000).toFixed(1)}t` : `${currentVol}kg`}
          </p>
          <p className="text-[9px] text-white/25 mt-0.5 uppercase tracking-widest">This week</p>
        </div>
        <div className="w-px bg-white/[0.06]" />
        <div>
          <p className="text-[15px] font-black text-white leading-none">
            {weeks[weeks.length - 1]?.sessions ?? 0}
          </p>
          <p className="text-[9px] text-white/25 mt-0.5 uppercase tracking-widest">Sessions</p>
        </div>
        <div className="w-px bg-white/[0.06]" />
        <div>
          <p className="text-[15px] font-black text-white leading-none">
            {weeks.reduce((a, w) => a + w.sessions, 0)}
          </p>
          <p className="text-[9px] text-white/25 mt-0.5 uppercase tracking-widest">8-week total</p>
        </div>
      </div>
    </div>
  );
}

// ── Consistency heatmap ───────────────────────────────────────────────────────

function HeatMap({ workoutDates }: { workoutDates: Set<number> }) {
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  }
  function nextMonth() {
    if (isCurrentMonth) return;
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  }

  const firstDow = useMemo(() => (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7, [viewYear, viewMonth]);
  const daysInMonth = useMemo(() => new Date(viewYear, viewMonth + 1, 0).getDate(), [viewYear, viewMonth]);

  const monthCheckins = useMemo(() => {
    let n = 0;
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(viewYear, viewMonth, i);
      d.setHours(0, 0, 0, 0);
      if (workoutDates.has(d.getTime())) n++;
    }
    return n;
  }, [viewYear, viewMonth, daysInMonth, workoutDates]);

  const monthLabel = new Date(viewYear, viewMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-[11px] font-black text-white/25 uppercase tracking-widest">Consistency</p>
        <div className="flex items-center gap-1.5">
          <button onClick={prevMonth}
            className="w-7 h-7 rounded-full bg-white/[0.07] flex items-center justify-center text-white/40 active:opacity-60 text-[18px] leading-none">
            ‹
          </button>
          <span className="text-[12px] font-bold text-white w-[128px] text-center">{monthLabel}</span>
          <button onClick={nextMonth} disabled={isCurrentMonth}
            className="w-7 h-7 rounded-full bg-white/[0.07] flex items-center justify-center text-white/40 active:opacity-60 disabled:opacity-20 text-[18px] leading-none">
            ›
          </button>
        </div>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DAY_LABELS.map((d, i) => (
          <div key={i} className="text-[9px] font-black text-white/20 uppercase text-center tracking-wide">{d}</div>
        ))}
      </div>

      {/* Calendar cells */}
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDow }, (_, i) => <div key={`pad-${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const dayNum = i + 1;
          const date = new Date(viewYear, viewMonth, dayNum);
          date.setHours(0, 0, 0, 0);
          const ts = date.getTime();
          const isWorked = workoutDates.has(ts);
          const isToday = ts === today.getTime();
          const isFuture = date > today;

          return (
            <div key={dayNum} className="aspect-square rounded-lg flex items-center justify-center"
              style={{
                background: isWorked
                  ? "linear-gradient(135deg, #ff6b00, #ff3b7a)"
                  : isToday
                    ? "rgba(255,255,255,0.10)"
                    : isFuture
                      ? "rgba(255,255,255,0.02)"
                      : "rgba(255,255,255,0.05)",
                boxShadow: isWorked ? "0 2px 8px rgba(255,107,0,0.35)" : undefined,
                border: isToday && !isWorked ? "1.5px solid rgba(255,255,255,0.18)" : undefined,
              }}>
              <span className={`text-[10px] font-bold leading-none ${
                isWorked ? "text-white"
                : isToday ? "text-white/70"
                : isFuture ? "text-white/10"
                : "text-white/25"
              }`}>{dayNum}</span>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/[0.06]">
        <span className="text-[11px] text-white/25">{monthCheckins} workout{monthCheckins !== 1 ? "s" : ""} this month</span>
        <span className={`text-[11px] font-bold ${
          monthCheckins >= 20 ? "text-[#34c759]"
          : monthCheckins >= 10 ? "text-[#ff9500]"
          : "text-white/25"
        }`}>{Math.round((monthCheckins / daysInMonth) * 100)}% consistency</span>
      </div>
    </div>
  );
}

// ── PR board ───────────────────────────────────────────────────────────────────

function PRBoard({ prs }: { prs: PREntry[] }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? prs : prs.slice(0, 5);

  if (prs.length === 0) {
    return (
      <div className="flex flex-col items-center py-6 gap-2">
        <p className="text-[13px] font-bold text-white/20">No lifts logged yet</p>
        <p className="text-[11px] text-white/15">Log a workout to see your PRs here</p>
      </div>
    );
  }

  return (
    <div>
      {shown.map((pr, i) => {
        const pct = Math.round((pr.oneRM / (prs[0]?.oneRM ?? 1)) * 100);
        return (
          <div key={pr.name} className={`flex items-center gap-3 py-2.5 ${i < shown.length - 1 ? "border-b border-white/[0.04]" : ""}`}>
            {/* Rank */}
            <span className="text-[11px] font-black text-white/20 w-4 shrink-0 tabular-nums">{i + 1}</span>
            {/* Name + bar */}
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-bold text-white truncate mb-1">{pr.name}</p>
              <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${pct}%`,
                    background: i === 0 ? "linear-gradient(to right, #ff6b00, #ff3b7a)" : "rgba(255,107,0,0.4)",
                  }}
                />
              </div>
            </div>
            {/* Stats */}
            <div className="text-right shrink-0">
              <p className="text-[13px] font-black text-white">{pr.bestWeight}kg<span className="text-white/25 font-bold text-[10px]"> ×{pr.bestReps}</span></p>
              <p className="text-[10px] text-white/30 mt-0.5">est. 1RM <span className="text-[#ff8c40] font-bold">{pr.oneRM}kg</span></p>
            </div>
          </div>
        );
      })}
      {prs.length > 5 && (
        <button onClick={() => setExpanded(v => !v)}
          className="w-full text-center pt-3 text-[12px] font-bold text-white/25 active:text-white/50 transition-colors">
          {expanded ? "Show less ↑" : `Show ${prs.length - 5} more ↓`}
        </button>
      )}
    </div>
  );
}

// ── Session detail sheet ───────────────────────────────────────────────────────

function SessionDetailSheet({ session, onClose }: { session: WorkoutSession; onClose: () => void }) {
  const totalVolume = session.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.reps * s.weightKg, 0), 0);
  const totalSets = session.exercises.reduce((a, e) => a + e.sets.length, 0);

  return (
    <div className="absolute inset-0 z-40 flex items-end">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full bg-[#1c1c1e] rounded-t-[28px] max-h-[88%] flex flex-col animate-sheet-up">
        <div className="shrink-0 pt-4 pb-3 px-5 border-b border-white/[0.08]">
          <div className="w-9 h-1 bg-white/15 rounded-full mx-auto mb-4" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[17px] font-black text-white">
                {new Date(session.date).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
              </p>
              <p className="text-[13px] text-white/40 mt-0.5">
                {new Date(session.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            <button onClick={onClose} className="text-[#007aff] text-[15px] font-semibold shrink-0 ml-3">Done</button>
          </div>
          <div className="flex gap-4 mt-3">
            {[
              { val: `${session.durationMin}m`, label: "Duration" },
              { val: session.exercises.length, label: "Exercises" },
              { val: totalSets, label: "Sets" },
              ...(totalVolume > 0 ? [{ val: totalVolume >= 1000 ? `${(totalVolume / 1000).toFixed(1)}t` : `${Math.round(totalVolume)}kg`, label: "Volume" }] : []),
            ].map((item, i, arr) => (
              <div key={item.label} className="flex items-center gap-4">
                <div>
                  <p className="text-[18px] font-black text-white leading-none">{item.val}</p>
                  <p className="text-[10px] text-white/30 uppercase tracking-widest mt-0.5">{item.label}</p>
                </div>
                {i < arr.length - 1 && <div className="w-px h-8 bg-white/[0.07]" />}
              </div>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 flex flex-col gap-3">
          {session.exercises.map(ex => {
            const exVol = ex.sets.reduce((a, s) => a + s.reps * s.weightKg, 0);
            const bestSet = ex.sets.reduce((best, s) => epley1RM(s.weightKg, s.reps) > epley1RM(best.weightKg, best.reps) ? s : best, ex.sets[0]);
            return (
              <div key={ex.name} className="bg-[#2c2c2e] rounded-2xl p-3.5">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[14px] font-bold text-white">{ex.name}</p>
                  <div className="text-right">
                    {exVol > 0 && <p className="text-[11px] font-black text-[#ff8c40]">{Math.round(exVol)}kg vol</p>}
                    {bestSet && <p className="text-[10px] text-white/25">est. 1RM {epley1RM(bestSet.weightKg, bestSet.reps)}kg</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3 mb-1.5 px-0.5">
                  <span className="text-[9px] font-bold text-white/20 w-7">Set</span>
                  <span className="text-[9px] font-bold text-white/20 flex-1 text-center">Reps</span>
                  <span className="w-4" />
                  <span className="text-[9px] font-bold text-white/20 flex-1 text-center">Weight</span>
                  <span className="text-[9px] font-bold text-white/20 w-14 text-right">1RM est.</span>
                </div>
                {ex.sets.map((s, i) => (
                  <div key={i} className="flex items-center gap-3 py-1 border-b border-white/[0.04] last:border-0">
                    <span className="text-[11px] font-bold text-white/25 w-7">S{i + 1}</span>
                    <span className="text-[13px] font-black text-white flex-1 text-center">{s.reps}</span>
                    <span className="text-white/15 w-4 text-center text-[11px]">×</span>
                    <span className="text-[13px] font-black text-white flex-1 text-center">{s.weightKg}kg</span>
                    <span className="text-[11px] font-bold text-white/30 w-14 text-right">{epley1RM(s.weightKg, s.reps)}kg</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Session card ───────────────────────────────────────────────────────────────

function SessionCard({ session }: { session: WorkoutSession }) {
  const [open, setOpen] = useState(false);
  const vol = Math.round(session.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.reps * s.weightKg, 0), 0));
  const totalSets = session.exercises.reduce((a, e) => a + e.sets.length, 0);
  const d = Math.floor((Date.now() - session.date) / 86_400_000);
  const relLabel = d === 0 ? "Today" : d === 1 ? "Yesterday" : null;

  return (
    <>
      <button
        onClick={() => session.exercises.length > 0 && setOpen(true)}
        className="w-full text-left flex items-center gap-3 py-3 border-b border-white/[0.05] last:border-0 active:opacity-70"
      >
        <div className="w-9 h-9 rounded-2xl flex items-center justify-center text-sm shrink-0"
          style={{ background: "linear-gradient(135deg, rgba(255,107,0,0.18), rgba(255,59,122,0.10))" }}>
          💪
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-[13px] font-black text-white">
              {new Date(session.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
            </p>
            {relLabel && (
              <span className="text-[10px] font-bold text-[#ff8c40] bg-[#ff6b00]/10 rounded-full px-2 py-0.5">{relLabel}</span>
            )}
          </div>
          <p className="text-[11px] text-white/30 truncate">
            {session.exercises.length > 0
              ? session.exercises.slice(0, 2).map(e => e.name).join(" · ") + (session.exercises.length > 2 ? ` +${session.exercises.length - 2}` : "")
              : "No exercises logged"}
          </p>
          <p className="text-[10px] text-white/20 mt-0.5">
            {new Date(session.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {totalSets} set{totalSets !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="text-right shrink-0 flex flex-col items-end gap-0.5">
          <span className="text-[13px] font-black text-white">{session.durationMin}m</span>
          {vol > 0 && <span className="text-[10px] font-bold text-white/25">{vol >= 1000 ? `${(vol / 1000).toFixed(1)}t` : `${vol}kg`}</span>}
        </div>
      </button>
      {open && <SessionDetailSheet session={session} onClose={() => setOpen(false)} />}
    </>
  );
}

// ── Progress empty state ───────────────────────────────────────────────────────

const GHOST_BARS = [28, 52, 38, 65, 44, 72, 55];
const GHOST_PRS  = ["Bench Press", "Squat", "Deadlift"];

function ProgressEmptyState({ onLog }: { onLog: () => void }) {
  return (
    <div className="px-4 pt-2 pb-10">

      <div className="mb-5">
        <p className="text-[21px] font-black text-white leading-[1.2] mb-1.5">
          Log a workout.<br />Watch this come alive.
        </p>
        <p className="text-[13px] text-white/35 leading-relaxed">
          Every session fills in your strength dashboard. One log is all it takes to start.
        </p>
      </div>

      {/* Ghost PR board */}
      <div className="bg-[#1c1c1e] rounded-3xl p-4 mb-3 relative overflow-hidden">
        <div className="absolute inset-0 bg-[#0d0d0f]/30 pointer-events-none rounded-3xl" />
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-black text-white/20 uppercase tracking-widest">Strength · PRs</p>
          <span className="text-[9px] font-bold text-[#ff6b00]/60 bg-[#ff6b00]/10 rounded-full px-2 py-0.5 uppercase tracking-wide">Unlocks after 1 log</span>
        </div>
        <div className="flex flex-col gap-3">
          {GHOST_PRS.map((name) => (
            <div key={name} className="flex items-center gap-3 opacity-30">
              <div className="flex-1">
                <p className="text-[14px] font-bold text-white">{name}</p>
                <p className="text-[11px] text-white/30 mt-0.5">— kg estimated 1RM</p>
              </div>
              <div className="h-6 w-14 bg-white/10 rounded-lg" />
            </div>
          ))}
        </div>
      </div>

      {/* Ghost volume chart */}
      <div className="bg-[#1c1c1e] rounded-3xl p-4 mb-3 relative overflow-hidden">
        <div className="absolute inset-0 bg-[#0d0d0f]/30 pointer-events-none rounded-3xl" />
        <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-3">Weekly Volume</p>
        <div className="flex items-end gap-1.5 opacity-30" style={{ height: 64 }}>
          {GHOST_BARS.map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-sm bg-gradient-to-t from-[#ff6b00]/40 to-[#ff3b7a]/20"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
        <p className="text-[10px] text-white/15 mt-2 text-right">8 weeks</p>
      </div>

      {/* Ghost consistency heatmap */}
      <div className="bg-[#1c1c1e] rounded-3xl p-4 mb-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[#0d0d0f]/30 pointer-events-none rounded-3xl" />
        <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-3">Consistency Heatmap</p>
        <div className="grid grid-cols-7 gap-1 opacity-25">
          {Array.from({ length: 35 }, (_, i) => (
            <div
              key={i}
              className="aspect-square rounded-sm"
              style={{
                background: [3,7,8,10,14,15,17,21,22,24,28,29,31].includes(i)
                  ? "linear-gradient(135deg,#ff6b00,#ff3b7a)"
                  : "#2c2c2e",
              }}
            />
          ))}
        </div>
      </div>

      <button
        onClick={onLog}
        className="w-full bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a] text-white rounded-2xl py-4 text-[16px] font-black active:opacity-80 transition-opacity shadow-lg shadow-orange-900/25"
      >
        Log a workout now →
      </button>
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────────

export default function Progress() {
  const { me, setActiveTab } = useApp();
  const [history] = useState(() => getWorkoutHistory());
  const [visibleCount, setVisibleCount] = useState(10);

  const prs = useMemo(() => computePRs(history), [history]);
  const weeklyVolume = useMemo(() => computeWeeklyVolume(history, 8), [history]);
  const topExercises = useMemo(() => computeTopExercises(history), [history]);

  // One timestamp per unique day that had a workout
  const workoutDates = useMemo(() => {
    const s = new Set<number>();
    for (const session of history) {
      const d = new Date(session.date);
      d.setHours(0, 0, 0, 0);
      s.add(d.getTime());
    }
    return s;
  }, [history]);

  const weekStart = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const thisWeek = history.filter(s => s.date >= weekStart);
  const weekMin = thisWeek.reduce((a, s) => a + s.durationMin, 0);
  const totalSessions = history.length;

  return (
    <div className="h-full overflow-y-auto no-scrollbar relative bg-[#0d0d0f]">

      {/* ── HERO ── */}
      <div className="relative overflow-hidden bg-[#0c0b14] px-5 pt-5 pb-6">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 -right-16 w-64 h-64 rounded-full animate-blob-1"
            style={{ background: "radial-gradient(circle, rgba(107,33,168,0.22) 0%, transparent 65%)" }} />
          <div className="absolute top-10 -left-12 w-48 h-48 rounded-full animate-blob-2"
            style={{ background: "radial-gradient(circle, rgba(255,107,0,0.15) 0%, transparent 65%)" }} />
        </div>
        <div className="relative flex items-center mb-5">
          <h1 className="text-[24px] font-black text-white tracking-tight">Progress</h1>
        </div>
        <div className="relative flex items-end justify-between mb-1">
          <div className="shrink-0">
            <p className="text-[62px] font-black text-white leading-none tabular-nums"
              style={{ textShadow: "0 0 60px rgba(255,107,0,0.45)" }}>
              {me.streak}
            </p>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-[14px]">🔥</span>
              <span className="text-[11px] font-black text-[#ff8c40] uppercase tracking-widest">day streak</span>
            </div>
          </div>
          <div className="flex gap-4 pb-1 shrink-0">
            <div className="text-right">
              <p className="text-[22px] font-black text-white leading-none tabular-nums">{weekMin > 0 ? `${weekMin}m` : "—"}</p>
              <p className="text-[9px] font-black text-white/25 uppercase tracking-widest mt-1">This week</p>
            </div>
            <div className="text-right">
              <p className="text-[22px] font-black text-white leading-none tabular-nums">{totalSessions}</p>
              <p className="text-[9px] font-black text-white/25 uppercase tracking-widest mt-1">All time</p>
            </div>
          </div>
        </div>
      </div>

      {history.length === 0 ? (
        <ProgressEmptyState onLog={() => setActiveTab("log")} />
      ) : (<>

      {/* ── STRENGTH / PRs ── */}
      <div className="px-4 pt-3">
        <div className="bg-[#1c1c1e] rounded-3xl p-4">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] font-black text-white/25 uppercase tracking-widest">Strength · PRs</p>
            <p className="text-[10px] text-white/20">Epley 1RM estimate</p>
          </div>
          <p className="text-[10px] text-white/20 mb-3">Best set per exercise → predicted max single rep</p>
          <PRBoard prs={prs} />
        </div>
      </div>

      {/* ── VOLUME TREND ── */}
      {history.length > 0 && (
        <div className="px-4 pt-3">
          <div className="bg-[#1c1c1e] rounded-3xl p-4">
            <VolumeTrend weeks={weeklyVolume} />
          </div>
        </div>
      )}

      {/* ── TOP EXERCISES + OVERLOAD INDICATOR ── */}
      {topExercises.length > 0 && (
        <div className="px-4 pt-3">
          <div className="bg-[#1c1c1e] rounded-3xl p-4">
            <p className="text-[11px] font-black text-white/25 uppercase tracking-widest mb-3">Most Trained</p>
            {topExercises.map((ex, i) => {
              const pr = prs.find(p => p.name === ex.name);
              return (
                <div key={ex.name} className={`flex items-center gap-3 py-2.5 ${i < topExercises.length - 1 ? "border-b border-white/[0.04]" : ""}`}>
                  <span className="text-[11px] font-black text-white/20 w-4 shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-white truncate">{ex.name}</p>
                    <p className="text-[10px] text-white/25 mt-0.5">{ex.count} session{ex.count !== 1 ? "s" : ""}</p>
                  </div>
                  {pr && (
                    <div className="text-right shrink-0">
                      <p className="text-[12px] font-black text-white">{pr.bestWeight}kg</p>
                      <p className="text-[10px] text-[#ff8c40]">1RM ~{pr.oneRM}kg</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── CONSISTENCY HEATMAP ── */}
      <div className="px-4 pt-3">
        <div className="bg-[#1c1c1e] rounded-3xl p-4">
          <HeatMap workoutDates={workoutDates} />
        </div>
      </div>

      {/* ── PROGRESSIVE OVERLOAD INSIGHT ── */}
      {weeklyVolume.length >= 2 && weeklyVolume[weeklyVolume.length - 1].volume > 0 && (
        <div className="px-4 pt-3">
          <div className="rounded-2xl px-4 py-3.5"
            style={{
              background: weeklyVolume[weeklyVolume.length - 1].volume >= (weeklyVolume[weeklyVolume.length - 2].volume || 0)
                ? "linear-gradient(135deg, #0a3520, #061a10)"
                : "linear-gradient(135deg, #2a0808, #150404)",
              border: `1px solid ${weeklyVolume[weeklyVolume.length - 1].volume >= (weeklyVolume[weeklyVolume.length - 2].volume || 0) ? "rgba(52,199,89,0.2)" : "rgba(255,59,48,0.2)"}`,
            }}>
            <div className="flex items-center gap-3">
              <span className="text-[22px] leading-none">
                {weeklyVolume[weeklyVolume.length - 1].volume >= (weeklyVolume[weeklyVolume.length - 2].volume || 0) ? "📈" : "📉"}
              </span>
              <div>
                <p className="text-[12px] font-black text-white">
                  {weeklyVolume[weeklyVolume.length - 1].volume >= (weeklyVolume[weeklyVolume.length - 2].volume || 0)
                    ? "Progressive overload on track"
                    : "Volume down this week"}
                </p>
                <p className="text-[10px] text-white/30 mt-0.5">
                  {weeklyVolume[weeklyVolume.length - 1].volume >= (weeklyVolume[weeklyVolume.length - 2].volume || 0)
                    ? "You're lifting more than last week — muscles adapt through progressive overload"
                    : "Lower volume can mean needed recovery, or a push week is due"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── HISTORY ── */}
      <div className="px-4 pt-3 pb-8">
        <div className="flex items-center justify-between mb-2 px-1">
          <p className="text-[11px] font-black text-white/25 uppercase tracking-widest">History</p>
          <p className="text-[11px] text-white/20">{history.length} session{history.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="bg-[#1c1c1e] rounded-3xl px-4 overflow-hidden">
          {history.slice(0, visibleCount).map(s => <SessionCard key={s.id} session={s} />)}
        </div>
        {visibleCount < history.length && (
          <button onClick={() => setVisibleCount(n => n + 20)}
            className="w-full mt-2 py-3 text-[13px] font-bold text-white/40 active:text-white/70 transition-colors">
            Load {Math.min(20, history.length - visibleCount)} more ↓
          </button>
        )}
      </div>

      </>)}

    </div>
  );
}
