import type { LoggedExercise, WorkoutSession, WorkoutSet } from "../types";
import { supabase } from "./supabase";

const KEY = "showedup_workout_history";
const CHECKIN_DATES_KEY = "neverskip_checkin_dates";

function startOfDayMs(ts: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function recordCheckInDate(): void {
  const existing = getCheckInDates();
  const today = startOfDayMs(Date.now());
  if (!existing.includes(today)) {
    localStorage.setItem(CHECKIN_DATES_KEY, JSON.stringify([...existing, today].slice(-365)));
  }
}

export function getCheckInDates(): number[] {
  try {
    return JSON.parse(localStorage.getItem(CHECKIN_DATES_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function getWorkoutHistory(): WorkoutSession[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveWorkoutSession(session: WorkoutSession): void {
  try {
    const history = getWorkoutHistory();
    history.unshift(session);
    localStorage.setItem(KEY, JSON.stringify(history.slice(0, 365)));
  } catch {
    try {
      const history = getWorkoutHistory().slice(0, 50);
      history.unshift(session);
      localStorage.setItem(KEY, JSON.stringify(history));
    } catch { /* nothing we can do */ }
  }

  // Fire-and-forget sync to Supabase
  supabase.auth.getUser().then(({ data: { user } }) => {
    if (!user) return;
    supabase.from("ns_workout_sessions").upsert({
      id: session.id,
      user_id: user.id,
      session_date: session.date,
      duration_min: session.durationMin,
      exercises: session.exercises,
    }).then(({ error }) => { if (error) console.warn("workout sync:", error.message); });
  });
}

export function getLastExerciseSets(exerciseName: string): WorkoutSet[] | null {
  const history = getWorkoutHistory();
  const nameLower = exerciseName.toLowerCase();
  for (const session of history) {
    const ex = session.exercises.find((e) => e.name.toLowerCase() === nameLower);
    if (ex && ex.sets.length > 0) return ex.sets;
  }
  return null;
}

export function getPersonalRecord(exerciseName: string): number {
  const history = getWorkoutHistory();
  const nameLower = exerciseName.toLowerCase();
  let max = 0;
  for (const session of history) {
    const ex = session.exercises.find((e) => e.name.toLowerCase() === nameLower);
    if (ex) {
      for (const s of ex.sets) {
        if (s.weightKg > max) max = s.weightKg;
      }
    }
  }
  return max;
}

export function detectNewPRs(exercises: LoggedExercise[]): string[] {
  const prs: string[] = [];
  for (const ex of exercises) {
    const prev = getPersonalRecord(ex.name);
    const newMax = ex.sets.reduce((m, s) => Math.max(m, s.weightKg), 0);
    if (newMax > 0 && newMax > prev) prs.push(ex.name);
  }
  return prs;
}
