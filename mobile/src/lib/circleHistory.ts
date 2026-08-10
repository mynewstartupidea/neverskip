export interface MemberSnap {
  id: string;
  name: string;
  consistencyPct: number;
  sessions: number;
}

export interface WeekRecord {
  id: string;
  weekStart: string; // "2026-07-14"
  weekEnd: string;   // "2026-07-20"
  circleCode: string;
  circleName: string;
  stakesText: string;
  winners: MemberSnap[];
  losers: MemberSnap[];
  allMembers: MemberSnap[];
}

const KEY = "neverskip_circle_history_v1";

function load(): WeekRecord[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
function save(records: WeekRecord[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(records)); } catch {}
}

export function getHistory(circleCode: string): WeekRecord[] {
  return load()
    .filter(r => r.circleCode === circleCode)
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
}

export function saveWeekRecord(record: WeekRecord): void {
  const all = load().filter(
    r => !(r.circleCode === record.circleCode && r.weekStart === record.weekStart),
  );
  save([...all, record]);
}

export function seedDemoHistory(
  circleCode: string,
  circleName: string,
  stakesText: string,
): void {
  if (getHistory(circleCode).length > 0) return;

  const weeks: WeekRecord[] = [
    {
      id: "demo-w1",
      weekStart: "2026-07-14",
      weekEnd: "2026-07-20",
      circleCode, circleName, stakesText,
      winners: [
        { id: "dave",  name: "Dave",  consistencyPct: 100, sessions: 7 },
        { id: "anika", name: "Anika", consistencyPct: 86,  sessions: 6 },
      ],
      losers: [{ id: "leo", name: "Leo", consistencyPct: 14, sessions: 1 }],
      allMembers: [
        { id: "dave",   name: "Dave",   consistencyPct: 100, sessions: 7 },
        { id: "anika",  name: "Anika",  consistencyPct: 86,  sessions: 6 },
        { id: "priya",  name: "Priya",  consistencyPct: 71,  sessions: 5 },
        { id: "marcus", name: "Marcus", consistencyPct: 57,  sessions: 4 },
        { id: "raj",    name: "Raj",    consistencyPct: 43,  sessions: 3 },
        { id: "sofia",  name: "Sofia",  consistencyPct: 29,  sessions: 2 },
        { id: "leo",    name: "Leo",    consistencyPct: 14,  sessions: 1 },
      ],
    },
    {
      id: "demo-w2",
      weekStart: "2026-07-07",
      weekEnd: "2026-07-13",
      circleCode, circleName, stakesText,
      winners: [{ id: "priya", name: "Priya", consistencyPct: 100, sessions: 7 }],
      losers:  [{ id: "leo",   name: "Leo",   consistencyPct: 0,   sessions: 0 }],
      allMembers: [
        { id: "priya",  name: "Priya",  consistencyPct: 100, sessions: 7 },
        { id: "dave",   name: "Dave",   consistencyPct: 86,  sessions: 6 },
        { id: "anika",  name: "Anika",  consistencyPct: 71,  sessions: 5 },
        { id: "raj",    name: "Raj",    consistencyPct: 57,  sessions: 4 },
        { id: "marcus", name: "Marcus", consistencyPct: 43,  sessions: 3 },
        { id: "sofia",  name: "Sofia",  consistencyPct: 29,  sessions: 2 },
        { id: "leo",    name: "Leo",    consistencyPct: 0,   sessions: 0 },
      ],
    },
    {
      id: "demo-w3",
      weekStart: "2026-06-30",
      weekEnd: "2026-07-06",
      circleCode, circleName, stakesText,
      winners: [
        { id: "marcus", name: "Marcus", consistencyPct: 100, sessions: 7 },
        { id: "dave",   name: "Dave",   consistencyPct: 100, sessions: 7 },
      ],
      losers: [{ id: "sana", name: "Sana", consistencyPct: 14, sessions: 1 }],
      allMembers: [
        { id: "marcus", name: "Marcus", consistencyPct: 100, sessions: 7 },
        { id: "dave",   name: "Dave",   consistencyPct: 100, sessions: 7 },
        { id: "priya",  name: "Priya",  consistencyPct: 71,  sessions: 5 },
        { id: "anika",  name: "Anika",  consistencyPct: 57,  sessions: 4 },
        { id: "raj",    name: "Raj",    consistencyPct: 43,  sessions: 3 },
        { id: "leo",    name: "Leo",    consistencyPct: 29,  sessions: 2 },
        { id: "sana",   name: "Sana",   consistencyPct: 14,  sessions: 1 },
      ],
    },
  ];

  weeks.forEach(saveWeekRecord);
}

export function formatWeekLabel(start: string, end: string): string {
  const fmt = (s: string) =>
    new Date(s + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(start)} – ${fmt(end)}`;
}
