import { supabase } from "./supabase";
import type { Friend } from "../types";

const MEMBER_COLORS = [
  "from-orange-700 to-red-800",
  "from-violet-700 to-purple-900",
  "from-blue-700 to-cyan-900",
  "from-pink-700 to-rose-900",
  "from-emerald-700 to-green-900",
  "from-yellow-700 to-orange-800",
  "from-sky-700 to-blue-900",
  "from-fuchsia-700 to-pink-900",
  "from-teal-700 to-cyan-800",
  "from-slate-600 to-slate-800",
];

function colorForUserId(userId: string): string {
  let h = 0;
  for (let i = 0; i < userId.length; i++) {
    h = (Math.imul(31, h) + userId.charCodeAt(i)) | 0;
  }
  return MEMBER_COLORS[Math.abs(h) % MEMBER_COLORS.length];
}

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || "?";
}

function isoToday(): string {
  return new Date().toISOString().split("T")[0];
}

function isoNDaysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString().split("T")[0];
}

function weekStartIso(weekStartDay: number): string {
  const now = new Date();
  const daysBack = (now.getDay() - weekStartDay + 7) % 7;
  return new Date(now.getTime() - daysBack * 86_400_000).toISOString().split("T")[0];
}

function daysElapsedInWeek(weekStartDay: number): number {
  return ((new Date().getDay() - weekStartDay + 7) % 7) + 1;
}

function computeStreak(sortedDatesDesc: string[]): number {
  if (sortedDatesDesc.length === 0) return 0;
  const today = isoToday();
  const yesterday = isoNDaysAgo(1);
  if (sortedDatesDesc[0] !== today && sortedDatesDesc[0] !== yesterday) return 0;
  let streak = 0;
  let expected = sortedDatesDesc[0];
  for (const d of sortedDatesDesc) {
    if (d === expected) {
      streak++;
      const prev = new Date(expected + "T12:00:00Z");
      prev.setUTCDate(prev.getUTCDate() - 1);
      expected = prev.toISOString().split("T")[0];
    } else break;
  }
  return streak;
}

// Register (or update) a user as a member of a circle. Safe to call on join and on name change.
export async function registerMember(
  circleId: string,
  userId: string,
  displayName: string,
): Promise<void> {
  const { error } = await supabase
    .from("ns_circle_members")
    .upsert(
      { circle_id: circleId, user_id: userId, display_name: displayName || "Member" },
      { onConflict: "circle_id,user_id" },
    );
  if (error) console.warn("[circleMembers] registerMember failed:", error.message);
}

// Fetch all other members of a circle with live stats derived from ns_check_ins.
export async function fetchCircleMembers(
  circleId: string,
  weekStartDay: number,
  myUserId: string,
): Promise<Friend[]> {
  // 1. Get every member of this circle
  const { data: memberRows, error: mErr } = await supabase
    .from("ns_circle_members")
    .select("user_id, display_name")
    .eq("circle_id", circleId);

  if (mErr) console.warn("[circleMembers] fetch members failed:", mErr.message);
  if (!memberRows || memberRows.length === 0) return [];

  // Exclude self — AppContext tracks "me" separately
  const others = memberRows.filter((m) => m.user_id !== myUserId);
  if (others.length === 0) return [];

  const otherIds = others.map((m) => m.user_id);
  const today = isoToday();
  const weekStart = weekStartIso(weekStartDay);
  const sixtyDaysAgo = isoNDaysAgo(60);
  const elapsed = daysElapsedInWeek(weekStartDay);

  // 2. This week's check-ins for stats
  const { data: weekCIs } = await supabase
    .from("ns_check_ins")
    .select("user_id, checked_in_date, duration_min, verified")
    .in("user_id", otherIds)
    .gte("checked_in_date", weekStart)
    .lte("checked_in_date", today);

  // 3. Last 60 days for streak calculation
  const { data: recentCIs } = await supabase
    .from("ns_check_ins")
    .select("user_id, checked_in_date")
    .in("user_id", otherIds)
    .gte("checked_in_date", sixtyDaysAgo)
    .lte("checked_in_date", today);

  return others.map((member) => {
    const uid = member.user_id;

    const weekCheckins = (weekCIs ?? []).filter((c) => c.user_id === uid);
    const allDates = (recentCIs ?? [])
      .filter((c) => c.user_id === uid)
      .map((c) => c.checked_in_date as string)
      .sort((a, b) => b.localeCompare(a));

    const todayCI = weekCheckins.find((c) => c.checked_in_date === today);
    const daysChecked = new Set(weekCheckins.map((c) => c.checked_in_date)).size;
    const consistencyPct = Math.min(100, Math.round((daysChecked / Math.max(elapsed, 1)) * 100));
    const weekMinutes = weekCheckins.reduce((s, c) => s + (c.duration_min ?? 0), 0);

    return {
      id: uid,
      name: member.display_name || "Member",
      initials: initialsFrom(member.display_name || "M"),
      color: colorForUserId(uid),
      consistencyPct,
      workoutMinutesThisWeek: weekMinutes,
      todayDurationMin: todayCI?.duration_min ?? null,
      todayStatus: todayCI ? ("checked-in" as const) : ("pending" as const),
      streak: computeStreak(allDates),
      verified: todayCI?.verified ?? null,
    };
  });
}
