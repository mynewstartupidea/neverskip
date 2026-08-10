import { useMemo, useState } from "react";
import WorkoutLogger, { type ExerciseDraft } from "../components/WorkoutLogger";
import { EXERCISE_CATEGORIES, type ExerciseCategory } from "../data/exercises";
import { detectNewPRs, getWorkoutHistory, saveWorkoutSession, getPersonalRecord } from "../lib/workoutStorage";
import { hapticLight } from "../lib/haptics";
import type { WorkoutSession } from "../types";

// ── Category accent colours ───────────────────────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  Chest:        "#ff6b00",
  Back:         "#007aff",
  Shoulders:    "#5856d6",
  Biceps:       "#34c759",
  Triceps:      "#ff3b30",
  Legs:         "#ff9500",
  Glutes:       "#ff2d55",
  Core:         "#00c7be",
  Cardio:       "#30d158",
  "Full Body":  "#af52de",
};

// ── Muscle stats helpers ──────────────────────────────────────────────────────

interface CategoryStat {
  lastDate: number | null;
  lastExercise: string | null;
  lastWeight: number | null;
}

function computeAllCategoryStats(history: WorkoutSession[]): Record<string, CategoryStat> {
  const stats: Record<string, CategoryStat> = {};
  for (const cat of EXERCISE_CATEGORIES) stats[cat.label] = { lastDate: null, lastExercise: null, lastWeight: null };
  const found = new Set<string>();
  for (const session of history) {
    for (const ex of session.exercises) {
      const cat = EXERCISE_CATEGORIES.find(c => c.exercises.includes(ex.name));
      if (!cat || found.has(cat.label)) continue;
      found.add(cat.label);
      const maxW = ex.sets.reduce((m, s) => Math.max(m, s.weightKg), 0);
      stats[cat.label] = { lastDate: session.date, lastExercise: ex.name, lastWeight: maxW > 0 ? maxW : null };
    }
    if (found.size === EXERCISE_CATEGORIES.length) break;
  }
  return stats;
}

function formatRelDate(ts: number): string {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(ts);   d.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - d.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7)  return new Date(ts).toLocaleDateString(undefined, { weekday: "short" });
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatAbsDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function formatSets(sets: { reps: number; weightKg: number }[]): string {
  const shown = sets.slice(0, 3).map(s => `${s.reps}×${s.weightKg}kg`).join("  ");
  return sets.length > 3 ? `${shown}  +${sets.length - 3}` : shown;
}

// ── Log empty state ───────────────────────────────────────────────────────────

function LogEmptyState({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex-1 flex flex-col px-5 pb-10">
      <div className="flex flex-col items-center text-center pt-8 mb-8">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#ff6b00] to-[#ff3b7a] flex items-center justify-center mb-5 shadow-lg shadow-orange-900/30">
          <span className="text-[30px]">🏋️</span>
        </div>
        <p className="text-[22px] font-black text-white leading-[1.2] mb-2">
          Your iron diary<br />starts here.
        </p>
        <p className="text-[13px] text-white/35 max-w-[230px] leading-snug">
          Log sets, spot PRs, and watch your strength trend upward.
        </p>
      </div>

      <div className="bg-[#1c1c1e] rounded-3xl p-5 mb-6">
        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-white/[0.06]">
          <div className="flex-1">
            <p className="text-[12px] font-black text-white/30 uppercase tracking-widest mb-1">Bench Press · Set 3</p>
            <p className="text-[24px] font-black text-white leading-none">5 × 95 <span className="text-[14px] text-white/40 font-bold">kg</span></p>
          </div>
          <span className="text-[11px] font-black text-[#ff6b00] bg-[#ff6b00]/12 rounded-full px-3 py-1">🏆 New PR</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-2">1RM Est.</p>
            <p className="text-[20px] font-black text-white leading-none tabular-nums">107<span className="text-[10px] text-white/30 font-bold"> kg</span></p>
            <p className="text-[9px] text-white/25 mt-0.5">Epley formula</p>
          </div>
          <div>
            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-2">Volume</p>
            <div className="flex items-end gap-[2px]" style={{ height: 28 }}>
              {[30, 48, 36, 62, 50, 78, 60].map((h, i) => (
                <div key={i} className="flex-1 rounded-[2px]" style={{ height: `${h}%`, background: i === 6 ? "linear-gradient(to top,#ff6b00,#ff3b7a)" : "rgba(255,107,0,0.18)" }} />
              ))}
            </div>
            <p className="text-[9px] font-black text-[#34c759] mt-1.5">↑ week on week</p>
          </div>
          <div>
            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-2">Streak</p>
            <div className="grid grid-cols-4 gap-[2px]" style={{ height: 28 }}>
              {[1,1,0,1,1,1,0,1,0,1,1,1,1,1,1,0].map((on, i) => (
                <div key={i} className="rounded-[1px]" style={{ background: on ? "linear-gradient(135deg,#ff6b00,#ff3b7a)" : "rgba(255,255,255,0.05)" }} />
              ))}
            </div>
            <p className="text-[9px] text-white/25 mt-1.5">75% this mo.</p>
          </div>
        </div>
      </div>

      <div className="mt-auto">
        <button
          onClick={onStart}
          className="w-full bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a] text-white rounded-2xl py-4 text-[16px] font-black active:opacity-80 transition-opacity shadow-lg shadow-orange-900/25"
        >
          Log your first session
        </button>
      </div>
    </div>
  );
}

