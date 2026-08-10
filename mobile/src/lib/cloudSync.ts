import { supabase } from "./supabase";
import { getWorkoutHistory } from "./workoutStorage";
import { getGymLocation, saveGymLocation } from "./gymLocation";
import { getProfileName, saveProfileName } from "./profileStorage";
import type { WorkoutSession } from "../types";

const ONBOARDED_KEY = "neverskip_onboarded";
const HAS_CIRCLE_KEY = "neverskip_has_circle";
const IS_OWNER_KEY = "neverskip_is_circle_owner";
const CIRCLE_KEY = "neverskip_circle";
const SETTINGS_KEY = "neverskip_settings";

const WORKOUT_KEY = "showedup_workout_history";
const CHECKIN_KEY = "neverskip_checkin_dates";

// ── Workout sessions ──────────────────────────────────────────────────────────

export function pushWorkoutSession(session: WorkoutSession, userId: string): void {
  supabase.from("ns_workout_sessions").upsert({
    id: session.id,
    user_id: userId,
    session_date: session.date,
    duration_min: session.durationMin,
    exercises: session.exercises,
  }).then(({ error }) => { if (error) console.warn("workout sync failed", error.message); });
}

async function pullWorkoutHistory(userId: string): Promise<void> {
  const { data, error } = await supabase
    .from("ns_workout_sessions")
    .select("id, session_date, duration_min, exercises")
    .eq("user_id", userId)
    .order("session_date", { ascending: false })
    .limit(365);

  if (error || !data || data.length === 0) return;

  const cloud: WorkoutSession[] = data.map((r) => ({
    id: r.id,
    date: r.session_date,
    durationMin: r.duration_min,
    exercises: r.exercises ?? [],
  }));

  // Merge: cloud wins, but also upload any local-only sessions not yet in cloud
  const local = getWorkoutHistory();
  const cloudIds = new Set(cloud.map((s) => s.id));
  const localOnly = local.filter((s) => !cloudIds.has(s.id));

  const merged = [...cloud, ...localOnly]
    .sort((a, b) => b.date - a.date)
    .slice(0, 365);

  localStorage.setItem(WORKOUT_KEY, JSON.stringify(merged));

  // Upload local-only sessions to cloud in background
  for (const s of localOnly) pushWorkoutSession(s, userId);
}

// ── Check-ins ─────────────────────────────────────────────────────────────────

export function pushCheckIn(userId: string, opts: { durationMin: number; verified: boolean }): void {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  supabase.from("ns_check_ins").upsert({
    user_id: userId,
    checked_in_date: today,
    duration_min: opts.durationMin,
    verified: opts.verified,
  }, { onConflict: "user_id,checked_in_date" })
    .then(({ error }) => { if (error) console.warn("check-in sync failed", error.message); });
}

