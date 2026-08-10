export type CheckInStatus = "checked-in" | "pending" | "missed";

export interface Friend {
  id: string;
  name: string;
  initials: string;
  color: string; // tailwind gradient classes
  consistencyPct: number; // this week
  workoutMinutesThisWeek: number;
  todayDurationMin: number | null;
  streak: number;
  todayStatus: CheckInStatus;
  verified: boolean | null; // null = not checked in yet today
  gymPhotoUrl?: string | null;
  profilePhotoUrl?: string | null;
}

export type Emoji = "🔥" | "👏" | "💀" | "😤" | "💪";

export interface Reaction {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  emoji: Emoji;
  timestamp: number;
}

export type NotificationTone = "savage" | "encouraging";

export interface AppNotification {
  id: string;
  tone: NotificationTone;
  text: string;
  timestamp: number;
}

export type Toast =
  | { id: string; kind: "reaction"; emoji: Emoji; fromName: string }
  | { id: string; kind: "notification"; tone: NotificationTone; text: string };

export type TodayCheckInStatus =
  | "not-checked-in"
  | "checked-in"
  | "missed";

export interface TodayCheckIn {
  status: TodayCheckInStatus;
  durationMin: number | null;
  verified: boolean | null;
  manual: boolean;
}

export interface Settings {
  gymTime: string; // "06:30"
  daysPerWeek: number;
  tone: NotificationTone;
}

export interface Circle {
  id: string;
  name: string;
  stakesText: string;
  inviteCode: string;
  weekStartDay: number; // 0=Sun, 1=Mon, ..., 6=Sat
  minSessionsPerWeek: number; // 1–7
}

export type Tab = "home" | "progress" | "circle" | "log" | "settings";

export interface FeedNotification {
  id: string;
  emoji: string;
  title: string;
  body: string;
  timestamp: number;
  read: boolean;
}

export interface WorkoutSet {
  reps: number;
  weightKg: number;
}

export interface LoggedExercise {
  name: string;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  date: number; // timestamp ms
  durationMin: number;
  exercises: LoggedExercise[];
}
