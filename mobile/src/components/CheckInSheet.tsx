import { useEffect, useState } from "react";
import { Geolocation } from "@capacitor/geolocation";
import { useApp } from "../context/AppContext";
import { getGymLocation, distanceToGymMeters, GYM_RADIUS_METERS } from "../lib/gymLocation";
import { hapticLight, hapticSuccess, hapticError } from "../lib/haptics";

type Step = "location" | "duration" | "celebration" | "milestone";
type GpsStatus = "idle" | "checking" | "verified" | "outside" | "error";

const PRESETS = [30, 45, 60, 75, 90];

function Spinner() {
  return (
    <div className="w-8 h-8 rounded-full border-[3px] border-[#ff6b00]/20 border-t-[#ff6b00] animate-spin mx-auto" />
  );
}

export default function CheckInSheet() {
  const { closeCheckIn, performCheckIn, me } = useApp();

  const hasGym = !!getGymLocation();
  const [step, setStep] = useState<Step>(hasGym ? "location" : "duration");
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>("idle");
  const [distanceM, setDistanceM] = useState<number | null>(null);
  const [verified, setVerified] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const [customVal, setCustomVal] = useState("");
  const [loading, setLoading] = useState(false);
  const [milestoneStreak, setMilestoneStreak] = useState(0);

  const alreadyCheckedIn = me.todayStatus === "checked-in";

  useEffect(() => {
    async function requestAndVerify() {
      try {
        const status = await Geolocation.checkPermissions();
        if (status.location === "prompt" || status.location === "prompt-with-rationale") {
          await Geolocation.requestPermissions();
        }
      } catch {}
      if (hasGym) handleVerifyGPS();
    }
    requestAndVerify();
  }, []);

  async function handleVerifyGPS() {
    setGpsStatus("checking");
    try {
      const gymLoc = getGymLocation();
      if (!gymLoc) { setStep("duration"); return; }
      const pos = await Geolocation.getCurrentPosition({ timeout: 10000, enableHighAccuracy: true });
      const dist = distanceToGymMeters(pos.coords.latitude, pos.coords.longitude);
      if (dist === null) { setGpsStatus("error"); hapticError(); return; }
      setDistanceM(dist);
      if (dist <= GYM_RADIUS_METERS) {
        setGpsStatus("verified");
        setVerified(true);
        hapticSuccess();
        setTimeout(() => setStep("duration"), 900);
      } else {
        setGpsStatus("outside");
        hapticError();
      }
    } catch {
      setGpsStatus("error");
      hapticError();
    }
  }

  function handleCheckIn() {
    const mins = duration ?? (customVal ? parseInt(customVal) : null);
    if (!mins || mins < 1) return;
    setLoading(true);
    const notAlreadyIn = me.todayStatus !== "checked-in";
    const newStreak = notAlreadyIn ? me.streak + 1 : me.streak;
    const isMilestone = notAlreadyIn && [7, 14, 30, 50, 100, 365].includes(newStreak);
    performCheckIn({ durationMin: mins, verified, manual: !verified });
    hapticSuccess();
    setLoading(false);
    if (isMilestone) {
      setMilestoneStreak(newStreak);
      setStep("milestone");
      setTimeout(() => closeCheckIn(), 3800);
    } else {
      setStep("celebration");
      setTimeout(() => closeCheckIn(), 2600);
    }
  }

  // ── MILESTONE ─────────────────────────────────────────────────────────────
  if (step === "milestone") {
    const MILESTONE_COPY: Record<number, [string, string]> = {
      7:   ["7 days.", "One week. No excuses, no skips."],
      14:  ["14 days.", "Two weeks straight. This is becoming a habit."],
      30:  ["30 days.", "One month. You're not the person who quits anymore."],
      50:  ["50 days.", "The gym knows your name now."],
      100: ["100 days.", "Triple digits. You're in rare company."],
      365: ["365 days.", "A full year. You actually showed up every single day."],
    };
    const [headline, sub] = MILESTONE_COPY[milestoneStreak] ?? [`${milestoneStreak} days.`, "Keep going."];
    return (
      <div
        className="absolute inset-0 z-50 flex flex-col items-center justify-center animate-fade-in"
        style={{ background: "linear-gradient(to bottom, #120d00, #0d0900, #0d0d0f)" }}
        onClick={closeCheckIn}
      >
        {/* Gold radiating rings */}
        <div className="relative w-56 h-56 flex items-center justify-center mb-8">
          <div className="absolute inset-0 rounded-full border-2 border-[#f4d020]/40 animate-ping-slow" />
          <div className="absolute inset-0 rounded-full border-2 border-[#f4d020]/25 animate-ping-slow-2" />
          <div className="absolute inset-0 rounded-full border-2 border-[#f4d020]/12 animate-ping-slow-3" />
          <div
            className="w-40 h-40 rounded-full flex flex-col items-center justify-center animate-gold-pulse"
            style={{
              background: "rgba(244, 208, 32, 0.08)",
              border: "2px solid rgba(244, 208, 32, 0.45)",
            }}
          >
            <span className="text-[56px] leading-none">🔥</span>
          </div>
        </div>

        <div className="text-center px-8">
          <p
            className="text-[52px] font-black text-[#f4d020] leading-none mb-2 animate-streak-pop"
            style={{ textShadow: "0 0 60px rgba(244,208,32,0.6)" }}
          >
            {headline}
          </p>
          <p className="text-[20px] font-bold text-white/70 leading-snug">{sub}</p>
        </div>

        <p className="text-[12px] text-white/20 mt-14 tracking-widest uppercase">Tap to continue</p>
      </div>
    );
  }

  // ── CELEBRATION ────────────────────────────────────────────────────────────
  if (step === "celebration") {
    return (
      <div
        className="absolute inset-0 z-50 flex flex-col items-center justify-center animate-fade-in"
        style={{ background: "linear-gradient(to bottom, #050e08, #0a1a0e)" }}
        onClick={closeCheckIn}
      >
        {/* Radiating rings */}
        <div className="relative w-52 h-52 flex items-center justify-center mb-8">
          <div className="absolute inset-0 rounded-full border-2 border-[#34c759]/30 animate-ping-slow" />
          <div className="absolute inset-0 rounded-full border-2 border-[#34c759]/20 animate-ping-slow-2" />
          <div className="absolute inset-0 rounded-full border-2 border-[#34c759]/10 animate-ping-slow-3" />

          {/* Center circle */}
          <div
            className="w-36 h-36 rounded-full flex flex-col items-center justify-center"
            style={{ background: "rgba(52,199,89,0.12)", border: "2px solid rgba(52,199,89,0.3)", boxShadow: "0 0 60px rgba(52,199,89,0.2)" }}
          >
            <span className="text-[52px] leading-none">✅</span>
          </div>
        </div>

        <p className="text-[34px] font-black text-white tracking-tight mb-2 animate-streak-pop">
          You showed up.
        </p>

        {me.streak > 0 && (
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[22px]">🔥</span>
            <span className="text-[20px] font-black text-[#ff8c40]">{me.streak} day streak</span>
          </div>
        )}

        <p className="text-[12px] text-white/20 mt-10 tracking-widest uppercase">Tap anywhere to close</p>
      </div>
    );
  }

  // ── SHEET ─────────────────────────────────────────────────────────────────
  return (
    <div className="absolute inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={closeCheckIn} />

      <div className="relative w-full bg-[#161618] rounded-t-[32px] pb-[max(env(safe-area-inset-bottom),28px)] animate-sheet-up overflow-hidden">
        <div className="h-[3px] bg-gradient-to-r from-[#ff6b00] to-[#ff3b7a] rounded-full mx-5 mt-3" />
        <div className="w-10 h-1 bg-white/10 rounded-full mx-auto mt-2 mb-5" />

        {/* Already checked in */}
        {alreadyCheckedIn ? (
          <div className="px-5 pb-4 flex flex-col items-center gap-4 py-6">
            <div className="w-16 h-16 rounded-full bg-[#34c759]/15 flex items-center justify-center text-3xl">✅</div>
            <div className="text-center">
              <p className="text-[20px] font-black text-white">Already in for today</p>
              <p className="text-[14px] text-white/40 mt-1">{me.todayDurationMin} min logged</p>
            </div>
            <button onClick={closeCheckIn} className="w-full bg-white/10 text-white rounded-2xl py-4 text-[16px] font-bold">Done</button>
          </div>

        /* Location step */
        ) : step === "location" ? (
          <div className="px-5 pb-4">
            <h2 className="text-[22px] font-black text-white mb-1">Verifying location…</h2>
            <p className="text-[13px] text-white/35 mb-6">Checking you're at your gym</p>

            <div className={`rounded-2xl p-6 mb-5 flex flex-col items-center gap-3 border ${
              gpsStatus === "verified"
                ? "bg-[#34c759]/10 border-[#34c759]/25"
                : "bg-white/[0.04] border-white/[0.06]"
            }`}>
              {gpsStatus === "checking" && (
                <><Spinner /><p className="text-[14px] font-semibold text-white/50">Getting your location…</p></>
              )}
              {gpsStatus === "verified" && (
                <>
                  <div className="w-14 h-14 rounded-full bg-[#34c759]/20 flex items-center justify-center text-3xl">✓</div>
                  <div className="text-center">
                    <p className="text-[16px] font-black text-[#34c759]">You're at the gym</p>
                    {distanceM !== null && <p className="text-[12px] text-white/35 mt-0.5">{Math.round(distanceM)}m from saved location</p>}
                  </div>
                </>
              )}
              {gpsStatus === "outside" && (
                <>
                  <div className="w-14 h-14 rounded-full bg-white/[0.07] flex items-center justify-center text-3xl">📍</div>
                  <div className="text-center">
                    <p className="text-[14px] font-bold text-white">Not at your gym</p>
                    {distanceM !== null && <p className="text-[12px] text-white/35 mt-0.5">{Math.round(distanceM)}m away</p>}
                  </div>
                  <button onClick={handleVerifyGPS} className="text-[#007aff] text-[13px] font-semibold">Try again</button>
                </>
              )}
              {gpsStatus === "error" && (
                <>
                  <div className="w-14 h-14 rounded-full bg-white/[0.07] flex items-center justify-center text-3xl">⚠️</div>
                  <p className="text-[14px] font-bold text-white">Location unavailable</p>
                  <button onClick={handleVerifyGPS} className="text-[#007aff] text-[13px] font-semibold">Try again</button>
                </>
              )}
            </div>

            {gpsStatus !== "checking" && gpsStatus !== "verified" && (
              <button
                onClick={() => { hapticLight(); setStep("duration"); }}
                className="w-full bg-white/[0.07] text-white/60 rounded-2xl py-4 text-[15px] font-bold active:opacity-80"
              >
                Continue without GPS →
              </button>
            )}
          </div>

        /* Duration step */
        ) : (
          <div className="px-5 pb-4">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-[22px] font-black text-white mb-1">How long did you train?</h2>
                <p className="text-[13px] text-white/35">Pick your session length</p>
              </div>
              {hasGym && (
                <span className={`text-[11px] font-bold rounded-full px-2.5 py-1 shrink-0 ml-3 mt-0.5 ${
                  verified
                    ? "text-[#34c759] bg-[#34c759]/10 border border-[#34c759]/20"
                    : "text-white/25 bg-white/[0.05]"
                }`}>
                  {verified ? "GPS ✓" : "Manual"}
                </span>
              )}
            </div>

            <div className="flex gap-2 mb-3">
              {PRESETS.map(m => (
                <button
                  key={m}
                  onClick={() => { hapticLight(); setDuration(m); setCustomVal(""); }}
                  className={`flex-1 py-4 rounded-2xl text-[15px] font-black transition-colors active:opacity-80 ${
                    duration === m ? "text-white" : "bg-white/[0.07] text-white/60"
                  }`}
                  style={duration === m ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" } : {}}
                >
                  {m}m
                </button>
              ))}
            </div>

            <div className="bg-white/[0.05] rounded-2xl px-4 py-3.5 flex items-center gap-3 mb-5 border border-white/[0.06]">
              <span className="text-[13px] text-white/30">Custom</span>
              <input
                type="number" inputMode="numeric" min={1} max={300}
                value={customVal}
                onChange={e => { setCustomVal(e.target.value); setDuration(null); }}
                placeholder="enter minutes"
                className="flex-1 bg-transparent text-white text-[15px] font-bold outline-none placeholder:text-white/20"
              />
              {customVal && <span className="text-[13px] text-white/30">min</span>}
            </div>

            <button
              onClick={handleCheckIn}
              disabled={(!duration && !customVal) || loading}
              className="w-full disabled:from-[#2c2c2e] disabled:to-[#2c2c2e] disabled:text-white/20 text-white rounded-2xl py-5 text-[17px] font-black active:opacity-80 transition-all shadow-lg shadow-orange-900/20"
              style={(!duration && !customVal) || loading
                ? {}
                : { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
            >
              {loading ? "Saving…" : "CHECK IN"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
