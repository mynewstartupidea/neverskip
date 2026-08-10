import { LocalNotifications } from "@capacitor/local-notifications";

const REMINDER_ID = 1001;

function nextOccurrenceOf(hour: number, minute: number): Date {
  const now = new Date();
  const d = new Date(now);
  d.setHours(hour, minute, 0, 0);
  if (d <= now) d.setDate(d.getDate() + 1);
  return d;
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const { display } = await LocalNotifications.requestPermissions();
    return display === "granted";
  } catch {
    return false;
  }
}

export async function checkNotificationPermission(): Promise<boolean> {
  try {
    const { display } = await LocalNotifications.checkPermissions();
    return display === "granted";
  } catch {
    return false;
  }
}

export async function scheduleGymReminder(gymTime: string, body: string): Promise<void> {
  try {
    const [h, m] = gymTime.split(":").map(Number);
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_ID,
          title: "NeverSkip 💪",
          body,
          schedule: {
            at: nextOccurrenceOf(h, m),
            repeats: true,
            every: "day",
          },
        },
      ],
    });
  } catch {
    // web/simulator — ignore
  }
}

export async function cancelGymReminder(): Promise<void> {
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  } catch {
    // ignore
  }
}
