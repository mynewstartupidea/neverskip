import type { Friend } from "../types";

interface NotificationContext {
  members: Friend[]; // circle members excluding "me"
  myRank: number;
  circleSize: number;
  stakesText: string;
  myStreak: number;
}

function leader(ctx: NotificationContext): Friend | undefined {
  if (ctx.members.length === 0) return undefined;
  return [...ctx.members].sort((a, b) => b.consistencyPct - a.consistencyPct)[0];
}

function checkedInCount(ctx: NotificationContext): number {
  return ctx.members.filter((m) => m.todayStatus === "checked-in").length;
}

function randomFriend(ctx: NotificationContext): Friend | undefined {
  if (ctx.members.length === 0) return undefined;
  return ctx.members[Math.floor(Math.random() * ctx.members.length)];
}

export function buildSavagePool(ctx: NotificationContext): string[] {
  const lead = leader(ctx);
  const checkedIn = checkedInCount(ctx);
  const other = randomFriend(ctx);
  const pool: Array<string | false> = [
    `2,847 people already checked into the gym in the last hour. You're not one of them.`,
    !!lead && `${lead.name} is winning this week. ${lead.name}. The guy who skipped January entirely.`,
    ctx.members.length > 0 && `${checkedIn} of your ${ctx.members.length} circle member${ctx.members.length !== 1 ? "s" : ""} already checked in today. The group chat is about to notice.`,
    `This app has commitment issues about you, not the other way around.`,
    `Skipping today means someone's buying drinks Friday, and it's tracking toward being you.`,
    ctx.circleSize > 1 && `You're currently ranked #${ctx.myRank} of ${ctx.circleSize}. That's not a typo, that's Tuesday.`,
    !!other && `${other.name} has a ${other.streak}-day streak. You have a phone. Use it correctly.`,
    `Your gym bag has been in the same spot for 6 hours. It's starting to feel permanent.`,
    !!lead && `Somewhere right now, ${lead.name} is not thinking about you at all, because ${lead.name} already went.`,
    `The stakes were "${ctx.stakesText}." You wrote that. Past you had a plan. Present you is the problem.`,
    `Fun fact: showing up is still faster than explaining why you didn't.`,
    `Your streak is ${ctx.myStreak} days. It has survived worse mornings than this one.`,
    `Every minute you spend reading this notification is a minute you're not at the gym. Ironic.`,
    !!other && `${other.name} checked in ${other.workoutMinutesThisWeek} minutes this week. You're being lapped by someone who "hates cardio."`,
    `This isn't a reminder. It's a warning shot.`,
  ];
  return pool.filter(Boolean) as string[];
}

export function buildEncouragingPool(ctx: NotificationContext): string[] {
  const lead = leader(ctx);
  const other = randomFriend(ctx);
  const pool: Array<string | false> = [
    `You've got a ${ctx.myStreak}-day streak going. Don't overthink it, just show up.`,
    ctx.members.length > 0 && `${checkedInCount(ctx)} of your circle members are already at the gym today — join them, it's more fun together.`,
    `Small effort today keeps the whole week on track. That's the whole game.`,
    ctx.circleSize > 1 && `You're currently #${ctx.myRank} of ${ctx.circleSize} this week. One good session and you're right back in it.`,
    !!lead && `${lead.name} is leading this week, but the week isn't over. Neither are you.`,
    `Future you is quietly hoping present you gets up and goes.`,
    `Consistency beats intensity. You don't need a great workout today, just a real one.`,
    !!other && `Your circle's got your back — ${other.name} checked in earlier and would love the company next time.`,
    `A ${ctx.myStreak}-day streak took real effort to build. Today's session just keeps it alive.`,
    `No pressure, just a nudge: your gym window is open and waiting.`,
    `You don't have to be the fastest in the circle. You just have to keep showing up.`,
    `The stakes are "${ctx.stakesText}" — but honestly, showing up for yourself is the better prize.`,
    `Even a short session counts. Momentum matters more than minutes.`,
    !!other && `${other.name} is rooting for you this week, not against you. Go get it.`,
    `This is your gentle reminder: the version of you that goes today thanks you tomorrow.`,
  ];
  return pool.filter(Boolean) as string[];
}

export function buildClosingSavage(ctx: NotificationContext): string[] {
  const lead = leader(ctx);
  const pool: Array<string | false> = [
    !!lead && `Window's closing in under an hour. ${lead.name} already sealed today. You're deciding what kind of week this is.`,
    `Last call. Miss this and "${ctx.stakesText}" starts leaning your way.`,
    `The check-in window shuts soon. Your streak of ${ctx.myStreak} days does not care about your excuses.`,
    `This is the notification you'll remember ignoring.`,
  ];
  return pool.filter(Boolean) as string[];
}

export function buildClosingEncouraging(ctx: NotificationContext): string[] {
  return [
    `Window's closing soon — you've still got time for a quick session if you move now.`,
    `Last chance today. Even 20 minutes keeps your streak of ${ctx.myStreak} days alive.`,
    `The day's almost done, but so is the excuse list. You can still make it count.`,
    `One more chance before the window closes — future you would appreciate it.`,
  ];
}

export type { NotificationContext };