async function pullCheckIns(userId: string): Promise<void> {
  const { data, error } = await supabase
    .from("ns_check_ins")
    .select("checked_in_date")
    .eq("user_id", userId)
    .order("checked_in_date", { ascending: false })
    .limit(365);

  if (error || !data || data.length === 0) return;

  const timestamps = data.map((r) => {
    const d = new Date(r.checked_in_date);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  // Merge with any local check-ins not yet in cloud
  const existing: number[] = (() => {
    try { return JSON.parse(localStorage.getItem(CHECKIN_KEY) ?? "[]"); } catch { return []; }
  })();
  const cloudSet = new Set(timestamps);
  const localOnly = existing.filter((t) => !cloudSet.has(t));
  const merged = [...new Set([...timestamps, ...localOnly])].sort((a, b) => b - a).slice(0, 365);

  localStorage.setItem(CHECKIN_KEY, JSON.stringify(merged));
}

// ── Profile ───────────────────────────────────────────────────────────────────

export function pushProfile(userId: string): void {
  const name = getProfileName();
  const gym = getGymLocation();

  // Bundle all app state that isn't stored in dedicated tables
  const appSettings: Record<string, unknown> = {};
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (raw) { try { Object.assign(appSettings, JSON.parse(raw)); } catch {} }

  const settingsPayload: Record<string, unknown> = {
    ...appSettings,
    onboarded: localStorage.getItem(ONBOARDED_KEY) === "true",
    hasCircle: localStorage.getItem(HAS_CIRCLE_KEY) === "true",
    isCircleOwner: localStorage.getItem(IS_OWNER_KEY) === "true",
  };

  const circleRaw = localStorage.getItem(CIRCLE_KEY);
  if (circleRaw) { try { settingsPayload.circle = JSON.parse(circleRaw); } catch {} }

  const updates: Record<string, unknown> = { id: userId, settings: settingsPayload };
  if (name) updates.display_name = name;
  if (gym)  updates.gym_location = gym;

  supabase.from("ns_profiles").upsert(updates)
    .then(({ error }) => { if (error) console.warn("profile sync failed", error.message); });
}

async function pullProfile(userId: string): Promise<void> {
  const { data, error } = await supabase
    .from("ns_profiles")
    .select("display_name, gym_location, settings")
    .eq("id", userId)
    .single();

  if (error || !data) return;
  if (data.display_name) saveProfileName(data.display_name);
  if (data.gym_location) saveGymLocation(data.gym_location);

  const s = data.settings as Record<string, unknown> | null;
  if (!s) return;

  if (s.onboarded) localStorage.setItem(ONBOARDED_KEY, "true");
  if (s.hasCircle !== undefined) localStorage.setItem(HAS_CIRCLE_KEY, String(s.hasCircle));
  if (s.isCircleOwner !== undefined) localStorage.setItem(IS_OWNER_KEY, String(s.isCircleOwner));
  if (s.circle) localStorage.setItem(CIRCLE_KEY, JSON.stringify(s.circle));

  // Restore settings (gymTime, daysPerWeek, tone) — only fields that belong there
  const settingsFields: Record<string, unknown> = {};
  if (s.gymTime) settingsFields.gymTime = s.gymTime;
  if (s.daysPerWeek) settingsFields.daysPerWeek = s.daysPerWeek;
  if (s.tone) settingsFields.tone = s.tone;
  if (Object.keys(settingsFields).length > 0) {
    const existing = (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}"); } catch { return {}; } })();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...existing, ...settingsFields }));
  }
}

// ── Circles ───────────────────────────────────────────────────────────────────

export async function registerCircle(
  circle: {
    id: string;
    name: string;
    stakesText: string;
    inviteCode: string;
    weekStartDay: number;
    minSessionsPerWeek: number;
  },
  ownerId: string,
): Promise<void> {
  const { error } = await supabase.from("ns_circles").upsert({
    id: circle.id,
    invite_code: circle.inviteCode,
    name: circle.name,
    stakes_text: circle.stakesText,
    owner_id: ownerId,
    week_start_day: circle.weekStartDay,
    min_sessions_per_week: circle.minSessionsPerWeek,
  });
  if (error) console.warn("circle register failed", error.message);
}

export async function lookupCircleByCode(code: string): Promise<{
  id: string;
  name: string;
  stakesText: string;
  inviteCode: string;
  weekStartDay: number;
  minSessionsPerWeek: number;
} | null> {
  const { data, error } = await supabase
    .from("ns_circles")
    .select("id, name, stakes_text, invite_code, week_start_day, min_sessions_per_week")
    .eq("invite_code", code.toUpperCase())
    .maybeSingle();

  if (error || !data) return null;
  return {
    id: data.id,
    name: data.name,
    stakesText: data.stakes_text,
    inviteCode: data.invite_code,
    weekStartDay: data.week_start_day,
    minSessionsPerWeek: data.min_sessions_per_week,
  };
}

// ── Boot: pull everything for this user before the app renders ────────────────

export async function hydrateFromCloud(userId: string): Promise<void> {
  await Promise.allSettled([
    pullWorkoutHistory(userId),
    pullCheckIns(userId),
    pullProfile(userId),
  ]);
}
