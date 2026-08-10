import { useState, useRef } from "react";

const COLORS = [
  "#ff6b00", "#ff3b7a", "#5856d6", "#34c759", "#ff9500",
  "#007aff", "#ff2d55", "#af52de", "#00c7be", "#a2845e",
];

const DEFAULT_STAKES = [
  { emoji: "🍕", text: "Buy the crew pizza" },
  { emoji: "💀", text: "Leg day 3x next week" },
  { emoji: "📸", text: "Post your most embarrassing gym selfie" },
  { emoji: "💸", text: "Venmo someone in the circle $5" },
  { emoji: "🫠", text: "50 burpees on a live FaceTime call" },
  { emoji: "🩰", text: "Wear something ridiculous to the gym" },
  { emoji: "☕", text: "Buy everyone in the circle a coffee" },
  { emoji: "📣", text: "Post an IG story saying you skipped" },
  { emoji: "🧊", text: "Cold shower every morning for a week" },
  { emoji: "🎤", text: "Send a voice note roasting yourself" },
];

const N = DEFAULT_STAKES.length;
const SEG = 360 / N; // 36° per segment
const CX = 150, CY = 150, R = 132;

function slicePath(i: number): string {
  const a1 = ((i * SEG - 90) * Math.PI) / 180;
  const a2 = (((i + 1) * SEG - 90) * Math.PI) / 180;
  const x1 = (CX + R * Math.cos(a1)).toFixed(3);
  const y1 = (CY + R * Math.sin(a1)).toFixed(3);
  const x2 = (CX + R * Math.cos(a2)).toFixed(3);
  const y2 = (CY + R * Math.sin(a2)).toFixed(3);
  return `M ${CX} ${CY} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`;
}

function emojiPos(i: number) {
  const a = (((i + 0.5) * SEG - 90) * Math.PI) / 180;
  return { x: CX + R * 0.66 * Math.cos(a), y: CY + R * 0.66 * Math.sin(a) };
}

type Phase = "idle" | "spinning" | "result" | "editing";

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (stake: string) => void;
}

