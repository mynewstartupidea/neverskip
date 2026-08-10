"use client";

import { useEffect, useState } from "react";

const SCREENS = ["checkin", "circle", "recap"] as const;
type ScreenKey = (typeof SCREENS)[number];

const CAPTIONS: Record<ScreenKey, { eyebrow: string; title: string }> = {
  checkin: { eyebrow: "GPS-verified", title: "Check in from the gym" },
  circle: { eyebrow: "Real-time", title: "See who showed up" },
  recap: { eyebrow: "Every week", title: "Stakes get settled" },
};

function StatusBar() {
  return (
    <div className="relative flex items-center justify-between px-6 pt-3 pb-1 text-[13px] font-semibold text-white shrink-0">
      <span className="tabular-nums">9:41</span>
      <div className="absolute left-1/2 -translate-x-1/2 top-1.5 w-[76px] h-[20px] bg-black rounded-full" />
      <div className="flex items-center gap-1">
        <svg width="14" height="10" viewBox="0 0 18 12" fill="none">
          <rect x="0" y="7" width="3" height="5" rx="0.8" fill="white" />
          <rect x="5" y="5" width="3" height="7" rx="0.8" fill="white" />
          <rect x="10" y="3" width="3" height="9" rx="0.8" fill="white" />
          <rect x="15" y="0" width="3" height="12" rx="0.8" fill="white" />
        </svg>
        <svg width="20" height="10" viewBox="0 0 25 12" fill="none">
          <rect x="0.5" y="0.5" width="20" height="11" rx="3" stroke="white" opacity="0.4" />
          <rect x="2" y="2" width="17" height="8" rx="1.5" fill="white" />
        </svg>
      </div>
    </div>
  );
}

function CheckInScreen() {
  return (
    <div className="h-full flex flex-col px-4 pt-3">
      <p className="text-[15px] font-bold text-white mb-3">Check In</p>
      <div className="rounded-[22px] p-4 mb-3" style={{ background: "linear-gradient(135deg, #34c759, #28a745)" }}>
        <p className="text-white/80 text-[10px] font-semibold uppercase tracking-wide mb-1">Done for today</p>
        <div className="flex items-end gap-1.5 mb-2">
          <span className="text-[26px] font-bold text-white leading-none tabular-nums">42</span>
          <span className="text-[12px] font-semibold text-white/90 mb-0.5">min at the gym</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-white">✓</span>
          <span className="text-[10.5px] font-medium text-white">Verified — GPS + workout activity</span>
        </div>
      </div>
      <div className="rounded-[18px] bg-[#1c1c1e] p-3.5 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#0a2a4a] flex items-center justify-center text-[13px]">📍</div>
        <div className="min-w-0">
          <p className="text-[12px] font-bold text-white truncate">Iron Peak Gym</p>
          <p className="text-[10px] text-white/35">Entry + exit GPS matched</p>
        </div>
      </div>
    </div>
  );
}

const MEMBERS = [
  { medal: "🥇", name: "Alex", pct: 94, status: "42m", ok: true },
  { medal: "🥈", name: "You", pct: 81, status: "IN ✓", ok: true, me: true },
  { medal: "🥉", name: "Jordan", pct: 67, status: "IN ✓", ok: true },
  { medal: null, name: "Sam", pct: 40, status: "MISSED", ok: false },
];

function CircleScreen() {
  return (
    <div className="h-full flex flex-col px-4 pt-3">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[15px] font-bold text-white">The Grind Squad</p>
        <span className="text-[9px] font-black text-[#34c759] bg-[#34c759]/10 rounded-full px-2 py-0.5">LIVE</span>
      </div>
      <div className="flex flex-col gap-1.5">
        {MEMBERS.map((m) => (
          <div
            key={m.name}
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl ${m.me ? "bg-[#1a1010]" : "bg-[#1c1c1e]"}`}
          >
            <span className="w-3 shrink-0 text-center text-[10px]">{m.medal ?? ""}</span>
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
              style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
            >
              {m.name[0]}
            </div>
            <span className="flex-1 min-w-0 text-[11px] font-bold text-white truncate">{m.name}</span>
            <span className="shrink-0 text-[9px] text-white/30 w-7 text-right">{m.pct}%</span>
            <span className={`shrink-0 text-[9px] font-black w-10 text-right ${m.ok ? "text-[#34c759]" : "text-[#ff3b30]"}`}>
              {m.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecapScreen() {
  return (
    <div className="h-full flex flex-col px-4 pt-3">
      <p className="text-[15px] font-bold text-white mb-3 text-center">Week complete</p>
      <div className="rounded-[20px] p-4 mb-2.5 text-center" style={{ background: "linear-gradient(135deg, #2d2010, #1e1608)", border: "1px solid #5a4a20" }}>
        <p className="text-[22px] mb-1">🏆</p>
        <p className="text-[9px] font-semibold text-[#c8a840] uppercase tracking-wide mb-0.5">Winner</p>
        <p className="text-[13px] font-bold text-white">Alex</p>
        <p className="text-[10px] text-white/40 mt-0.5">94% consistency</p>
      </div>
      <div className="rounded-[20px] bg-[#2d0f0f] p-4 text-center">
        <p className="text-[22px] mb-1">😬</p>
        <p className="text-[9px] font-semibold text-[#ff6b6b] uppercase tracking-wide mb-0.5">On the hook</p>
        <p className="text-[13px] font-bold text-white">Sam</p>
        <p className="text-[10px] text-white/40 mt-1">
          owes: <span className="text-white/70">buys drinks Friday</span>
        </p>
      </div>
    </div>
  );
}

const SCREEN_COMPONENTS: Record<ScreenKey, React.ComponentType> = {
  checkin: CheckInScreen,
  circle: CircleScreen,
  recap: RecapScreen,
};

export default function AppGlimpse() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % SCREENS.length), 3200);
    return () => clearInterval(t);
  }, []);

  const key = SCREENS[index];
  const caption = CAPTIONS[key];

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <div
          aria-hidden
          className="animate-drift pointer-events-none absolute -inset-10 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--brand-light), var(--brand) 60%, transparent 70%)" }}
        />
        <div className="relative w-[264px] h-[520px] bg-black rounded-[42px] p-[10px] shadow-[0_0_0_2px_rgba(0,0,0,0.06),0_30px_60px_-15px_rgba(0,0,0,0.35)]">
          <div className="relative w-full h-full bg-[#0d0d0f] rounded-[32px] overflow-hidden flex flex-col">
            <StatusBar />
            <div className="flex-1 min-h-0 relative">
              {SCREENS.map((s) => {
                const Comp = SCREEN_COMPONENTS[s];
                return (
                  <div
                    key={s}
                    className="absolute inset-0 transition-opacity duration-500"
                    style={{ opacity: s === key ? 1 : 0, pointerEvents: s === key ? "auto" : "none" }}
                  >
                    <Comp />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 mt-6">
        {SCREENS.map((s, i) => (
          <span
            key={s}
            className="h-1.5 rounded-full transition-all duration-300"
            style={{
              width: i === index ? 20 : 6,
              background: i === index ? "var(--brand)" : "rgba(0,0,0,0.12)",
            }}
          />
        ))}
      </div>

      <p className="mt-3 text-[12px] font-semibold text-[var(--brand)] uppercase tracking-wide">{caption.eyebrow}</p>
      <p className="text-[15px] font-semibold text-[#1c1c1e]">{caption.title}</p>
    </div>
  );
}
