import type { WeekRecord } from "../lib/circleHistory";
import { formatWeekLabel } from "../lib/circleHistory";

// ─── types ───────────────────────────────────────────────────────────────────

type StreakCard = {
  kind: "streak";
  days: number;
  circleName: string;
};

type WeekCard = {
  kind: "week";
  record: WeekRecord;
};

export type ShareCardData = StreakCard | WeekCard;

interface Props {
  data: ShareCardData;
  onClose: () => void;
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function names(arr: { name: string }[]): string {
  return arr.map(m => m.name.split(" ")[0]).join(" · ");
}

async function tryShare(text: string) {
  try {
    if (navigator.share) await navigator.share({ text, url: "https://neverskip.app" });
  } catch { /* user cancelled or not supported */ }
}

// ─── cards ───────────────────────────────────────────────────────────────────

function StreakContent({ days, circleName }: { days: number; circleName: string }) {
  return (
    <div
      className="relative flex flex-col items-center justify-between w-full rounded-3xl overflow-hidden"
      style={{
        background: "#080808",
        minHeight: 440,
        boxShadow: "0 0 80px rgba(255,107,0,0.2)",
      }}
    >
      {/* Top glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(255,107,0,0.55) 0%, transparent 70%)",
        }}
      />
      {/* Bottom glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 30% at 50% 110%, rgba(255,59,120,0.2) 0%, transparent 70%)",
        }}
      />

      {/* Content */}
      <div className="relative flex flex-col items-center pt-12 pb-10 px-8 w-full">
        {/* Flame */}
        <span style={{ fontSize: 52, lineHeight: 1, marginBottom: 20 }}>🔥</span>

        {/* Number */}
        <p
          className="font-black text-white leading-none tabular-nums"
          style={{ fontSize: 108, letterSpacing: -4 }}
        >
          {days}
        </p>

        {/* Label */}
        <p
          className="font-black text-white/30 uppercase tracking-[0.22em] mt-3"
          style={{ fontSize: 11 }}
        >
          Days straight
        </p>

        {/* Divider */}
        <div className="w-12 h-px bg-white/10 my-8" />

        {/* Footer */}
        <p
          className="font-black text-white/20 uppercase tracking-[0.2em] text-center"
          style={{ fontSize: 10 }}
        >
          {circleName}
        </p>
        <p
          className="font-black tracking-[0.3em] mt-1.5 uppercase"
          style={{ fontSize: 9, color: "rgba(255,107,0,0.4)" }}
        >
          NeverSkip
        </p>
      </div>
    </div>
  );
}

function WeekContent({ record }: { record: WeekRecord }) {
  const hasLoser = record.losers.length > 0;
  const winnerText = names(record.winners);
  const loserText = record.losers.length > 0 ? names(record.losers) : "";
  const shareText = hasLoser
    ? `${winnerText} won the week. ${loserText} owes: ${record.stakesText}. ${record.circleName} — tracked on NeverSkip.`
    : `Everyone showed up this week in ${record.circleName}. No loser this week. NeverSkip.`;

  return (
    <div
      className="relative flex flex-col w-full rounded-3xl overflow-hidden"
      style={{
        background: "#070707",
        minHeight: 440,
        boxShadow: "0 0 80px rgba(255,59,48,0.15)",
      }}
    >
      {/* Subtle red glow bottom */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 40% at 50% 110%, rgba(255,59,48,0.2) 0%, transparent 65%)",
        }}
      />
      {/* Gold shimmer top-left */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 50% 30% at -10% 0%, rgba(244,208,32,0.12) 0%, transparent 60%)",
        }}
      />

      <div className="relative flex flex-col px-8 pt-10 pb-10 gap-0 w-full">
        {/* Header */}
        <p
          className="font-black text-white/25 uppercase tracking-[0.22em] text-center"
          style={{ fontSize: 9 }}
        >
          Week settled
        </p>
        <p
          className="font-bold text-white/50 text-center mt-1"
          style={{ fontSize: 13 }}
        >
          {formatWeekLabel(record.weekStart, record.weekEnd)}
        </p>

        {/* Divider */}
        <div className="w-full h-px bg-white/[0.06] my-7" />

        {/* Winner block */}
        <div className="flex flex-col items-center gap-1.5 mb-7">
          <span style={{ fontSize: 32, lineHeight: 1 }}>👑</span>
          <p
            className="font-black text-center leading-tight"
            style={{ fontSize: 22, color: "#f4d020", marginTop: 8 }}
          >
            {winnerText}
          </p>
          <p
            className="font-bold text-white/30 uppercase tracking-widest text-center"
            style={{ fontSize: 10 }}
          >
            Won the week
          </p>
        </div>

        {/* Divider */}
        <div className="w-full h-px bg-white/[0.06] mb-7" />

        {/* Loser block */}
        {hasLoser ? (
          <div className="flex flex-col items-center gap-1.5">
            <span style={{ fontSize: 32, lineHeight: 1 }}>💀</span>
            <p
              className="font-black text-center leading-tight"
              style={{ fontSize: 22, color: "#ff3b30", marginTop: 8 }}
            >
              {loserText}
            </p>
            <p
              className="font-bold text-white/30 text-center"
              style={{ fontSize: 11 }}
            >
              owes:{" "}
              <span className="text-white/50 font-black">{record.stakesText}</span>
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <span style={{ fontSize: 32, lineHeight: 1 }}>🎉</span>
            <p className="font-black text-[#34c759] text-center" style={{ fontSize: 16 }}>
              Everyone showed up
            </p>
            <p className="text-white/25 text-center" style={{ fontSize: 11 }}>
              No loser this week
            </p>
          </div>
        )}

        {/* Divider */}
        <div className="w-full h-px bg-white/[0.06] mt-7 mb-5" />

        {/* Footer */}
        <p
          className="font-black text-white/20 uppercase tracking-[0.2em] text-center"
          style={{ fontSize: 10 }}
        >
          {record.circleName}
        </p>
        <p
          className="font-black tracking-[0.3em] mt-1.5 uppercase text-center"
          style={{ fontSize: 9, color: "rgba(255,107,0,0.4)" }}
        >
          NeverSkip
        </p>
      </div>

      {/* Hidden share trigger used programmatically */}
      <button
        id="__share-trigger"
        className="hidden"
        onClick={() => tryShare(shareText)}
      />
    </div>
  );
}

// ─── main export ─────────────────────────────────────────────────────────────

export default function ShareCard({ data, onClose }: Props) {
  const streakShareText =
    data.kind === "streak"
      ? `${data.days} days straight at the gym. No excuses. 🔥 — tracked on NeverSkip`
      : "";

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center px-6 animate-fade-in"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(12px)" }}
    >
      {/* Card */}
      <div className="w-full max-w-[340px]">
        {data.kind === "streak" ? (
          <StreakContent days={data.days} circleName={data.circleName} />
        ) : (
          <WeekContent record={data.record} />
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col items-center gap-4 mt-6">
        <button
          onClick={() =>
            data.kind === "streak"
              ? tryShare(streakShareText)
              : document.getElementById("__share-trigger")?.click()
          }
          className="flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-[13px] text-white active:opacity-70 transition-opacity"
          style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
        >
          <span>↗</span> Share
        </button>

        <p className="text-[10px] text-white/20 text-center">
          Or screenshot this screen to share
        </p>

        <button
          onClick={onClose}
          className="text-[12px] text-white/30 active:text-white/60 transition-colors px-4 py-2"
        >
          Close
        </button>
      </div>
    </div>
  );
}
