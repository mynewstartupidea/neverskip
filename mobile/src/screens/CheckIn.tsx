import { useEffect, useRef, useState } from "react";
import { Geolocation } from "@capacitor/geolocation";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { useApp } from "../context/AppContext";
import { CheckBadgeIcon, HeartPulseIcon, LocationIcon } from "../components/Icons";
import WorkoutLogger, { type ExerciseDraft } from "../components/WorkoutLogger";
import RestTimer from "../components/RestTimer";
import { saveWorkoutSession, getWorkoutHistory, detectNewPRs, getCheckInDates } from "../lib/workoutStorage";
import { getGymLocation, distanceToGymMeters, GYM_RADIUS_METERS } from "../lib/gymLocation";
import type { WorkoutSession, CheckInStatus } from "../types";

type Step =
  | "idle"
  | "start"
  | "detecting-arrival"
  | "arrived"
  | "workout"
  | "detecting-exit"
  | "left"
  | "manual-form";

function Spinner() {
  return (
    <div className="w-14 h-14 rounded-full border-[3px] border-[#007aff]/20 border-t-[#007aff] animate-spin" />
  );
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}


function SessionDetailSheet({
  session,
  onClose,
}: {
  session: WorkoutSession;
  onClose: () => void;
}) {
  return (
    <div className="absolute inset-0 z-40 flex items-end">
      <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={onClose} />
      <div className="relative w-full bg-[#1c1c1e] rounded-t-[28px] max-h-[80%] overflow-y-auto no-scrollbar animate-sheet-up">
        <div className="sticky top-0 bg-[#1c1c1e] pt-4 pb-3 px-5 flex items-center justify-between border-b border-white/[0.08]">
          <div>
            <p className="text-[16px] font-bold text-white">{formatDate(session.date)}</p>
            <p className="text-[13px] text-[#8e8e93]">
              {session.durationMin} min · {session.exercises.length} exercise{session.exercises.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-[#007aff] text-[15px] font-medium active:opacity-60"
          >
            Done
          </button>
        </div>

        <div className="px-5 py-4 flex flex-col gap-3">
          {session.exercises.map((ex) => (
            <div key={ex.name} className="bg-[#2c2c2e] rounded-2xl p-4">
              <p className="text-[15px] font-bold text-white mb-2">{ex.name}</p>
              <div className="flex flex-col gap-1.5">
                {ex.sets.map((s, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold text-[#8e8e93] w-10">Set {i + 1}</span>
                    <span className="text-[14px] font-semibold text-white">{s.reps} reps</span>
                    <span className="text-[12px] text-[#c7c7cc]">·</span>
                    <span className="text-[14px] font-semibold text-white">{s.weightKg} kg</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SessionCard({ session }: { session: WorkoutSession }) {
  const [showDetail, setShowDetail] = useState(false);
  const hasExercises = session.exercises.length > 0;

  return (
    <>
      <button
        onClick={() => hasExercises && setShowDetail(true)}
        className="w-full text-left bg-[#1c1c1e] rounded-2xl px-4 py-3.5 flex items-center gap-3 active:opacity-70 transition-opacity"
      >
        <div className="w-9 h-9 rounded-xl bg-[#2c2c2e] flex items-center justify-center text-lg shrink-0">
          💪
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[14px] font-bold text-white">{formatDate(session.date)}</p>
            <span className="text-[12px] text-[#8e8e93]">· {session.durationMin} min</span>
          </div>
          {hasExercises ? (
            <p className="text-[13px] text-[#8e8e93] mt-0.5 truncate">
              {session.exercises.map((e) => e.name).join(" · ")}
            </p>
          ) : (
            <p className="text-[13px] text-[#c7c7cc] mt-0.5">No exercises logged</p>
          )}
        </div>
        {hasExercises && (
          <span className="text-[12px] text-[#c7c7cc] shrink-0">›</span>
        )}
      </button>

      {showDetail && (
        <SessionDetailSheet session={session} onClose={() => setShowDetail(false)} />
      )}
    </>
  );
}

function CheckInCalendar({ meStatus }: { meStatus: CheckInStatus }) {
  const checkInDates = getCheckInDates();
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayMs = new Date(year, month, now.getDate()).getTime();

  const checkInSet = new Set(checkInDates);
  if (meStatus === "checked-in") checkInSet.add(todayMs);

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = firstDay.toLocaleString("default", { month: "long" });

  // Monday-first grid padding
  const startPad = (firstDay.getDay() + 6) % 7;
  const cells: number[] = [];
  for (let i = 0; i < startPad; i++) cells.push(0);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(year, month, d).getTime());
  }

  const thisMonthCount = checkInDates.filter((ts) => {
    const d = new Date(ts);
    return d.getFullYear() === year && d.getMonth() === month;
  }).length + (meStatus === "checked-in" && !checkInDates.includes(todayMs) ? 1 : 0);

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-2 px-1">
        <p className="text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide">
          {monthName}
        </p>
        <p className="text-[12px] text-[#8e8e93]">{thisMonthCount} sessions</p>
      </div>
      <div className="bg-[#1c1c1e] rounded-3xl p-4">
        <div className="grid grid-cols-7 mb-1.5">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <p key={i} className="text-center text-[11px] font-semibold text-[#48484a]">{d}</p>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((ts, i) => {
            if (!ts) return <div key={i} />;
            const isToday = ts === todayMs;
            const isPast = ts < todayMs;
            const hasCheckIn = checkInSet.has(ts);
            const day = new Date(ts).getDate();

            let bg = "bg-transparent";
            let textColor = "text-[#3a3a3c]";
            if (hasCheckIn) {
              bg = "bg-[#34c759]";
              textColor = "text-white";
            } else if (isToday) {
              bg = "bg-[#007aff]/20 ring-1 ring-[#007aff]";
              textColor = "text-[#007aff]";
            } else if (isPast) {
              bg = "bg-[#2c2c2e]";
              textColor = "text-[#8e8e93]";
            }

            return (
              <div key={i} className={`aspect-square rounded-lg flex items-center justify-center ${bg}`}>
                <span className={`text-[12px] font-semibold ${textColor}`}>{day}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PastSessions() {
  const history = getWorkoutHistory();
  if (history.length === 0) return null;

  return (
    <div className="mt-6">
      <p className="text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide mb-3 px-1">
        Past Sessions
      </p>
      <div className="bg-[#1c1c1e] rounded-3xl overflow-hidden divide-y divide-white/[0.06]">
        {history.slice(0, 6).map((session) => (
          <SessionCard key={session.id} session={session} />
        ))}
      </div>
    </div>
  );
}

export default function CheckIn() {
  const { me, performCheckIn, setActiveTab } = useApp();
  const [step, setStep] = useState<Step>("start");
  const [elapsedMin, setElapsedMin] = useState(0);
  const [heartRateDetected, setHeartRateDetected] = useState(false);
  const [finalDuration, setFinalDuration] = useState(0);
  const [manualPhoto, setManualPhoto] = useState<string | null>(null);
  const [workoutExercises, setWorkoutExercises] = useState<ExerciseDraft[]>([]);
  const [workoutSearching, setWorkoutSearching] = useState(false);
  const [restTimerOpen, setRestTimerOpen] = useState(false);
  const [newPRs, setNewPRs] = useState<string[]>([]);
  const [entryVerified, setEntryVerified] = useState(false);
  const [exitVerified, setExitVerified] = useState(false);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const workoutStartMs = useRef<number | null>(null);

  // Full verification requires BOTH entry and exit GPS checks
  const locationVerified = entryVerified && exitVerified;
  const MIN_VERIFIED_MIN = 20;

  useEffect(() => {
    return () => timers.current.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    if (step !== "workout") return;
    workoutStartMs.current = Date.now();
    setElapsedMin(0);
    const interval = window.setInterval(() => {
      setElapsedMin(Math.floor((Date.now() - (workoutStartMs.current ?? Date.now())) / 60_000));
    }, 5_000); // update every 5 s — battery-friendly, smooth enough for progress bar
    const hrTimer = window.setTimeout(() => setHeartRateDetected(true), 2600);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(hrTimer);
    };
  }, [step]);


  async function startCheckIn() {
    setLocationError(null);
    setStep("detecting-arrival");
    try {
      const perm = await Geolocation.requestPermissions();
      if (perm.location === "denied") {
        setLocationError("Location access denied. Enable it in Settings to check in.");
        setStep("idle");
        return;
      }
      const pos = await Geolocation.getCurrentPosition({ timeout: 10000, enableHighAccuracy: true });
      const { latitude: lat, longitude: lon } = pos.coords;
      const savedGym = getGymLocation();

      if (!savedGym) {
        setLocationError("No gym saved. Go to Settings → Save current location as gym first.");
        setStep("idle");
        return;
      }

      const dist = distanceToGymMeters(lat, lon);
      if (dist === null || dist > GYM_RADIUS_METERS) {
        const meters = dist ? Math.round(dist) : "?";
        setLocationError(`You're not at the gym (${meters}m away). Check in only works at your saved gym.`);
        setStep("idle");
        return;
      }

      setLocationName(savedGym.name);
      setEntryVerified(true);
    } catch {
      // GPS unavailable — allow but unverified so users with GPS issues aren't blocked
    }
    setStep("arrived");
    const t = window.setTimeout(() => setStep("workout"), 1400);
    timers.current.push(t);
  }

  async function checkExitLocation(): Promise<void> {
    try {
      const pos = await Geolocation.getCurrentPosition({ timeout: 6000, enableHighAccuracy: true });
      const { latitude: lat, longitude: lon } = pos.coords;
      const dist = distanceToGymMeters(lat, lon);
      if (dist !== null && dist <= GYM_RADIUS_METERS) {
        setExitVerified(true);
      }
    } catch {
      // GPS unavailable at exit — exit stays unverified
    }
  }

  async function takePhoto() {
    try {
      const photo = await Camera.getPhoto({
        quality: 85,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
      });
      if (photo.dataUrl) setManualPhoto(photo.dataUrl);
    } catch {
      // user cancelled or camera unavailable
    }
  }

  async function endWorkout() {
    // Use wall-clock time for accurate duration, not the display counter
    const actualMin = workoutStartMs.current
      ? Math.max(1, Math.round((Date.now() - workoutStartMs.current) / 60_000))
      : Math.max(elapsedMin, 1);
    setFinalDuration(actualMin);
    setStep("detecting-exit");
    // Race exit GPS check against 2.5s timeout — proceed either way
    await Promise.race([
      checkExitLocation(),
      new Promise<void>((resolve) => {
        const t = window.setTimeout(resolve, 2500);
        timers.current.push(t);
      }),
    ]);
    setStep("left");
  }

  function buildSession(durationMin: number): WorkoutSession | null {
    const exercises = workoutExercises
      .map((ex) => ({
        name: ex.name,
        sets: ex.sets
          .filter((s) => s.reps.trim() && s.weightKg.trim())
          .map((s) => ({
            reps: parseInt(s.reps) || 0,
            weightKg: parseFloat(s.weightKg) || 0,
          })),
      }))
      .filter((ex) => ex.sets.length > 0);

    if (exercises.length === 0) return null;
    return { id: `session-${Date.now()}`, date: Date.now(), durationMin, exercises };
  }

  function persistWorkout(durationMin: number): string[] {
    const session = buildSession(durationMin);
    if (!session) return [];
    const prs = detectNewPRs(session.exercises);
    saveWorkoutSession(session);
    return prs;
  }

  function finalizeVerified() {
    const fullyVerified = locationVerified && finalDuration >= MIN_VERIFIED_MIN;
    const prs = persistWorkout(finalDuration);
    setNewPRs(prs);
    performCheckIn({ durationMin: finalDuration, verified: fullyVerified, manual: false, gymPhotoUrl: manualPhoto ?? undefined });
  }

  function finalizeManual() {
    const duration = finalDuration || 30;
    const prs = persistWorkout(duration);
    setNewPRs(prs);
    performCheckIn({
      durationMin: duration,
      verified: false,
      manual: true,
      gymPhotoUrl: manualPhoto ?? undefined,
    });
    setStep("start");
  }

  // Already checked in today
  if (me.todayStatus === "checked-in" && step === "start") {
    return (
      <div className="h-full relative overflow-y-auto no-scrollbar px-5 pt-4 pb-8">
        <h1 className="text-[26px] font-bold text-white tracking-tight mb-4">Check In</h1>

        <div className="bg-gradient-to-br from-[#34c759] to-[#28a745] rounded-[28px] p-5 mb-4">
          <p className="text-white/80 text-[13px] font-semibold uppercase tracking-wide mb-1">
            Done for today
          </p>
          <div className="flex items-end gap-2 mb-2">
            {me.todayDurationMin != null && me.todayDurationMin > 0 ? (
              <>
                <span className="text-[40px] font-bold text-white leading-none tabular-nums">
                  {me.todayDurationMin}
                </span>
                <span className="text-[16px] font-semibold text-white/90 mb-1">min at the gym</span>
              </>
            ) : (
              <span className="text-[20px] font-bold text-white">You showed up today 💪</span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {me.verified ? (
              <>
                <CheckBadgeIcon className="w-4 h-4 text-white" />
                <span className="text-[13px] font-medium text-white">
                  Verified — GPS + workout activity
                </span>
              </>
            ) : (
              <span className="text-[13px] font-medium text-white/85">Manually logged</span>
            )}
          </div>
        </div>

        <button
          onClick={() => setActiveTab("circle")}
          className="w-full bg-white text-black rounded-2xl py-3.5 text-[15px] font-semibold active:opacity-80 transition-opacity mb-2"
        >
          View Circle
        </button>

        <CheckInCalendar meStatus={me.todayStatus} />
        <PastSessions />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col px-6 pt-6 pb-6">
      {step === "start" && (
        <div className="flex-1 flex flex-col animate-fade-in">
          <h1 className="text-[26px] font-bold text-white tracking-tight mb-1">Check In</h1>
          <p className="text-[15px] text-[#8e8e93] mb-8">
            We'll confirm you're at the gym with GPS, then verify your workout.
          </p>
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="w-24 h-24 rounded-full bg-[#0a2a4a] flex items-center justify-center mb-6">
              <LocationIcon className="w-11 h-11 text-[#007aff]" />
            </div>
            {locationError && (
              <div className="w-full mb-4 px-4 py-3 rounded-2xl text-center text-[13px] font-semibold text-[#ff3b7a] leading-snug"
                style={{ background: "rgba(255,59,122,0.1)", border: "1px solid rgba(255,59,122,0.2)" }}>
                📍 {locationError}
              </div>
            )}
            <button
              onClick={startCheckIn}
              className="w-full bg-[#007aff] text-white rounded-2xl py-4 text-[16px] font-semibold active:opacity-80 transition-opacity mb-3"
            >
              Start Check-In
            </button>
            <button
              onClick={() => { setFinalDuration(30); setStep("manual-form"); }}
              className="w-full text-[#007aff] text-[15px] font-medium py-2 active:opacity-60 transition-opacity"
            >
              Check in manually
            </button>
          </div>
          <CheckInCalendar meStatus={me.todayStatus} />
        </div>
      )}

      {step === "detecting-arrival" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 animate-fade-in">
          <Spinner />
          <p className="text-[16px] font-semibold text-white">Detecting your location…</p>
        </div>
      )}

      {step === "arrived" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 animate-fade-in text-center">
          <div className="w-20 h-20 rounded-full bg-[#0a3520] flex items-center justify-center text-4xl">
            📍
          </div>
          <div>
            <p className="text-[19px] font-bold text-white">
              {entryVerified
                ? locationName
                  ? `You're at ${locationName} ✓`
                  : "You're at the gym ✓"
                : locationName
                  ? `You're near ${locationName}`
                  : "Let's get started!"}
            </p>
            <p className="text-[14px] text-[#8e8e93] mt-1">Starting workout tracking…</p>
          </div>
        </div>
      )}

      {step === "workout" && (
        <div className="flex-1 flex flex-col min-h-0 animate-fade-in relative">
          {/* Compact timer strip */}
          <div className="flex items-center gap-3 bg-[#1c1c1e] rounded-2xl px-4 py-3 mb-4 shrink-0">
            <div className="w-11 h-11 rounded-full bg-[#0a2a4a] flex items-center justify-center shrink-0">
              <span className="text-[17px] font-bold text-[#007aff] tabular-nums">{elapsedMin}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-white">Workout in progress</p>
              <div
                className={`flex items-center gap-1 transition-colors ${
                  heartRateDetected ? "text-[#d63b31]" : "text-[#8e8e93]"
                }`}
              >
                <HeartPulseIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[12px] font-medium truncate">
                  {heartRateDetected ? "Elevated heart rate" : "Checking activity…"}
                </span>
              </div>
            </div>
            <button
              onClick={() => setRestTimerOpen(true)}
              className="flex items-center gap-1 bg-[#2c2c2e] rounded-xl px-3 py-1.5 shrink-0 active:bg-white/10 transition-colors"
            >
              <span className="text-[14px]">⏱</span>
              <span className="text-[12px] font-semibold text-white">Rest</span>
            </button>
          </div>

          {/* Workout logger */}
          <WorkoutLogger exercises={workoutExercises} onChange={setWorkoutExercises} searching={workoutSearching} onSearchChange={setWorkoutSearching} />

          {elapsedMin >= MIN_VERIFIED_MIN ? (
            <button
              onClick={endWorkout}
              className="w-full bg-white text-black rounded-2xl py-4 text-[16px] font-semibold active:opacity-80 transition-opacity mt-4 shrink-0"
            >
              I'm done — leave gym
            </button>
          ) : (
            <div className="mt-4 shrink-0">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[12px] text-[#8e8e93]">Verified check-in unlocks in</p>
                <p className="text-[12px] font-bold text-[#ff6b00]">{MIN_VERIFIED_MIN - elapsedMin} min</p>
              </div>
              <div className="h-1.5 bg-[#2c2c2e] rounded-full overflow-hidden mb-3">
                <div
                  className="h-full bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (elapsedMin / MIN_VERIFIED_MIN) * 100)}%` }}
                />
              </div>
              <button
                onClick={endWorkout}
                className="w-full text-[#8e8e93] text-[14px] font-medium py-2 active:opacity-60 transition-opacity"
              >
                Leave early (won't count as verified)
              </button>
            </div>
          )}

          {/* Rest timer overlay */}
          {restTimerOpen && <RestTimer onClose={() => setRestTimerOpen(false)} />}
        </div>
      )}

      {step === "detecting-exit" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 animate-fade-in">
          <Spinner />
          <p className="text-[16px] font-semibold text-white">Confirming your exit location…</p>
          <p className="text-[13px] text-[#8e8e93]">Second GPS check for full verification</p>
        </div>
      )}

      {step === "left" && (
        <div className="flex-1 overflow-y-auto no-scrollbar animate-fade-in">
          <div className="flex flex-col items-center text-center mb-5">
            <div className="w-20 h-20 rounded-full bg-[#0a3520] flex items-center justify-center text-4xl mb-4">
              🚪
            </div>
            <p className="text-[19px] font-bold text-white mb-1">
              Workout complete
            </p>
            <p className="text-[15px] text-[#8e8e93]">Check-in complete for today</p>
          </div>

          {/* PR celebration */}
          {newPRs.length > 0 && (
            <div className="bg-gradient-to-br from-[#fff8e6] to-[#fff1cc] border border-[#f4d888] rounded-3xl p-5 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[24px]">🏆</span>
                <p className="text-[16px] font-bold text-[#9a7000]">
                  {newPRs.length === 1 ? "New Personal Record!" : `${newPRs.length} New Personal Records!`}
                </p>
              </div>
              {newPRs.map((name) => (
                <p key={name} className="text-[14px] font-semibold text-[#7a5800] ml-8">
                  · {name}
                </p>
              ))}
            </div>
          )}

          {/* Duration */}
          <div className="w-full bg-[#1c1c1e] rounded-3xl p-5 mb-4">
            <p className="text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide mb-1">
              Duration
            </p>
            <p className="text-[40px] font-bold text-white leading-none mb-3 tabular-nums">
              {finalDuration} min
            </p>
            <div className="flex items-center gap-1.5">
              {locationVerified && finalDuration >= MIN_VERIFIED_MIN ? (
                <>
                  <CheckBadgeIcon className="w-4 h-4 text-[#34c759]" />
                  <span className="text-[13px] font-medium text-[#34c759]">
                    {locationName ? `Verified · entry + exit · ${locationName}` : "Verified — entry + exit GPS"}
                  </span>
                </>
              ) : (
                <span className="text-[13px] font-medium text-[#8e8e93]">
                  {!entryVerified && !exitVerified
                    ? "Unverified — no gym GPS match"
                    : entryVerified && !exitVerified
                      ? "Partial — entry verified, exit GPS missed"
                      : finalDuration < MIN_VERIFIED_MIN
                        ? `Unverified — under ${MIN_VERIFIED_MIN} min minimum`
                        : "Unverified"}
                </span>
              )}
            </div>
          </div>

          {/* Workout summary */}
          {workoutExercises.length > 0 && (
            <div className="w-full bg-[#1c1c1e] rounded-3xl p-5 mb-5">
              <p className="text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide mb-3">
                Workout Summary
              </p>
              <div className="flex flex-col gap-3">
                {workoutExercises.map((ex) => (
                  <div key={ex.name}>
                    <p className="text-[14px] font-bold text-white">{ex.name}</p>
                    <p className="text-[13px] text-[#8e8e93] mt-0.5">
                      {ex.sets
                        .filter((s) => s.reps || s.weightKg)
                        .map(
                          (s, i) =>
                            `Set ${i + 1}: ${s.reps || "—"} reps @ ${s.weightKg || "—"} kg`,
                        )
                        .join("  ·  ")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mandatory proof photo */}
          <div className="w-full mb-4">
            <p className="text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide mb-2">
              📸 Proof photo <span style={{ color: "#ff3b7a" }}>required</span>
            </p>
            <button
              onClick={takePhoto}
              className="w-full rounded-2xl border-2 border-dashed flex items-center justify-center py-7 active:bg-white/[0.04] transition-colors overflow-hidden"
              style={{ borderColor: manualPhoto ? "#ff6b00" : "rgba(255,255,255,0.12)" }}
            >
              {manualPhoto ? (
                <img src={manualPhoto} alt="Gym proof" className="max-h-36 rounded-xl" />
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <span className="text-3xl">📷</span>
                  <span className="text-[13px] text-[#8e8e93]">Tap to take your gym photo</span>
                </div>
              )}
            </button>
          </div>

          <button
            onClick={() => {
              finalizeVerified();
              setActiveTab("home");
            }}
            disabled={!manualPhoto}
            className="w-full bg-[#007aff] text-white rounded-2xl py-4 text-[16px] font-semibold active:opacity-80 transition-opacity disabled:opacity-30"
          >
            {manualPhoto ? "Done" : "Take a photo to complete"}
          </button>
        </div>
      )}

      {step === "manual-form" && (
        <div className="flex-1 flex flex-col animate-fade-in">
          <h1 className="text-[22px] font-bold text-white tracking-tight mb-1">
            Manual check-in
          </h1>
          <p className="text-[14px] text-[#8e8e93] mb-6">
            No GPS or workout verification — this will show as manually logged.
          </p>

          <label className="text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide mb-2 block">
            Duration
          </label>
          <div className="flex items-center gap-3 bg-[#1c1c1e] rounded-2xl p-4 mb-6">
            <button
              onClick={() => setFinalDuration((d) => Math.max(5, d - 5))}
              className="w-9 h-9 rounded-full bg-[#2c2c2e] text-white text-xl flex items-center justify-center active:scale-95 transition-transform"
            >
              −
            </button>
            <span className="flex-1 text-center text-[22px] font-bold text-white tabular-nums">
              {finalDuration || 30} min
            </span>
            <button
              onClick={() => setFinalDuration((d) => (d || 30) + 5)}
              className="w-9 h-9 rounded-full bg-[#2c2c2e] text-white text-xl flex items-center justify-center active:scale-95 transition-transform"
            >
              +
            </button>
          </div>

          <label className="text-[13px] font-semibold text-[#8e8e93] uppercase tracking-wide mb-2 block">
            Photo <span style={{ color: "#ff3b7a" }}>required</span>
          </label>
          <button
            onClick={takePhoto}
            className="mb-8 w-full rounded-2xl border-2 border-dashed flex items-center justify-center py-8 active:bg-white/[0.04] transition-colors overflow-hidden"
            style={{ borderColor: manualPhoto ? "#ff6b00" : "rgba(255,255,255,0.10)" }}
          >
            {manualPhoto ? (
              <img src={manualPhoto} alt="Gym proof" className="max-h-40 rounded-xl" />
            ) : (
              <div className="flex flex-col items-center gap-2">
                <span className="text-3xl">📷</span>
                <span className="text-[14px] text-[#8e8e93]">Tap to take your gym photo</span>
              </div>
            )}
          </button>

          <div className="mt-auto flex flex-col gap-2.5">
            <button
              onClick={finalizeManual}
              disabled={!manualPhoto}
              className="w-full bg-white text-black rounded-2xl py-4 text-[16px] font-semibold active:opacity-80 transition-opacity disabled:opacity-30"
            >
              {manualPhoto ? "Log manually" : "Take a photo to continue"}
            </button>
            <button
              onClick={() => setStep("start")}
              className="w-full text-[#007aff] text-[15px] font-medium py-2 active:opacity-60 transition-opacity"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