// ── Date helpers ──────────────────────────────────────────────────────────────

function startOfWeekMonday(ref: Date): Date {
  const d = new Date(ref); d.setHours(0, 0, 0, 0);
  const dow = d.getDay();
  d.setDate(d.getDate() - (dow === 0 ? 6 : dow - 1));
  return d;
}
function addDays(d: Date, n: number): Date { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function sameDay(a: Date, b: Date): boolean { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function dayKey(d: Date): string { return d.toDateString(); }
function fmtTime(ts: number): string { return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }

// ── Week strip ────────────────────────────────────────────────────────────────

const WEEK_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

function WeekStrip({ weekStart, today, workoutDays, selectedDay, onDayTap }: {
  weekStart: Date; today: Date; workoutDays: Set<string>; selectedDay: Date | null; onDayTap: (d: Date) => void;
}) {
  return (
    <div className="flex justify-between">
      {WEEK_LETTERS.map((letter, i) => {
        const day = addDays(weekStart, i);
        const isToday = sameDay(day, today);
        const hasWorkout = workoutDays.has(dayKey(day));
        const isFuture = day > today;
        const isSelected = selectedDay ? sameDay(day, selectedDay) : false;
        return (
          <button key={i} onClick={() => !isFuture && onDayTap(day)} disabled={isFuture}
            className="flex flex-col items-center gap-1 w-10 active:opacity-60 transition-opacity disabled:opacity-20">
            <span className={`text-[10px] font-bold uppercase tracking-widest ${isToday || isSelected ? "text-white/60" : "text-white/20"}`}>{letter}</span>
            <div className="w-8 h-8 rounded-full flex items-center justify-center relative transition-all"
              style={isSelected ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" } : isToday ? { background: "rgba(255,107,0,0.08)", border: "1px solid rgba(255,107,0,0.4)" } : {}}>
              <span className={`text-[13px] font-bold leading-none ${isSelected ? "text-white" : isToday ? "text-[#ff8c40]" : "text-white/30"}`}>{day.getDate()}</span>
              {hasWorkout && !isSelected && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full" style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }} />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ── Session card ──────────────────────────────────────────────────────────────

function SessionCard({ session }: { session: WorkoutSession }) {
  const [open, setOpen] = useState(false);
  const vol = Math.round(session.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.reps * s.weightKg, 0), 0));
  const totalSets = session.exercises.reduce((a, e) => a + e.sets.length, 0);

  return (
    <button onClick={() => { hapticLight(); setOpen(v => !v); }}
      className="w-full text-left bg-[#1c1c1e] rounded-2xl overflow-hidden active:opacity-75 transition-opacity mb-2">
      <div className="h-[2px]" style={{ background: "linear-gradient(90deg, #ff6b00, #ff3b7a)" }} />
      <div className="px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-white/30">{fmtTime(session.date)}</span>
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-bold text-white/25">{session.durationMin}m</span>
            <span className="text-[11px] font-bold text-white/25">{totalSets} {totalSets === 1 ? "set" : "sets"}</span>
            {vol > 0 && <span className="text-[11px] font-bold text-[#ff8c40]">{vol >= 1000 ? `${(vol / 1000).toFixed(1)}t` : `${vol}kg`}</span>}
          </div>
        </div>
        {open ? (
          <div className="flex flex-col gap-2.5 mt-1">
            {session.exercises.map(ex => (
              <div key={ex.name}>
                <p className="text-[14px] font-bold text-white mb-1">{ex.name}</p>
                <div className="flex flex-wrap gap-1.5">
                  {ex.sets.map((s, i) => (
                    <span key={i} className="text-[11px] font-bold text-white/40 bg-white/[0.06] rounded-lg px-2 py-0.5">
                      {s.reps}×{s.weightKg}kg
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div>
            {session.exercises.length <= 2 ? (
              <p className="text-[14px] font-bold text-white">{session.exercises.map(e => e.name).join("  ·  ")}</p>
            ) : (
              <div className="flex items-baseline gap-2">
                <p className="text-[14px] font-bold text-white truncate">{session.exercises[0].name}</p>
                <span className="text-[12px] font-bold text-white/30 shrink-0">+{session.exercises.length - 1} more</span>
              </div>
            )}
            <p className="text-[11px] text-white/25 mt-0.5">
              {session.exercises.length} exercise{session.exercises.length !== 1 ? "s" : ""} · tap to expand
            </p>
          </div>
        )}
      </div>
    </button>
  );
}

// ── Muscle category card ──────────────────────────────────────────────────────

function MuscleCategoryCard({ cat, stat, onClick }: { cat: ExerciseCategory; stat: CategoryStat; onClick: () => void }) {
  const color = CATEGORY_COLORS[cat.label] ?? "#ff6b00";
  return (
    <button onClick={onClick}
      className="bg-[#1c1c1e] rounded-2xl p-4 text-left active:opacity-70 transition-opacity relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-[2.5px]" style={{ background: color }} />

      <div className="flex items-center gap-2 mb-2">
        <span className="text-[22px] leading-none">{cat.emoji}</span>
        <p className="text-[14px] font-black text-white">{cat.label}</p>
      </div>

      {stat.lastDate ? (
        <>
          <p className="text-[12px] text-white/50 font-medium truncate leading-tight">
            {stat.lastExercise}
            {stat.lastWeight ? ` · ${stat.lastWeight}kg` : ""}
          </p>
          <p className="text-[11px] font-bold mt-1" style={{ color }}>
            {formatRelDate(stat.lastDate)}
          </p>
        </>
      ) : (
        <p className="text-[11px] text-white/20 font-medium mt-1">Not trained yet</p>
      )}
    </button>
  );
}

// ── Muscle drill-down ─────────────────────────────────────────────────────────

function MuscleDrillDown({ cat, history, onBack }: { cat: ExerciseCategory; history: WorkoutSession[]; onBack: () => void }) {
  const color = CATEGORY_COLORS[cat.label] ?? "#ff6b00";

  const logged = useMemo(() => {
    const result = new Map<string, { lastDate: number; lastSets: { reps: number; weightKg: number }[]; pr: number }>();
    for (const session of history) {
      for (const ex of session.exercises) {
        if (cat.exercises.includes(ex.name) && !result.has(ex.name)) {
          result.set(ex.name, { lastDate: session.date, lastSets: ex.sets, pr: getPersonalRecord(ex.name) });
        }
      }
    }
    return [...result.entries()].sort((a, b) => b[1].lastDate - a[1].lastDate);
  }, [history, cat]);

  const neverLogged = cat.exercises.filter(e => !logged.find(([n]) => n === e));

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="px-4 pt-3 pb-3 flex items-center gap-3 border-b border-white/[0.05]">
        <button onClick={onBack} className="text-[#007aff] text-[14px] font-medium active:opacity-60 flex items-center gap-1">
          <svg width="8" height="13" viewBox="0 0 8 13" fill="none">
            <path d="M7 1L1 6.5L7 12" stroke="#007aff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Muscles
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[20px] leading-none">{cat.emoji}</span>
          <p className="text-[17px] font-black text-white">{cat.label}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4">
        {logged.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-2 text-center">
            <span className="text-[40px] mb-1">{cat.emoji}</span>
            <p className="text-[15px] font-black text-white/30">No {cat.label} sessions yet</p>
            <p className="text-[13px] text-white/15">Log a session and your history will appear here</p>
          </div>
        ) : (
          <>
            <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-3">
              {logged.length} exercise{logged.length !== 1 ? "s" : ""} tracked
            </p>

            {logged.map(([name, data]) => (
              <div key={name} className="bg-[#1c1c1e] rounded-2xl mb-2 overflow-hidden">
                <div className="flex">
                  <div className="w-[3px] shrink-0 rounded-l-2xl" style={{ background: color }} />
                  <div className="flex-1 px-3.5 py-3.5">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-[14px] font-black text-white">{name}</p>
                      {data.pr > 0 && (
                        <span className="text-[10px] font-black text-[#f4a800] bg-[#f4a800]/10 rounded-full px-2 py-0.5 ml-2">
                          PR {data.pr}kg
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-white/30 mb-1.5">{formatAbsDate(data.lastDate)}</p>
                    <p className="text-[12px] font-bold text-white/50">{formatSets(data.lastSets)}</p>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}

        {neverLogged.length > 0 && (
          <div className="mt-4">
            <p className="text-[11px] font-black text-white/15 uppercase tracking-widest mb-2">
              Also in {cat.label}
            </p>
            <div className="bg-[#1c1c1e] rounded-2xl overflow-hidden">
              {neverLogged.slice(0, 10).map((name, i) => (
                <div key={name} className={`px-4 py-2.5 ${i > 0 ? "border-t border-white/[0.04]" : ""}`}>
                  <p className="text-[13px] text-white/20">{name}</p>
                </div>
              ))}
              {neverLogged.length > 10 && (
                <div className="px-4 py-2.5 border-t border-white/[0.04]">
                  <p className="text-[12px] text-white/15">+{neverLogged.length - 10} more exercises</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Muscles view (grid + drill-down) ─────────────────────────────────────────

function MusclesView({ history }: { history: WorkoutSession[] }) {
  const [drilldown, setDrilldown] = useState<string | null>(null);
  const stats = useMemo(() => computeAllCategoryStats(history), [history]);

  if (drilldown) {
    const cat = EXERCISE_CATEGORIES.find(c => c.label === drilldown)!;
    return <MuscleDrillDown cat={cat} history={history} onBack={() => setDrilldown(null)} />;
  }

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-6">
      <div className="grid grid-cols-2 gap-2.5">
        {EXERCISE_CATEGORIES.map(cat => (
          <MuscleCategoryCard key={cat.label} cat={cat} stat={stats[cat.label]} onClick={() => setDrilldown(cat.label)} />
        ))}
      </div>
    </div>
  );
}

// ── Log session (logging mode) ────────────────────────────────────────────────

function LogSession({ date, onBack, onSaved }: { date: Date; onBack: () => void; onSaved: () => void }) {
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const [exercises, setExercises] = useState<ExerciseDraft[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchCategory, setSearchCategory] = useState<string | null>(null);
  const [startMs] = useState(() => Date.now());
  const [saved, setSaved] = useState(false);
  const [prNames, setPrNames] = useState<string[]>([]);

  const categoryStats = useMemo(() => computeAllCategoryStats(getWorkoutHistory()), []);

  const validExercises = useMemo(() =>
    exercises.map(ex => ({
      name: ex.name,
      sets: ex.sets.filter(s => s.reps.trim() !== "" && s.weightKg.trim() !== "").map(s => ({ reps: Number(s.reps), weightKg: Number(s.weightKg) })),
    })).filter(ex => ex.sets.length > 0),
    [exercises]
  );

  const canSave = validExercises.length > 0;

  function handleSave() {
    if (!canSave) return;
    const prs = detectNewPRs(validExercises);
    const durationMin = Math.max(1, Math.round((Date.now() - startMs) / 60000));
    const ts = new Date(date);
    ts.setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds());
    saveWorkoutSession({ id: `ws-${Date.now()}`, date: ts.getTime(), durationMin, exercises: validExercises });
    if (prs.length > 0) setPrNames(prs);
    setSaved(true);
    setTimeout(() => { setSaved(false); setPrNames([]); onSaved(); }, prs.length > 0 ? 1800 : 1200);
  }

  const label = sameDay(date, today) ? "Today" : date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  // ── Saved flash ─────────────────────────────────────────────────────────────
  if (saved) {
    const hasPRs = prNames.length > 0;
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3"
        style={{ background: hasPRs ? "linear-gradient(to bottom, #1a1200, #0e0c00, #0d0d0f)" : "#0d0d0f" }}>
        {hasPRs ? (
          <>
            <div className="relative w-28 h-28 flex items-center justify-center mb-2">
              <div className="absolute inset-0 rounded-full border-2 border-[#f4d020]/40 animate-ping-slow" />
              <div className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{ background: "rgba(244,208,32,0.08)", border: "2px solid rgba(244,208,32,0.40)" }}>
                <span className="text-[36px] leading-none">🏆</span>
              </div>
            </div>
            <p className="text-[38px] font-black text-[#f4d020] leading-none">{prNames.length}</p>
            <p className="text-[17px] font-black text-white mt-1">new PR{prNames.length > 1 ? "s" : ""} 🏆</p>
            {prNames.slice(0, 4).map(n => (
              <div key={n} className="flex items-center gap-1.5">
                <span className="text-[#f4d020] text-[11px] font-black">↑</span>
                <span className="text-[12px] font-bold text-white">{n}</span>
              </div>
            ))}
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-1"
              style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </div>
            <p className="text-[19px] font-black text-white">Workout saved!</p>
            <p className="text-[12px] text-white/30">Nice work 💪</p>
          </>
        )}
      </div>
    );
  }

  const isLogging = exercises.length > 0 || searching;

  return (
    <div className="h-full flex flex-col bg-[#0d0d0f]">
      {/* Header */}
      <div className="shrink-0 px-5 pt-5 pb-3 border-b border-white/[0.05]">
        <div className="flex items-center justify-between">
          <div>
            <button onClick={onBack} className="text-[#007aff] text-[14px] font-medium active:opacity-60 mb-1 flex items-center gap-1">
              <svg width="8" height="13" viewBox="0 0 8 13" fill="none">
                <path d="M7 1L1 6.5L7 12" stroke="#007aff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Back
            </button>
            <h1 className="text-[20px] font-black text-white">{label}</h1>
          </div>
          <button onClick={handleSave} disabled={!canSave}
            className="rounded-2xl px-4 py-2 text-[14px] font-black transition-all active:scale-95"
            style={canSave ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)", color: "white" } : { background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.25)" }}>
            Save
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">

        {/* ── Quick-start: muscle group picker ─────────────────────────── */}
        {!isLogging && (
          <div className="px-4 pt-4 pb-4">
            <p className="text-[11px] font-black text-white/25 uppercase tracking-widest mb-3">What are you training?</p>
            <div className="grid grid-cols-2 gap-2 mb-3">
              {EXERCISE_CATEGORIES.map(cat => {
                const stat = categoryStats[cat.label];
                const color = CATEGORY_COLORS[cat.label] ?? "#ff6b00";
                return (
                  <button
                    key={cat.label}
                    onClick={() => { hapticLight(); setSearchCategory(cat.label); setSearching(true); }}
                    className="bg-[#1c1c1e] rounded-2xl px-3.5 py-3 text-left active:opacity-70 transition-opacity relative overflow-hidden border border-white/[0.04]"
                  >
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: color }} />
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[16px] leading-none">{cat.emoji}</span>
                      <p className="text-[13px] font-black text-white">{cat.label}</p>
                    </div>
                    <p className="text-[11px]" style={{ color: stat?.lastDate ? `${color}cc` : "rgba(255,255,255,0.2)" }}>
                      {stat?.lastDate ? formatRelDate(stat.lastDate) : "Not trained yet"}
                    </p>
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => { hapticLight(); setSearchCategory(null); setSearching(true); }}
              className="w-full rounded-2xl py-3 text-[13px] font-bold text-white/40 border border-white/[0.08] active:opacity-70 transition-opacity"
            >
              Browse all exercises
            </button>
          </div>
        )}

        {isLogging && (
          <WorkoutLogger
            exercises={exercises}
            onChange={setExercises}
            searching={searching}
            onSearchChange={(v) => { setSearching(v); if (!v) setSearchCategory(null); }}
            initialSearchCategory={searchCategory}
          />
        )}
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function Log() {
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const [view, setView] = useState<"history" | "muscles">("history");
  const [weekOffset, setWeekOffset] = useState(0);
  const [addingFor, setAddingFor] = useState<Date | null>(null);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [history, setHistory] = useState(() => getWorkoutHistory());

  const weekStart = useMemo(() => {
    const w = startOfWeekMonday(today);
    w.setDate(w.getDate() + weekOffset * 7);
    return w;
  }, [today, weekOffset]);

  const byDay = useMemo(() => {
    const m = new Map<string, WorkoutSession[]>();
    for (const s of history) {
      const k = dayKey(new Date(s.date));
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [history]);

  const workoutDays = useMemo(() => new Set(byDay.keys()), [byDay]);

  function handleWeekNav(delta: number) { setWeekOffset(o => Math.min(0, o + delta)); setSelectedDay(null); }
  function handleDayTap(day: Date) { hapticLight(); setSelectedDay(prev => prev && sameDay(prev, day) ? null : day); }

  const listDays = useMemo(() => {
    if (selectedDay) return [selectedDay];
    const days: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(weekStart, i);
      if (d > today) break;
      if (sameDay(d, today) || byDay.has(dayKey(d))) days.push(d);
    }
    return days.reverse();
  }, [weekStart, today, byDay, selectedDay]);

  const isCurrentWeek = weekOffset === 0;
  const weekLabel = weekOffset === 0 ? "This week"
    : weekOffset === -1 ? "Last week"
    : (() => {
        const end = addDays(weekStart, 6);
        return `${weekStart.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${end.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
      })();

  if (addingFor) {
    return (
      <LogSession
        date={addingFor}
        onBack={() => setAddingFor(null)}
        onSaved={() => { setHistory(getWorkoutHistory()); setAddingFor(null); }}
      />
    );
  }

  if (history.length === 0) {
    return (
      <div className="h-full flex flex-col bg-[#0d0d0f]">
        <div className="shrink-0 px-5 pt-5 pb-1">
          <h1 className="text-[22px] font-black text-white">Workout Log</h1>
        </div>
        <LogEmptyState onStart={() => setAddingFor(today)} />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#0d0d0f]">

      {/* Header */}
      <div className="shrink-0 px-5 pt-5 pb-4">
        <h1 className="text-[22px] font-black text-white mb-4">Workout Log</h1>

        {/* View toggle */}
        <div className="flex bg-[#1c1c1e] rounded-xl p-0.5 mb-4">
          {(["history", "muscles"] as const).map(v => (
            <button
              key={v}
              onClick={() => { hapticLight(); setView(v); }}
              className={`flex-1 py-2 rounded-[10px] text-[13px] font-black capitalize transition-all ${
                view === v ? "bg-[#2c2c2e] text-white" : "text-white/30"
              }`}
            >
              {v === "history" ? "📅  History" : "💪  Muscles"}
            </button>
          ))}
        </div>

        {/* Week nav — History only */}
        {view === "history" && (
          <>
            <div className="flex items-center mb-3">
              <button onClick={() => handleWeekNav(-1)} className="w-9 h-9 flex items-center justify-center text-white/30 active:text-white transition-colors">
                <svg width="8" height="13" viewBox="0 0 8 13" fill="none"><path d="M7 1L1 6.5L7 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <p className="flex-1 text-center text-[11px] font-black text-white/30 uppercase tracking-widest">{weekLabel}</p>
              <button onClick={() => handleWeekNav(1)} disabled={isCurrentWeek}
                className="w-9 h-9 flex items-center justify-center text-white/30 active:text-white transition-colors disabled:opacity-20">
                <svg width="8" height="13" viewBox="0 0 8 13" fill="none"><path d="M1 1L7 6.5L1 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
            <WeekStrip weekStart={weekStart} today={today} workoutDays={workoutDays} selectedDay={selectedDay} onDayTap={handleDayTap} />
          </>
        )}
      </div>

      <div className="w-full h-px bg-white/[0.05]" />

      {/* ── MUSCLES VIEW ────────────────────────────────────────────────── */}
      {view === "muscles" && <MusclesView history={history} />}

      {/* ── HISTORY VIEW ────────────────────────────────────────────────── */}
      {view === "history" && (
        <>
          {selectedDay && (
            <div className="px-4 pt-3 flex items-center justify-between">
              <p className="text-[12px] font-black text-[#ff8c40]">
                {sameDay(selectedDay, today) ? "Today" : selectedDay.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
              </p>
              <button onClick={() => setSelectedDay(null)} className="text-[11px] font-bold text-white/25 active:text-white/60">Show all ×</button>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-3 pb-2">
            {listDays.length === 0 && (
              <div className="flex flex-col items-center py-12 gap-2">
                <p className="text-[14px] font-bold text-white/20">No workouts this week</p>
                {!isCurrentWeek && (
                  <button onClick={() => setWeekOffset(0)} className="text-[12px] text-[#007aff] active:opacity-60">Back to this week →</button>
                )}
              </div>
            )}

            {listDays.map(day => {
              const k = dayKey(day);
              const sessions = byDay.get(k) ?? [];
              const isToday = sameDay(day, today);
              return (
                <div key={k} className="mb-5">
                  <div className="flex items-baseline justify-between mb-2">
                    <p className="text-[12px] font-black text-white/30 uppercase tracking-widest">
                      {isToday ? "Today" : day.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
                    </p>
                  </div>
                  {sessions.length > 0 ? (
                    <>
                      {sessions.map(s => <SessionCard key={s.id} session={s} />)}
                      <button onClick={() => { hapticLight(); setAddingFor(day); }}
                        className="w-full mt-2 rounded-2xl py-3 border border-dashed border-[#ff6b00]/30 flex items-center justify-center gap-2 active:opacity-60 transition-opacity">
                        <span className="text-[#ff6b00] text-[15px] font-black">+</span>
                        <p className="text-[13px] font-bold text-[#ff6b00]">{isToday ? "Add another workout" : "Add to this day"}</p>
                      </button>
                    </>
                  ) : (
                    <div className="bg-[#1c1c1e] rounded-2xl px-4 py-5 flex flex-col items-center gap-3">
                      <p className="text-[13px] text-white/30">{isToday ? "Nothing logged yet today" : "No workout logged this day"}</p>
                      <button onClick={() => { hapticLight(); setAddingFor(day); }} className="flex items-center gap-1.5 active:opacity-60 transition-opacity">
                        <span className="text-[#ff6b00] text-[14px] font-black">+</span>
                        <p className="text-[13px] font-bold text-[#ff6b00]">{isToday ? "Log today's workout" : "Add workout"}</p>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