export default function SpinWheelSheet({ open, onClose, onSelect }: Props) {
  const [stakes, setStakes] = useState(DEFAULT_STAKES);
  const [rotation, setRotation] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [winner, setWinner] = useState<number | null>(null);
  const [drafts, setDrafts] = useState(DEFAULT_STAKES.map((s) => s.text));
  const isSpinning = useRef(false);
  const totalRot = useRef(0);

  if (!open) return null;

  function spin() {
    if (isSpinning.current) return;
    isSpinning.current = true;
    setPhase("spinning");
    setWinner(null);

    const extra = Math.random() * 360;
    const newTotal = totalRot.current + (6 + Math.random() * 3) * 360 + extra;
    totalRot.current = newTotal;
    setRotation(newTotal);

    setTimeout(() => {
      const finalAngle = newTotal % 360;
      const normalized = (360 - finalAngle) % 360;
      const idx = Math.floor(normalized / SEG) % N;
      setWinner(idx);
      setPhase("result");
      isSpinning.current = false;
    }, 3700);
  }

  function spinAgain() {
    spin();
  }

  function useThisStake() {
    if (winner !== null) {
      onSelect(stakes[winner].text);
      onClose();
    }
  }

  function openEdit() {
    setDrafts(stakes.map((s) => s.text));
    setPhase("editing");
  }

  function saveEdits() {
    setStakes((prev) => prev.map((s, i) => ({ ...s, text: drafts[i] })));
    setPhase(winner !== null ? "result" : "idle");
  }

  const winnerStake = winner !== null ? stakes[winner] : null;

  /* ── EDIT MODE ─────────────────────────────────────────── */
  if (phase === "editing") {
    return (
      <div className="fixed inset-0 z-50 flex flex-col justify-end">
        <div className="absolute inset-0 bg-black/70" />
        <div
          className="relative rounded-t-3xl animate-sheet-up flex flex-col overflow-hidden"
          style={{ background: "#111113", maxHeight: "92vh" }}
        >
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-white/20" />
          </div>

          {/* Header */}
          <div className="flex items-center gap-3 px-5 py-3">
            <button
              onClick={saveEdits}
              className="text-[#ff6b00] text-sm font-semibold active:opacity-60"
            >
              ← Done
            </button>
            <p className="font-black text-white text-base flex-1">Edit stakes</p>
            <button
              onClick={() => setDrafts(DEFAULT_STAKES.map((s) => s.text))}
              className="text-white/30 text-xs font-medium active:opacity-60"
            >
              Reset
            </button>
          </div>

          {/* List */}
          <div className="overflow-y-auto px-5 pb-4" style={{ flex: 1 }}>
            {stakes.map((s, i) => (
              <div key={i} className="flex items-center gap-3 mb-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-lg"
                  style={{ background: COLORS[i] + "28" }}
                >
                  {s.emoji}
                </div>
                <input
                  className="flex-1 rounded-xl px-3 py-2.5 text-[14px] font-medium text-white outline-none"
                  style={{ background: "#1c1c1e", border: "1px solid rgba(255,255,255,0.08)" }}
                  value={drafts[i]}
                  onChange={(e) => {
                    const next = [...drafts];
                    next[i] = e.target.value;
                    setDrafts(next);
                  }}
                  maxLength={60}
                />
              </div>
            ))}
          </div>

          <div className="px-5 pb-10">
            <button
              onClick={saveEdits}
              className="w-full py-4 rounded-2xl font-black text-white text-base active:opacity-80"
              style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
            >
              Save changes
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── MAIN + RESULT MODE ─────────────────────────────────── */
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/70" onClick={phase === "spinning" ? undefined : onClose} />

      <div
        className="relative rounded-t-3xl animate-sheet-up flex flex-col items-center"
        style={{ background: "#111113" }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2 w-full">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        <div className="text-center px-5 mb-2">
          <h2 className="text-[18px] font-black text-white">Spin your stake 🎰</h2>
          <p className="text-white/35 text-[12px] mt-0.5">
            {phase === "result" ? "Use it or spin again" : "No idea? Let fate decide"}
          </p>
        </div>

        {/* Wheel */}
        <div className="relative" style={{ width: 300, height: 308 }}>
          {/* Pointer */}
          <div
            className="absolute left-1/2 -translate-x-1/2 z-10"
            style={{ top: 1 }}
          >
            <svg width="22" height="26" viewBox="0 0 22 26">
              <polygon
                points="11,26 0,0 22,0"
                fill="white"
                style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.7))" }}
              />
            </svg>
          </div>

          {/* SVG Wheel */}
          <svg
            viewBox="0 0 300 300"
            width={300}
            height={300}
            style={{ display: "block", marginTop: 8 }}
          >
            {/* Outer glow ring */}
            <circle
              cx={CX} cy={CY} r={R + 8}
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="2"
            />

            {/* Rotating group */}
            <g
              style={{
                transformOrigin: `${CX}px ${CY}px`,
                transform: `rotate(${rotation}deg)`,
                transition:
                  phase === "spinning"
                    ? "transform 3.6s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
                    : "none",
              }}
            >
              {stakes.map((s, i) => {
                const pos = emojiPos(i);
                const dimmed = phase === "result" && winner !== i;
                return (
                  <g key={i}>
                    <path
                      d={slicePath(i)}
                      fill={COLORS[i]}
                      opacity={dimmed ? 0.28 : 1}
                      stroke="#111113"
                      strokeWidth="2.5"
                      style={{ transition: "opacity 0.4s ease" }}
                    />
                    <text
                      x={pos.x}
                      y={pos.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="18"
                      opacity={dimmed ? 0.4 : 1}
                      style={{ userSelect: "none", pointerEvents: "none", transition: "opacity 0.4s ease" }}
                    >
                      {s.emoji}
                    </text>
                  </g>
                );
              })}

              {/* Hub */}
              <circle cx={CX} cy={CY} r="24" fill="#111113" />
              <circle
                cx={CX} cy={CY} r="17"
                fill="#1c1c1e"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1.5"
              />
            </g>

            {/* Fixed center dot */}
            <circle cx={CX} cy={CY} r="5" fill="rgba(255,255,255,0.25)" />
          </svg>
        </div>

        {/* Winner card */}
        {phase === "result" && winnerStake && winner !== null && (
          <div
            className="mx-5 w-full px-4 py-3.5 rounded-2xl flex items-center gap-3 mb-3"
            style={{
              maxWidth: "calc(100% - 40px)",
              background: COLORS[winner] + "1a",
              border: `1px solid ${COLORS[winner]}50`,
            }}
          >
            <span className="text-2xl flex-shrink-0">{winnerStake.emoji}</span>
            <div className="flex-1 min-w-0">
              <p className="text-white font-black text-[15px] leading-tight">{winnerStake.text}</p>
              <p className="text-white/35 text-[11px] mt-0.5 font-medium">Your stake this week</p>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="px-5 pb-4 w-full flex flex-col gap-3" style={{ maxWidth: 340 }}>
          {phase === "result" ? (
            <div className="flex gap-3">
              <button
                onClick={spinAgain}
                className="flex-1 py-3.5 rounded-2xl font-bold text-white/65 text-[14px] active:opacity-70"
                style={{ background: "#1c1c1e", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                Spin again
              </button>
              <button
                onClick={useThisStake}
                className="flex-1 py-3.5 rounded-2xl font-black text-white text-[14px] active:opacity-80"
                style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
              >
                Use this ✓
              </button>
            </div>
          ) : (
            <button
              onClick={spin}
              disabled={phase === "spinning"}
              className="w-full py-4 rounded-2xl font-black text-white text-[17px] active:opacity-80 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
            >
              {phase === "spinning" ? "Spinning…" : "SPIN 🎰"}
            </button>
          )}

          <button
            onClick={openEdit}
            className="text-white/25 text-[12px] font-medium text-center active:text-white/50 pb-4"
          >
            Edit options
          </button>
        </div>
      </div>
    </div>
  );
}
