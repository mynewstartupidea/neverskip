import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { scheduleGymReminder, cancelGymReminder, requestNotificationPermission } from "../lib/localNotifications";
import { recordCheckInDate, getCheckInDates } from "../lib/workoutStorage";
import { pushCheckIn, pushProfile, registerCircle, lookupCircleByCode } from "../lib/cloudSync";
import { registerMember, fetchCircleMembers } from "../lib/circleMembers";
import { supabase } from "../lib/supabase";
import { startTrial, getTrialStatus } from "../lib/trialManager";
import { getProfilePhoto, saveProfilePhoto, getProfileName, saveProfileName } from "../lib/profileStorage";
import type {
  Circle,
  Emoji,
  FeedNotification,
  Friend,
  NotificationTone,
  Settings,
  Tab,
  Toast,
} from "../types";
import { ME } from "../data/mockData";
import {
  buildClosingEncouraging,
  buildClosingSavage,
  buildEncouragingPool,
  buildSavagePool,
} from "../data/notifications";

interface WeekEndResult {
  winners: Friend[];
  losers: Friend[];
  tie: boolean;
  allHitTarget: boolean;
}

interface AppState {
  onboarded: boolean;
  settings: Settings;
  circle: Circle;
  members: Friend[]; // friends only
  me: Friend;
  weekDaysElapsed: number;
  activeTab: Tab;
  toasts: Toast[];
  weekEndResult: WeekEndResult | null;
}

interface AppContextValue extends AppState {
  showCheckIn: boolean;
  openCheckIn: () => void;
  closeCheckIn: () => void;
  feedNotifications: FeedNotification[];
  unreadNotifCount: number;
  markNotifsRead: () => void;
  allRanked: Friend[];
  myRank: number;
  skipPassCount: number;
  skipPassUsedToday: boolean;
  useSkipPass: () => void;
  memberReactions: Record<string, Record<string, number>>;
  meHeadingIn: boolean;
  headingInMemberIds: Set<string>;
  broadcastHeadingIn: () => void;
  completeOnboarding: (opts: {
    gymTime: string;
    daysPerWeek: number;
    skipCircle?: boolean;
    stakesText?: string;
  }) => void;
  joinCircleByCode: (code: string) => Promise<"ok" | "not_found" | "full">;
  createOwnCircle: (name: string, stakes: string, preCode?: string) => void;
  hasCircle: boolean;
  setActiveTab: (tab: Tab) => void;
  performCheckIn: (opts: {
    durationMin: number;
    verified: boolean;
    manual: boolean;
    gymPhotoUrl?: string;
  }) => void;
  sendReaction: (toId: string, emoji: Emoji) => void;
  simulateWeekEnd: () => void;
  startNewWeek: () => void;
  triggerNotification: (tone: NotificationTone) => void;
  triggerClosingReminder: () => void;
  updateSettings: (partial: Partial<Settings>) => void;
  updateStakes: (text: string) => void;
  updateCircleName: (name: string) => void;
  updateCircleConfig: (weekStartDay: number, minSessionsPerWeek: number) => void;
  leaveCircle: () => void;
  joinedMidWeek: boolean;
  updateProfilePhoto: (dataUrl: string) => void;
  updateDisplayName: (name: string) => void;
  dismissToast: (id: string) => void;
  weekSettled: boolean;
  settleWeek: () => void;
  notifEnabled: boolean;
  enableDailyReminder: () => Promise<void>;
  disableDailyReminder: () => void;
  isCircleOwner: boolean;
  supabaseUserId: string | null;
  isPremium: boolean;
  trialDaysLeft: number;
  trialExpired: boolean;
  activatePremium: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

// ─── Persistence keys ─────────────────────────────────────────────────────────
const SETTINGS_KEY = "neverskip_settings";
const SKIP_PASS_KEY = "neverskip_skip_passes";
const SKIP_PASS_USED_KEY = "neverskip_skip_pass_used_date";
const ONBOARDED_KEY = "neverskip_onboarded";
const HAS_CIRCLE_KEY = "neverskip_has_circle";
const IS_OWNER_KEY = "neverskip_is_circle_owner";
const CIRCLE_KEY = "neverskip_circle";

function computeStreak(dates: number[]): number {
  if (dates.length === 0) return 0;
  const unique = [...new Set(dates)].sort((a, b) => b - a);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterdayMs = today.getTime() - 86_400_000;
  if (unique[0] < yesterdayMs) return 0;
  let streak = 0;
  let expected = unique[0];
  for (const ts of unique) {
    if (ts === expected) { streak++; expected -= 86_400_000; }
    else break;
  }
  return streak;
}

function isTodayCheckedIn(dates: number[]): boolean {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return dates.includes(d.getTime());
}

function computeDaysCheckedInThisWeek(dates: number[]): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dow = today.getDay();
  const weekStart = today.getTime() - ((dow + 6) % 7) * 86_400_000;
  return dates.filter((d) => d >= weekStart && d <= today.getTime()).length;
}

