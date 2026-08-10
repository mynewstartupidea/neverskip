const WINDOW_CLOSE_HOUR = 21; // 9 PM local demo cutoff

export function getWindowCloseDate(): Date {
  const d = new Date();
  d.setHours(WINDOW_CLOSE_HOUR, 0, 0, 0);
  return d;
}

export function msUntilWindowClose(): number {
  return getWindowCloseDate().getTime() - Date.now();
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "0m";
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
