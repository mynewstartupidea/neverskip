import { useEffect, useRef, useState } from "react";

const PRESETS = [
  { label: "1 min", seconds: 60 },
  { label: "90 sec", seconds: 90 },
  { label: "2 min", seconds: 120 },
  { label: "3 min", seconds: 180 },
];

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface Props {
  onClose: () => void;
}

export default function RestTimer({ onClose }: Props) {
  const [total, setTotal] = useState(90);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<number | null>(null);

  function clearTimer() {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  function start(seconds: number) {
    clearTimer();
    setTotal(seconds);
    setRemaining(seconds);
    setRunning(true);
  }

  useEffect(() => {
    if (!running) return;
    intervalRef.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r === null || r <= 1) {
          setRunning(false);
          clearTimer();
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return clearTimer;
  }, [running]);

  useEffect(() => clearTimer, []);

  const progress = remaining !== null ? remaining / total : 1;
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const done = remaining === 0 && !running;

  const displaySecs = remaining ?? total;
  const mins = Math.floor(displaySecs / 60);
  const secs = displaySecs % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, "0")}`;

  return (
    <div className="absolute inset-0 bg-black/55 flex items-center justify-center z-50 animate-fade-in px-5">
      <div className="bg-[#1c1c1e] rounded-[32px] p-6 w-full">
        <div className="flex items-center justify-between mb-5">
          <p className="text-[17px] font-bold text-white">Rest Timer</p>
          <button
            onClick={onClose}
            className="text-[#007aff] text-[15px] font-medium active:opacity-60 transition-opacity"
          >
            Done
          </button>
        </div>

        {/* Circular countdown */}
        <div className="flex items-center justify-center mb-5">
          <div className="relative w-32 h-32">
            <svg width="128" height="128" className="-rotate-90">
              <circle
                cx="64" cy="64" r={RADIUS}
                fill="none"
                stroke="#3a3a3c"
                strokeWidth="8"
              />
              <circle
                cx="64" cy="64" r={RADIUS}
                fill="none"
                stroke={done ? "#34c759" : "#007aff"}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                style={{ transition: running ? "stroke-dashoffset 1s linear" : "none" }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              {done ? (
                <span className="text-[32px]">✅</span>
              ) : (
                <span className="text-[26px] font-bold text-white tabular-nums">{timeStr}</span>
              )}
            </div>
          </div>
        </div>

        {/* Preset buttons */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {PRESETS.map((p) => (
            <button
              key={p.seconds}
              onClick={() => start(p.seconds)}
              className={`py-2 rounded-xl text-[12px] font-semibold transition-colors active:opacity-70 ${
                total === p.seconds && (running || remaining !== null)
                  ? "bg-[#007aff] text-white"
                  : "bg-[#2c2c2e] text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Action button */}
        {!running && !done && remaining === null && (
          <button
            onClick={() => start(total)}
            className="w-full bg-[#007aff] text-white rounded-2xl py-3.5 text-[15px] font-semibold active:opacity-80 transition-opacity"
          >
            Start
          </button>
        )}
        {running && (
          <button
            onClick={() => { clearTimer(); setRunning(false); setRemaining(0); }}
            className="w-full bg-[#2c2c2e] text-[#8e8e93] rounded-2xl py-3.5 text-[15px] font-semibold active:opacity-80 transition-opacity"
          >
            Skip
          </button>
        )}
        {(done || (!running && remaining !== null && remaining > 0)) && (
          <button
            onClick={() => start(total)}
            className="w-full bg-[#2c2c2e] text-white rounded-2xl py-3.5 text-[15px] font-semibold active:opacity-80 transition-opacity"
          >
            {done ? "Restart" : "Resume"}
          </button>
        )}
      </div>
    </div>
  );
}
