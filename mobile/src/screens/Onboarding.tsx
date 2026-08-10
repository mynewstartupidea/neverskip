import { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { saveProfileName } from "../lib/profileStorage";

type Step = "welcome" | "name" | "time" | "days" | "done";

const STEP_ORDER: Step[] = ["welcome", "name", "time", "days", "done"];

const TIME_CHIPS = [
  { label: "5 AM",  value: "05:00" },
  { label: "6 AM",  value: "06:00" },
  { label: "7 AM",  value: "07:00" },
  { label: "8 AM",  value: "08:00" },
  { label: "12 PM", value: "12:00" },
  { label: "5 PM",  value: "17:00" },
  { label: "6 PM",  value: "18:00" },
  { label: "7 PM",  value: "19:00" },
];

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

// Sequential bubble animation — phase advances over time whenever step changes
function useAnimPhase(step: Step): number {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    setPhase(0);
    const t1 = window.setTimeout(() => setPhase(1), 150);
    const t2 = window.setTimeout(() => setPhase(2), 750);
    const t3 = window.setTimeout(() => setPhase(3), 1300);
    const t4 = window.setTimeout(() => setPhase(4), 1750);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, [step]);
  return phase;
}

function JAvatar() {
  return (
    <div
      className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-black text-white"
      style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
    >
      J
    </div>
  );
}

function CoachBubble({ children, visible }: { children: React.ReactNode; visible: boolean }) {
  return (
    <div className={`flex items-end gap-2 transition-all duration-300 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"}`}>
      <JAvatar />
      <div
        className="bg-[#1a1a1e] border border-white/[0.07] text-white text-[14px] leading-[1.45] px-[14px] py-[10px]"
        style={{ borderRadius: "18px 18px 18px 4px", maxWidth: 232 }}
      >
        {children}
      </div>
    </div>
  );
}

function fade(visible: boolean) {
  return `transition-all duration-300 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"}`;
}

