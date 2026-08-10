import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { getCheckInDates, getWorkoutHistory } from "../lib/workoutStorage";

interface Props {
  onClose: () => void;
}

const SLIDE_COUNT = 3;
const AUTO_ADVANCE_MS = 6000;

function ProgressBars({ current, total, paused }: { current: number; total: number; paused: boolean }) {
  return (
    <div className="flex gap-1.5 px-5 pt-3 pb-2">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="flex-1 h-[3px] rounded-full bg-white/20 overflow-hidden">
          {i < current && (
            <div className="h-full w-full bg-white" />
          )}
          {i === current && (
            <div
              className="h-full bg-white rounded-full"
              style={{
                animation: paused
                  ? "none"
                  : `storyProgress ${AUTO_ADVANCE_MS}ms linear forwards`,
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// Slide 1: Week at a glance — calendar dots
function SlideCalendar({ weekDaysElapsed, daysCheckedIn }: { weekDaysElapsed: number; daysCheckedIn: number }) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const monthName = now.toLocaleString("default", { month: "long" });

  const checkInDates = getCheckInDates();
  const checkInSet = new Set(checkInDates);

  // Build this month's days
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const thisMonthCount = checkInDates.filter((ts) => {
    const d = new Date(ts);
    return d.getFullYear() === year && d.getMonth() === month;
  }).length;

  const pct = weekDaysElapsed > 0
    ? Math.round((daysCheckedIn / Math.max(weekDaysElapsed, 1)) * 100)
    : 0;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8">
      <p className="text-[13px] font-bold text-white/40 uppercase tracking-widest mb-1">This Week</p>
      <div className="flex items-baseline gap-2 mb-8">
        <span className="text-[72px] font-black text-white leading-none tabular-nums">{daysCheckedIn}</span>
        <span className="text-[22px] font-semibold text-white/50">/ {weekDaysElapsed > 0 ? weekDaysElapsed : 7} days</span>
      </div>

      {/* Dot calendar for this month */}
      <p className="text-[11px] font-bold text-white/30 uppercase tracking-widest mb-3">{monthName}</p>
      <div className="grid grid-cols-7 gap-1.5 w-full max-w-[280px]">
        {days.map((d) => {
          const ts = new Date(year, month, d).getTime();
          const isCheckedIn = checkInSet.has(ts);
          const isToday = d === today;
          const isFuture = d > today;
          return (
            <div
              key={d}
              className={`aspect-square rounded-full flex items-center justify-center text-[10px] font-bold ${
                isCheckedIn
                  ? "bg-[#34c759] text-white"
                  : isToday
                    ? "bg-white/20 text-white ring-1 ring-white/50"
                    : isFuture
                      ? "bg-white/5 text-white/15"
                      : "bg-white/10 text-white/30"
              }`}
            >
              {d}
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-[#34c759]" />
        <span className="text-[13px] text-white/50">{thisMonthCount} sessions this month</span>
      </div>

      <p className="text-[28px] font-black text-white mt-6">
        {pct >= 80 ? "Crushing it 🔥" : pct >= 50 ? "Stay consistent 💪" : pct > 0 ? "Keep showing up" : "Start your streak"}
      </p>
    </div>
  );
}

// Slide 2: Streak + consistency ring
function SlideStreak({ streak, consistencyPct }: { streak: number; consistencyPct: number }) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - consistencyPct / 100);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8">
      <p className="text-[13px] font-bold text-white/40 uppercase tracking-widest mb-8">Consistency</p>

      {/* Ring */}
      <div className="relative w-44 h-44 mb-8">
        <svg width="176" height="176" viewBox="0 0 176 176" className="-rotate-90">
          <circle cx="88" cy="88" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12" />
          <circle
            cx="88" cy="88" r={radius}
            fill="none"
            stroke="#34c759"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={animated ? offset : circumference}
            style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[44px] font-black text-white leading-none tabular-nums">
            {consistencyPct}%
          </span>
          <span className="text-[12px] font-semibold text-white/40 mt-1">this week</span>
        </div>
      </div>

      {/* Streak */}
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-[60px] font-black text-white leading-none tabular-nums">{streak}</span>
        <span className="text-[22px] font-semibold text-white/50">day streak</span>
        <span className="text-[40px]">🔥</span>
      </div>

      <p className="text-[16px] font-semibold text-white/40 text-center">
        {streak === 0
          ? "Your first day starts today."
          : streak >= 30
            ? "Legendary. You're built different."
            : streak >= 14
              ? "Two weeks. This is a habit now."
              : streak >= 7
                ? "A full week. Don't stop here."
                : "Every day counts. Keep going."}
      </p>
    </div>
  );
}

// Slide 3: Workout summary
function SlideWorkout() {
  const history = getWorkoutHistory();
  const thisWeekStart = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const thisWeekSessions = history.filter((s) => s.date >= thisWeekStart);
  const totalMin = thisWeekSessions.reduce((a, s) => a + s.durationMin, 0);
  const totalSets = thisWeekSessions.reduce(
    (a, s) => a + s.exercises.reduce((b, e) => b + e.sets.length, 0), 0
  );
  const totalVolume = Math.round(
    thisWeekSessions.reduce(
      (a, s) => a + s.exercises.reduce(
        (b, e) => b + e.sets.reduce((c, set) => c + set.reps * set.weightKg, 0), 0
      ), 0
    )
  );

  const stats = [
    { label: "Time trained", value: totalMin > 0 ? `${totalMin}m` : "—", sub: "this week" },
    { label: "Total sets", value: totalSets > 0 ? String(totalSets) : "—", sub: "logged" },
    { label: "Volume lifted", value: totalVolume > 0 ? `${totalVolume}kg` : "—", sub: "total" },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8">
      <p className="text-[13px] font-bold text-white/40 uppercase tracking-widest mb-10">Workouts</p>

      <div className="w-full flex flex-col gap-4 mb-10">
        {stats.map((s) => (
          <div key={s.label} className="bg-white/[0.06] rounded-2xl px-5 py-4 flex items-center justify-between">
            <span className="text-[14px] font-semibold text-white/50">{s.label}</span>
            <div className="text-right">
              <span className="text-[26px] font-black text-white tabular-nums">{s.value}</span>
              <span className="text-[12px] text-white/30 ml-1.5">{s.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {thisWeekSessions.length === 0 ? (
        <p className="text-[18px] font-bold text-white/30 text-center">
          No workouts logged yet this week.{"\n"}Check in to start.
        </p>
      ) : (
        <p className="text-[20px] font-black text-white text-center">
          {thisWeekSessions.length} session{thisWeekSessions.length !== 1 ? "s" : ""} done.{"\n"}
          {totalMin >= 120 ? "That's real work. 💪" : "Keep building. 🔥"}
        </p>
      )}
    </div>
  );
}

export default function WeeklyStory({ onClose }: Props) {
  const { me, weekDaysElapsed } = useApp();
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  const daysCheckedIn = getCheckInDates().filter((ts) => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1));
    weekStart.setHours(0, 0, 0, 0);
    return ts >= weekStart.getTime();
  }).length;

  function startTimer() {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSlide((s) => {
        if (s < SLIDE_COUNT - 1) return s + 1;
        onClose();
        return s;
      });
    }, AUTO_ADVANCE_MS);
  }


  useEffect(() => {
    if (!paused) startTimer();
    else if (timerRef.current) clearTimeout(timerRef.current);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [slide, paused]);

  function handleTap(e: React.MouseEvent<HTMLDivElement>) {
    const x = e.clientX;
    const width = e.currentTarget.clientWidth;
    if (x < width * 0.35) {
      // left tap — go back
      setSlide((s) => Math.max(0, s - 1));
    } else {
      // right tap — advance
      if (slide < SLIDE_COUNT - 1) {
        setSlide((s) => s + 1);
      } else {
        onClose();
      }
    }
  }

  const slides = [
    <SlideCalendar key="cal" weekDaysElapsed={weekDaysElapsed} daysCheckedIn={daysCheckedIn} />,
    <SlideStreak key="streak" streak={me.streak} consistencyPct={me.consistencyPct} />,
    <SlideWorkout key="workout" />,
  ];

  return (
    <div className="absolute inset-0 z-50 bg-black animate-fade-in">
      <style>{`
        @keyframes storyProgress {
          from { width: 0% }
          to { width: 100% }
        }
      `}</style>

      {/* Close */}
      <button
        onClick={onClose}
        className="absolute top-14 right-5 z-10 w-8 h-8 flex items-center justify-center text-white/60 active:text-white text-xl"
      >
        ✕
      </button>

      {/* Progress bars */}
      <ProgressBars current={slide} total={SLIDE_COUNT} paused={paused} />

      {/* Tap zones */}
      <div
        className="absolute inset-0 z-[5]"
        onClick={handleTap}
        onMouseDown={() => setPaused(true)}
        onMouseUp={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      />

      {/* Slide content */}
      <div className="h-full flex flex-col pt-10 pb-12">
        {slides[slide]}
      </div>

      {/* Slide indicator dots */}
      <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-2 pointer-events-none">
        {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
          <div
            key={i}
            className={`w-1.5 h-1.5 rounded-full transition-colors ${
              i === slide ? "bg-white" : "bg-white/25"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