function loadSettings(): Settings {
  try {
    const s = localStorage.getItem(SETTINGS_KEY);
    if (s) return { gymTime: "06:30", daysPerWeek: 4, tone: "savage", ...JSON.parse(s) };
  } catch {}
  return { gymTime: "06:30", daysPerWeek: 4, tone: "savage" };
}

function loadSkipPassCount(): number {
  try {
    const v = localStorage.getItem(SKIP_PASS_KEY);
    if (v !== null) return Math.max(0, Number(v));
  } catch {}
  return 1;
}

function loadSkipPassUsedToday(): boolean {
  try {
    const saved = localStorage.getItem(SKIP_PASS_USED_KEY);
    if (!saved) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return saved === today.toDateString();
  } catch { return false; }
}

function loadCircle(): Circle | null {
  try {
    const raw = localStorage.getItem(CIRCLE_KEY);
    return raw ? (JSON.parse(raw) as Circle) : null;
  } catch { return null; }
}

function saveCircle(c: Circle): void {
  try { localStorage.setItem(CIRCLE_KEY, JSON.stringify(c)); } catch {}
}

let idCounter = 0;
function nextId(prefix: string) {
  idCounter += 1;
  return `${prefix}-${idCounter}-${Date.now()}`;
}

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export function AppProvider({ children, supabaseUserId = null, initIsPremium = false }: { children: ReactNode; supabaseUserId?: string | null; initIsPremium?: boolean }) {
  const [onboarded, setOnboarded] = useState(() => localStorage.getItem(ONBOARDED_KEY) === "true");
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [circle, setCircle] = useState<Circle>(() => loadCircle() ?? { id: "", name: "", stakesText: "", inviteCode: "", weekStartDay: 1, minSessionsPerWeek: 4 });
  const [joinedMidWeek, setJoinedMidWeek] = useState(false);
  const [members, setMembers] = useState<Friend[]>([]);
  const [me, setMe] = useState<Friend>(() => {
    const dates = getCheckInDates();
    const checkedToday = isTodayCheckedIn(dates);
    return {
      ...ME,
      streak: computeStreak(dates),
      todayStatus: checkedToday ? ("checked-in" as const) : ("pending" as const),
      todayDurationMin: null,
      profilePhotoUrl: getProfilePhoto(),
      name: getProfileName() ?? ME.name,
    };
  });
  const [weekDaysElapsed, setWeekDaysElapsed] = useState(() => {
    const dow = new Date().getDay();
    return (dow + 6) % 7 + 1; // Mon=1, Tue=2, …, Sun=7
  });
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [weekEndResult, setWeekEndResult] = useState<WeekEndResult | null>(
    null,
  );
  const [daysCheckedInThisWeek, setDaysCheckedInThisWeek] = useState(() => computeDaysCheckedInThisWeek(getCheckInDates()));
  const [weekSettled, setWeekSettled] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(() => localStorage.getItem("neverskip_notif_enabled") === "true");
  const [skipPassCount, setSkipPassCount] = useState(loadSkipPassCount);
  const [skipPassUsedToday, setSkipPassUsedToday] = useState(loadSkipPassUsedToday);
  const [memberReactions, setMemberReactions] = useState<Record<string, Record<string, number>>>({});
  const [meHeadingIn, setMeHeadingIn] = useState(false);
  const [headingInMemberIds] = useState<Set<string>>(new Set());
  const [isCircleOwner, setIsCircleOwner] = useState(() => localStorage.getItem(IS_OWNER_KEY) === "true");
  const [hasCircle, setHasCircle] = useState(() => localStorage.getItem(HAS_CIRCLE_KEY) === "true");
  const [isPremium, setIsPremium] = useState(() => initIsPremium || localStorage.getItem("neverskip_is_premium") === "true");
  const [trialStatus, setTrialStatus] = useState(() => getTrialStatus());

  // Sync premium status when App.tsx billing check resolves after mount
  useEffect(() => {
    if (initIsPremium) setIsPremium(true);
  }, [initIsPremium]);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [feedNotifications, setFeedNotifications] = useState<FeedNotification[]>([]);

  const timers = useRef<number[]>([]);

  // ─── Persist settings, skip passes, and skip-used-today flag ─────────────────
  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(SKIP_PASS_KEY, String(skipPassCount));
  }, [skipPassCount]);

  useEffect(() => {
    if (skipPassUsedToday) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      localStorage.setItem(SKIP_PASS_USED_KEY, d.toDateString());
    }
  }, [skipPassUsedToday]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Toast, ttl = 4000) => {
      setToasts((prev) => [...prev, toast]);
      const handle = window.setTimeout(() => dismissToast(toast.id), ttl);
      timers.current.push(handle);
    },
    [dismissToast],
  );

  const pushFeedNotif = useCallback((notif: Omit<FeedNotification, "id" | "read" | "timestamp">) => {
    setFeedNotifications((prev) => [
      { ...notif, id: nextId("notif"), read: false, timestamp: Date.now() },
      ...prev,
    ]);
  }, []);

  const markNotifsRead = useCallback(() => {
    setFeedNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  // ─── Live member stats ────────────────────────────────────────────────────────
  const loadMembers = useCallback(async () => {
    if (!circle.id || !supabaseUserId) return;
    const fetched = await fetchCircleMembers(circle.id, circle.weekStartDay, supabaseUserId);
    setMembers(fetched);
  }, [circle.id, circle.weekStartDay, supabaseUserId]);

  // Load members on mount and whenever circle changes; subscribe to real-time check-ins
  useEffect(() => {
    if (!hasCircle || !circle.id || !supabaseUserId) return;
    void loadMembers();
    const ch = supabase
      .channel(`circle-live-${circle.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ns_check_ins" },
        () => void loadMembers())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ns_circle_members", filter: `circle_id=eq.${circle.id}` },
        () => void loadMembers())
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [hasCircle, circle.id, supabaseUserId, loadMembers]);

  const completeOnboarding: AppContextValue["completeOnboarding"] =
    useCallback((opts) => {
      setSettings((s) => ({
        ...s,
        gymTime: opts.gymTime,
        daysPerWeek: opts.daysPerWeek,
      }));
      setHasCircle(false);
      setIsCircleOwner(false);
      localStorage.setItem(HAS_CIRCLE_KEY, "false");
      localStorage.setItem(IS_OWNER_KEY, "false");
      setOnboarded(true);
      localStorage.setItem(ONBOARDED_KEY, "true");
      startTrial();
      setTrialStatus(getTrialStatus());
      if (supabaseUserId) pushProfile(supabaseUserId);
    }, [supabaseUserId]);

  const STREAK_MILESTONES = [7, 14, 30, 50, 100, 365];
  const MILESTONE_MESSAGES: Record<number, string> = {
    7: "7-day streak 🔥 One week consistent. Most people quit by now.",
    14: "14 days straight 💪 Two weeks in — this is becoming a habit.",
    30: "30-day streak 🏆 One month strong. You're not lazy anymore.",
    50: "50 days 🔥🔥 Seriously impressive. The gym knows your name.",
    100: "100-day streak 👑 Triple digits. You're in rare company.",
    365: "365 days 🌟 A full year. You actually showed up every single day.",
  };

  const performCheckIn: AppContextValue["performCheckIn"] = useCallback(
    (opts) => {
      let milestoneStreak = 0;
      setMe((prev) => {
        const alreadyCheckedInToday = prev.todayStatus === "checked-in";
        const newStreak = alreadyCheckedInToday ? prev.streak : prev.streak + 1;
        if (!alreadyCheckedInToday && STREAK_MILESTONES.includes(newStreak)) {
          milestoneStreak = newStreak;
        }
        return {
          ...prev,
          todayStatus: "checked-in",
          todayDurationMin: opts.durationMin,
          verified: opts.verified,
          streak: newStreak,
          workoutMinutesThisWeek: prev.workoutMinutesThisWeek + opts.durationMin,
          gymPhotoUrl: opts.gymPhotoUrl ?? null,
        };
      });
      recordCheckInDate();
      if (supabaseUserId) pushCheckIn(supabaseUserId, { durationMin: opts.durationMin, verified: opts.verified });
      setMeHeadingIn(false);
      setDaysCheckedInThisWeek(computeDaysCheckedInThisWeek(getCheckInDates()));
      void loadMembers(); // refresh circle leaderboard immediately after own check-in
      if (milestoneStreak > 0) {
        const milestoneText = MILESTONE_MESSAGES[milestoneStreak] ?? `${milestoneStreak}-day streak! 🔥`;
        pushFeedNotif({
          emoji: "🔥",
          title: `${milestoneStreak}-day streak!`,
          body: milestoneText,
        });
        // Award a skip pass at every milestone
        setSkipPassCount((n) => n + 1);
        // No toast here — CheckInSheet already shows the full milestone screen
      }
    },
    [me.todayStatus, pushToast, pushFeedNotif, loadMembers],
  );

  const sendReaction: AppContextValue["sendReaction"] = useCallback(
    (toId: string, emoji: Emoji) => {
      const target = members.find((m) => m.id === toId);
      if (!target) return;
      // Track reaction count for inline display
      setMemberReactions((prev) => ({
        ...prev,
        [toId]: {
          ...prev[toId],
          [emoji]: ((prev[toId]?.[emoji]) ?? 0) + 1,
        },
      }));
      pushToast(
        { id: nextId("toast"), kind: "reaction", emoji, fromName: target.name },
        3000,
      );
    },
    [members, pushToast, pushFeedNotif],
  );

  const useSkipPass = useCallback(() => {
    if (skipPassCount <= 0 || skipPassUsedToday || me.todayStatus === "checked-in") return;
    setSkipPassCount((n) => n - 1);
    setSkipPassUsedToday(true);
    setMe((prev) => ({ ...prev, todayStatus: "checked-in", todayDurationMin: 0 }));
    pushToast(
      { id: nextId("toast"), kind: "notification", tone: "encouraging", text: "❄️ Streak frozen — no miss counted today. Go tomorrow." },
      5000,
    );
    pushFeedNotif({ emoji: "❄️", title: "Skip pass used", body: "Your streak is safe for today." });
  }, [skipPassCount, skipPassUsedToday, me.todayStatus, pushToast, pushFeedNotif]);

  const broadcastHeadingIn = useCallback(() => {
    if (meHeadingIn || me.todayStatus === "checked-in") return;
    setMeHeadingIn(true);
    pushToast(
      { id: nextId("toast"), kind: "notification", tone: "encouraging", text: "🏋️ Your circle knows you're on your way." },
      4000,
    );
  }, [meHeadingIn, me.todayStatus, pushToast]);

  const triggerNotification: AppContextValue["triggerNotification"] =
    useCallback(
      (tone) => {
        const ranked = [...members, me].sort(
          (a, b) => b.consistencyPct - a.consistencyPct,
        );
        const myRank = ranked.findIndex((f) => f.id === "me") + 1;
        const ctx = {
          members,
          myRank,
          circleSize: members.length + 1,
          stakesText: circle.stakesText,
          myStreak: me.streak,
        };
        const pool =
          tone === "savage" ? buildSavagePool(ctx) : buildEncouragingPool(ctx);
        const text = pool[Math.floor(Math.random() * pool.length)];
        pushToast(
          { id: nextId("toast"), kind: "notification", tone, text },
          5500,
        );
      },
      [members, me, circle.stakesText, pushToast],
    );

  const triggerClosingReminder: AppContextValue["triggerClosingReminder"] =
    useCallback(() => {
      const ranked = [...members, me].sort(
        (a, b) => b.consistencyPct - a.consistencyPct,
      );
      const myRank = ranked.findIndex((f) => f.id === "me") + 1;
      const ctx = {
        members,
        myRank,
        circleSize: members.length + 1,
        stakesText: circle.stakesText,
        myStreak: me.streak,
      };
      const pool =
        settings.tone === "savage"
          ? buildClosingSavage(ctx)
          : buildClosingEncouraging(ctx);
      const text = pool[Math.floor(Math.random() * pool.length)];
      pushToast(
        { id: nextId("toast"), kind: "notification", tone: settings.tone, text },
        5500,
      );
    }, [members, me, circle.stakesText, settings.tone, pushToast]);

  const meWithConsistency = useMemo(() => {
    const elapsed = Math.max(weekDaysElapsed, 1);
    const pct = Math.min(
      100,
      Math.round((daysCheckedInThisWeek / elapsed) * 100),
    );
    return { ...me, consistencyPct: pct };
  }, [me, daysCheckedInThisWeek, weekDaysElapsed]);

  const simulateWeekEnd = useCallback(() => {
    const all = [...members, meWithConsistency];
    // Minimum frequency threshold as a percentage of the 7-day week
    const minPctThreshold = (circle.minSessionsPerWeek / 7) * 100;
    const belowTarget = all.filter((f) => f.consistencyPct < minPctThreshold);

    if (belowTarget.length === 0) {
      // Everyone hit the minimum — no loser this week
      setWeekEndResult({ winners: all, losers: [], tie: false, allHitTarget: true });
      return;
    }

    // Losers = worst performer(s) among those who missed the target
    const minPct = Math.min(...belowTarget.map((f) => f.consistencyPct));
    const loserGroup = belowTarget.filter((f) => f.consistencyPct === minPct);
    const losers = loserGroup.length > 1
      ? loserGroup.filter((f) => f.workoutMinutesThisWeek === Math.min(...loserGroup.map((g) => g.workoutMinutesThisWeek)))
      : loserGroup;

    // Winners = those who hit or exceeded the target
    const aboveTarget = all.filter((f) => f.consistencyPct >= minPctThreshold);
    const maxPct = aboveTarget.length > 0 ? Math.max(...aboveTarget.map((f) => f.consistencyPct)) : 0;
    const winners = aboveTarget.filter((f) => f.consistencyPct === maxPct);

    setWeekEndResult({ winners, losers, tie: losers.length > 1, allHitTarget: false });
  }, [members, meWithConsistency, circle.minSessionsPerWeek]);

  const settleWeek = useCallback(() => {
    setWeekSettled(true);
  }, []);

  const enableDailyReminder = useCallback(async () => {
    const granted = await requestNotificationPermission();
    if (granted) {
      setNotifEnabled(true);
      localStorage.setItem("neverskip_notif_enabled", "true");
      const body = "Your gym window is open. Don't be the reason someone else pulls ahead.";
      await scheduleGymReminder(settings.gymTime, body);
    }
  }, [settings.gymTime]);

  // Reschedule notification whenever gym time changes while notifications are on
  useEffect(() => {
    if (!notifEnabled) return;
    const body = "Your gym window is open. Don't be the reason someone else pulls ahead.";
    void scheduleGymReminder(settings.gymTime, body);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.gymTime]);

  const disableDailyReminder = useCallback(() => {
    setNotifEnabled(false);
    localStorage.setItem("neverskip_notif_enabled", "false");
    cancelGymReminder();
  }, []);

  const startNewWeek = useCallback(() => {
    setMembers((prev) =>
      prev.map((f) => ({
        ...f,
        consistencyPct: 0,
        workoutMinutesThisWeek: 0,
        todayDurationMin: null,
        todayStatus: "pending",
        verified: null,
        gymPhotoUrl: null,
      })),
    );
    setMe((prev) => ({
      ...prev,
      consistencyPct: 0,
      workoutMinutesThisWeek: 0,
      todayDurationMin: null,
      todayStatus: "pending",
      verified: null,
      gymPhotoUrl: null,
    }));
    setDaysCheckedInThisWeek(0);
    setWeekDaysElapsed(1); // New week just started — day 1
    setWeekEndResult(null);
    setWeekSettled(false);
    setJoinedMidWeek(false);
  }, []);

  const updateSettings: AppContextValue["updateSettings"] = useCallback(
    (partial) => {
      setSettings((s) => {
        const next = { ...s, ...partial };
        // Persist immediately so pushProfile can read it from localStorage
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch {}
        if (supabaseUserId) pushProfile(supabaseUserId);
        return next;
      });
    },
    [supabaseUserId],
  );

  const updateStakes: AppContextValue["updateStakes"] = useCallback((text) => {
    setCircle((c) => { const next = { ...c, stakesText: text }; saveCircle(next); if (supabaseUserId) pushProfile(supabaseUserId); return next; });
  }, [supabaseUserId]);

  const updateCircleName: AppContextValue["updateCircleName"] = useCallback((name) => {
    const trimmed = name.trim();
    if (trimmed) setCircle((c) => { const next = { ...c, name: trimmed }; saveCircle(next); if (supabaseUserId) pushProfile(supabaseUserId); return next; });
  }, [supabaseUserId]);

  const updateCircleConfig = useCallback((weekStartDay: number, minSessionsPerWeek: number) => {
    setCircle((c) => { const next = { ...c, weekStartDay, minSessionsPerWeek }; saveCircle(next); if (supabaseUserId) pushProfile(supabaseUserId); return next; });
  }, [supabaseUserId]);

  const joinCircleByCode = useCallback(async (code: string): Promise<"ok" | "not_found" | "full"> => {
    const found = await lookupCircleByCode(code);
    if (!found) return "not_found";

    // Enforce 10-member cap before joining
    const { count } = await supabase
      .from("ns_circle_members")
      .select("*", { count: "exact", head: true })
      .eq("circle_id", found.id);
    if ((count ?? 0) >= 10) return "full";

    setCircle(found);
    saveCircle(found);
    setMembers([]);
    setHasCircle(true);
    setIsCircleOwner(false);
    localStorage.setItem(HAS_CIRCLE_KEY, "true");
    localStorage.setItem(IS_OWNER_KEY, "false");
    setJoinedMidWeek(new Date().getDay() !== found.weekStartDay);
    if (supabaseUserId) {
      const name = getProfileName() ?? "Member";
      void registerMember(found.id, supabaseUserId, name);
      pushProfile(supabaseUserId);
    }
    return "ok";
  }, [supabaseUserId]);

  const createOwnCircle = useCallback((name: string, stakes: string, preCode?: string) => {
    const newCircle = {
      id: nextId("circle"),
      name: name.trim() || "My Circle",
      stakesText: stakes.trim() || "owes the group",
      inviteCode: preCode ?? generateInviteCode(),
      weekStartDay: 1,
      minSessionsPerWeek: 4,
    };
    setCircle(newCircle);
    saveCircle(newCircle);
    setMembers([]);
    setHasCircle(true);
    setIsCircleOwner(true);
    localStorage.setItem(HAS_CIRCLE_KEY, "true");
    localStorage.setItem(IS_OWNER_KEY, "true");
    if (supabaseUserId) {
      const displayName = getProfileName() ?? "Member";
      void registerCircle(newCircle, supabaseUserId);
      void registerMember(newCircle.id, supabaseUserId, displayName);
      pushProfile(supabaseUserId);
    }
  }, [supabaseUserId]);

  const openCheckIn = useCallback(() => setShowCheckIn(true), []);
  const closeCheckIn = useCallback(() => setShowCheckIn(false), []);

  const updateProfilePhoto = useCallback((dataUrl: string) => {
    saveProfilePhoto(dataUrl);
    setMe((prev) => ({ ...prev, profilePhotoUrl: dataUrl }));
  }, []);

  const updateDisplayName = useCallback((name: string) => {
    saveProfileName(name);
    const trimmed = name.trim();
    if (trimmed) {
      setMe((prev) => ({ ...prev, name: trimmed }));
      if (hasCircle && circle.id && supabaseUserId) {
        void registerMember(circle.id, supabaseUserId, trimmed);
      }
    }
  }, [hasCircle, circle.id, supabaseUserId]);

  const activatePremium = useCallback(() => {
    localStorage.setItem("neverskip_is_premium", "true");
    setIsPremium(true);
  }, []);

  const leaveCircle = useCallback(() => {
    setOnboarded(false);
    setMembers([]);
    setHasCircle(false);
    setIsCircleOwner(false);
    localStorage.removeItem(ONBOARDED_KEY);
    localStorage.removeItem(HAS_CIRCLE_KEY);
    localStorage.removeItem(IS_OWNER_KEY);
    localStorage.removeItem(CIRCLE_KEY);
  }, []);

  const allRanked = useMemo(
    () =>
      [...members, meWithConsistency].sort(
        (a, b) => b.consistencyPct - a.consistencyPct,
      ),
    [members, meWithConsistency],
  );

  const myRank = useMemo(
    () => allRanked.findIndex((f) => f.id === "me") + 1,
    [allRanked],
  );

  const unreadNotifCount = feedNotifications.filter((n) => !n.read).length;

  const value: AppContextValue = {
    onboarded,
    settings,
    circle,
    members,
    me: meWithConsistency,
    weekDaysElapsed,
    activeTab,
    toasts,
    weekEndResult,
    showCheckIn,
    openCheckIn,
    closeCheckIn,
    feedNotifications,
    unreadNotifCount,
    markNotifsRead,
    allRanked,
    myRank,
    completeOnboarding,
    setActiveTab,
    performCheckIn,
    sendReaction,
    simulateWeekEnd,
    startNewWeek,
    triggerNotification,
    triggerClosingReminder,
    updateSettings,
    updateStakes,
    updateCircleName,
    updateCircleConfig,
    leaveCircle,
    joinedMidWeek,
    updateProfilePhoto,
    updateDisplayName,
    dismissToast,
    weekSettled,
    settleWeek,
    notifEnabled,
    enableDailyReminder,
    disableDailyReminder,
    isCircleOwner,
    hasCircle,
    joinCircleByCode,
    createOwnCircle,
    skipPassCount,
    skipPassUsedToday,
    useSkipPass,
    memberReactions,
    meHeadingIn,
    headingInMemberIds,
    broadcastHeadingIn,
    supabaseUserId,
    isPremium,
    trialDaysLeft: trialStatus.daysLeft,
    trialExpired: trialStatus.expired && !isPremium,
    activatePremium,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