export default function Onboarding() {
  const { completeOnboarding, updateDisplayName } = useApp();
  const [step, setStep] = useState<Step>("welcome");
  const [name, setName] = useState("");
  const [gymTime, setGymTime] = useState("06:30");
  const [customTime, setCustomTime] = useState(false);
  const [daysPerWeek, setDaysPerWeek] = useState(4);

  const phase = useAnimPhase(step);
  const stepIndex = STEP_ORDER.indexOf(step);

  function vis(n: number) { return phase >= n; }

  function handleName() {
    const trimmed = name.trim();
    if (!trimmed) return;
    saveProfileName(trimmed);
    updateDisplayName(trimmed);
    setStep("time");
  }

  function handleDone() {
    completeOnboarding({ gymTime, daysPerWeek, skipCircle: true, stakesText: "" });
  }

  return (
    <div className="h-full flex flex-col bg-[#0d0d0f]">

      {/* Progress dots — 4 dots (welcome/name/time/days), done has no dot */}
      <div className="pt-4 px-6 flex gap-1.5 shrink-0">
        {STEP_ORDER.slice(0, 4).map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i <= stepIndex ? "bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a]" : "bg-white/10"
            }`}
          />
        ))}
      </div>

      {/* Scrollable chat area */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-5 pt-8 pb-4 flex flex-col gap-3">

        {/* ── WELCOME ── */}
        {step === "welcome" && (
          <>
            <CoachBubble visible={vis(1)}>
              Hey. I'm{" "}
              <span style={{ color: "#ff6b00", fontWeight: 700 }}>Jessica</span>.
            </CoachBubble>
            <CoachBubble visible={vis(2)}>
              Most people quit the gym by week 3.<br />
              You won't — because your circle won't let you.
            </CoachBubble>
            <CoachBubble visible={vis(3)}>
              <span className="text-white/50 text-[13px]">Takes 60 seconds to set up.</span>
            </CoachBubble>
            <div className={`flex justify-end ${fade(vis(4))}`}>
              <button
                onClick={() => setStep("name")}
                className="text-white text-[14px] font-bold px-4 py-[10px] active:opacity-75 transition-opacity"
                style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)", borderRadius: "18px 18px 4px 18px" }}
              >
                Let's go →
              </button>
            </div>
          </>
        )}

        {/* ── NAME ── */}
        {step === "name" && (
          <>
            <CoachBubble visible={vis(1)}>
              First — what do I call you?
            </CoachBubble>
            <div className={`flex flex-col gap-3 ${fade(vis(2))}`}>
              <div className="flex justify-end">
                <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Your reply</span>
              </div>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleName()}
                placeholder="Your first name…"
                maxLength={20}
                autoFocus
                className="w-full bg-[#1c1c1e] border border-white/[0.08] rounded-2xl px-4 py-4 text-[16px] font-semibold text-white outline-none placeholder:text-white/20 focus:border-[#ff6b00]/40"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleName}
                  disabled={!name.trim()}
                  className="text-white text-[14px] font-bold px-4 py-[10px] active:opacity-75 transition-opacity disabled:opacity-30"
                  style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)", borderRadius: "18px 18px 4px 18px" }}
                >
                  That's me →
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── TIME ── */}
        {step === "time" && (
          <>
            <CoachBubble visible={vis(1)}>
              What time do you usually go to the gym{name ? `, ${name}` : ""}?
            </CoachBubble>
            <CoachBubble visible={vis(2)}>
              <span className="text-white/50 text-[13px]">We'll remind you right before your gym window closes.</span>
            </CoachBubble>
            <div className={`flex flex-col gap-3 ${fade(vis(3))}`}>
              <div className="flex justify-end">
                <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Your reply</span>
              </div>
              {/* Custom time input */}
              <input
                type="time"
                value={gymTime}
                onChange={e => { setGymTime(e.target.value); setCustomTime(true); }}
                className="w-full py-3.5 px-4 rounded-2xl text-[14px] font-bold text-white bg-[#1a1a1e] border outline-none"
                style={{ borderColor: customTime ? "#ff6b00" : "rgba(255,255,255,0.07)" }}
              />
              {/* Preset chips */}
              <div className="flex flex-wrap gap-2 justify-end">
                {TIME_CHIPS.map(t => (
                  <button
                    key={t.value}
                    onClick={() => { setGymTime(t.value); setCustomTime(false); }}
                    className="px-3 py-2 rounded-full text-[13px] font-bold transition-all active:scale-95"
                    style={
                      gymTime === t.value && !customTime
                        ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)", color: "#fff" }
                        : { background: "#1a1a1e", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.07)" }
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ── DAYS ── */}
        {step === "days" && (
          <>
            <CoachBubble visible={vis(1)}>
              How many days a week are you committing to the gym?
            </CoachBubble>
            <CoachBubble visible={vis(2)}>
              <span className="text-white/50 text-[13px]">Be honest — your circle will see your check-ins.</span>
            </CoachBubble>
            <div className={`flex flex-col gap-4 ${fade(vis(3))}`}>
              <div className="flex justify-end">
                <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Your reply</span>
              </div>
              {/* Day bubbles */}
              <div className="flex gap-2">
                {DAY_LABELS.map((d, i) => {
                  const active = i < daysPerWeek;
                  return (
                    <button
                      key={i}
                      onClick={() => setDaysPerWeek(i + 1)}
                      className={`flex-1 aspect-square rounded-xl flex items-center justify-center text-[13px] font-black transition-all ${
                        active ? "text-white shadow-md shadow-orange-900/30" : "bg-[#1c1c1e] text-white/20 border border-white/[0.06]"
                      }`}
                      style={active ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" } : {}}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
              {/* Stepper */}
              <div className="bg-[#1c1c1e] rounded-3xl px-5 py-4 flex items-center justify-between border border-white/[0.06]">
                <button
                  onClick={() => setDaysPerWeek(d => Math.max(1, d - 1))}
                  className="w-11 h-11 rounded-full bg-[#2c2c2e] text-white text-2xl font-bold flex items-center justify-center active:scale-95 transition-transform"
                >
                  −
                </button>
                <div className="text-center">
                  <p className="text-[52px] font-black text-white tabular-nums leading-none">{daysPerWeek}</p>
                  <p className="text-[12px] text-white/30 mt-1">days / week</p>
                </div>
                <button
                  onClick={() => setDaysPerWeek(d => Math.min(7, d + 1))}
                  className="w-11 h-11 rounded-full bg-[#2c2c2e] text-white text-2xl font-bold flex items-center justify-center active:scale-95 transition-transform"
                >
                  +
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── DONE ── */}
        {step === "done" && (
          <div className="flex flex-col items-center text-center py-16 gap-5">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-4xl"
              style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)", boxShadow: "0 0 40px rgba(255,107,0,0.35)" }}
            >
              🔥
            </div>
            <div>
              <p className="text-[32px] font-black text-white tracking-tight leading-[1.15]">
                You're in{name ? `,\n${name}` : ""}.
              </p>
            </div>
            <p className="text-[14px] text-white/40 leading-relaxed max-w-[220px]">
              Your circle is watching. Show up every day and make it count.
            </p>
          </div>
        )}

      </div>

      {/* Bottom CTA */}
      <div className="shrink-0 px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-3 flex flex-col gap-2.5">
        {step === "time" && (
          <button
            onClick={() => setStep("days")}
            className="w-full rounded-2xl py-[17px] text-[16px] font-black tracking-wide text-white active:opacity-80 transition-opacity shadow-lg shadow-orange-900/25"
            style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
          >
            Continue
          </button>
        )}
        {step === "days" && (
          <button
            onClick={() => setStep("done")}
            className="w-full rounded-2xl py-[17px] text-[16px] font-black tracking-wide text-white active:opacity-80 transition-opacity shadow-lg shadow-orange-900/25"
            style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
          >
            Continue
          </button>
        )}
        {step === "done" && (
          <button
            onClick={handleDone}
            className="w-full rounded-2xl py-[17px] text-[16px] font-black tracking-wide text-white active:opacity-80 transition-opacity shadow-lg shadow-orange-900/25"
            style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
          >
            Start NeverSkip 🔥
          </button>
        )}
      </div>

    </div>
  );
}
