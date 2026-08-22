"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ─── Sound synthesis (no audio files — generated with Web Audio API) ─────────

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  return audioCtx;
}

function playChirp(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  const now = ctx.currentTime;
  [0, 0.1].forEach((offset, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const startFreq = 2100 + i * 350;
    osc.frequency.setValueAtTime(startFreq, now + offset);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.55, now + offset + 0.12);
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.16, now + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.17);
  });
}

function playThud(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(170, now);
  osc.frequency.exponentialRampToValueAtTime(55, now + 0.18);
  gain.gain.setValueAtTime(0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);

  const bufferSize = Math.floor(ctx.sampleRate * 0.15);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.09, now);
  noise.connect(noiseGain).connect(ctx.destination);
  noise.start(now);
}

// ─── Hooks ─────────────────────────────────────────────────────────────────

function useScrollProgress(ref: React.RefObject<HTMLDivElement | null>) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let raf = 0;
    function measure() {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const scrolled = -rect.top;
      const p = total > 0 ? Math.min(1, Math.max(0, scrolled / total)) : 0;
      setProgress(p);
    }
    function onScroll() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    }
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
  return progress;
}

function useSectionChirp(muted: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let wasVisible = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !wasVisible) {
          wasVisible = true;
          playChirp(muted);
        } else if (!entry.isIntersecting) {
          wasVisible = false;
        }
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [muted]);
  return ref;
}

// ─── Bird SVG ────────────────────────────────────────────────────────────────

function Bird({ perched }: { perched: boolean }) {
  return (
    <svg width="72" height="60" viewBox="0 0 72 60" fill="none" style={{ overflow: "visible" }}>
      <ellipse cx="34" cy="34" rx="19" ry="14" fill="#8a6c53" />
      <ellipse cx="34" cy="34" rx="19" ry="14" fill="url(#bird-shade)" />
      <circle cx="52" cy="24" r="9" fill="#8a6c53" />
      <path d="M60 23l8 3-8 3z" fill="#e8a33d" />
      <circle cx="54.5" cy="21.5" r="1.6" fill="#1c1c1e" />
      <path
        d="M22 30 C10 26, 4 32, 2 22"
        stroke="none"
        fill="#6b5340"
        className={perched ? "wing-idle" : "wing-flap"}
        style={{ transformOrigin: "22px 28px" }}
      />
      <path d="M40 46 L36 56 L34 46 Z" fill="#e8a33d" />
      <path d="M30 46 L27 56 L25 45 Z" fill="#e8a33d" />
      <defs>
        <radialGradient id="bird-shade" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0%" stopColor="#a4826a" />
          <stop offset="100%" stopColor="#6b5340" />
        </radialGradient>
      </defs>
    </svg>
  );
}

// ─── Net texture (pure CSS, no assets) ───────────────────────────────────────

function NetMesh({ opacity = 1, shimmer = false }: { opacity?: number; shimmer?: boolean }) {
  return (
    <div
      aria-hidden
      className={`absolute inset-0 pointer-events-none ${shimmer ? "net-shimmer" : ""}`}
      style={{
        opacity,
        backgroundImage: `repeating-linear-gradient(45deg, rgba(255,255,255,0.55) 0 1.5px, transparent 1.5px 22px),
                           repeating-linear-gradient(-45deg, rgba(255,255,255,0.55) 0 1.5px, transparent 1.5px 22px)`,
        mixBlendMode: "screen",
      }}
    />
  );
}

// ─── Mute toggle ──────────────────────────────────────────────────────────────

function MuteToggle({ muted, onToggle }: { muted: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label={muted ? "Unmute sound" : "Mute sound"}
      className="fixed top-5 right-5 z-40 w-11 h-11 rounded-full bg-white/90 backdrop-blur shadow-lg flex items-center justify-center text-[18px] active:scale-90 transition-transform"
    >
      {muted ? "🔇" : "🔊"}
    </button>
  );
}

// ─── Entry gate (unlocks audio via user gesture) ────────────────────────────

function EntryGate({ onEnter }: { onEnter: () => void }) {
  const [leaving, setLeaving] = useState(false);
  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 px-6 text-center transition-opacity duration-500 ${leaving ? "opacity-0 pointer-events-none" : "opacity-100"}`}
      style={{ background: "linear-gradient(160deg, #dceefc, #bfe3f6)" }}
    >
      <div className="text-[56px] leading-none">🐦</div>
      <h1 className="text-[26px] sm:text-[32px] font-black tracking-tight text-[#1a3a4a]">NetGuard</h1>
      <p className="text-[15px] text-[#3a5a6a] max-w-xs">
        Scroll through the experience — turn your sound on for the full effect.
      </p>
      <button
        onClick={() => {
          getAudioContext();
          playChirp(false);
          setLeaving(true);
          setTimeout(onEnter, 450);
        }}
        className="mt-2 bg-[#1a3a4a] text-white px-8 py-4 rounded-full font-bold text-[15px] active:scale-95 transition-transform shadow-xl"
      >
        Tap to begin 🔊
      </button>
    </div>
  );
}

// ─── Reveal wrapper (fade/slide in on scroll) ────────────────────────────────

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setShown(true), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

// ─── Main experience ──────────────────────────────────────────────────────────

const PROBLEMS = [
  { icon: "💩", title: "Constant mess", desc: "Droppings on railings, furniture, and laundry — every single day." },
  { icon: "🪹", title: "Nesting & noise", desc: "Pigeons nest in corners and vents, bringing mites and early-morning noise." },
  { icon: "🦠", title: "Health risk", desc: "Bird droppings can carry disease. Not something you want near where you sit." },
  { icon: "🔁", title: "It never stops", desc: "Scare tactics and spikes work for a week. Birds always come back." },
];

const FEATURES = [
  { icon: "👁️", title: "Nearly invisible", desc: "Fine mesh that disappears from a few feet away — your view stays clear." },
  { icon: "☀️", title: "UV & weatherproof", desc: "Built to survive years of sun, rain, and wind without sagging or yellowing." },
  { icon: "📐", title: "Custom-fitted", desc: "Measured and cut for your exact balcony, window, or ledge — no gaps." },
  { icon: "🔧", title: "Professional install", desc: "Tensioned frame mounting, not just tape — it won't come loose in wind." },
];

const STEPS = [
  { n: "1", title: "Send us your space", desc: "A few photos and measurements of your balcony or window." },
  { n: "2", title: "We quote & schedule", desc: "Fixed price up front, install scheduled around you." },
  { n: "3", title: "Fitted on-site", desc: "Our team installs a tensioned, custom-cut net — usually under an hour." },
  { n: "4", title: "Birds stay out", desc: "Your space stays clean and open — no birds, no gaps, no maintenance." },
];

export default function NetGuardExperience() {
  const [entered, setEntered] = useState(false);
  const [muted, setMuted] = useState(false);

  const sceneRef = useRef<HTMLDivElement | null>(null);
  const progress = useScrollProgress(sceneRef);
  const thudFired = useRef(false);

  useEffect(() => {
    if (progress > 0.42 && !thudFired.current) {
      thudFired.current = true;
      playThud(muted);
    }
    if (progress < 0.35 && thudFired.current) {
      thudFired.current = false;
    }
  }, [progress, muted]);

  const problemsRef = useSectionChirp(muted);
  const featuresRef = useSectionChirp(muted);
  const stepsRef = useSectionChirp(muted);
  const contactRef = useSectionChirp(muted);

  const [form, setForm] = useState({ name: "", phone: "", message: "" });
  const [sent, setSent] = useState(false);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const subject = encodeURIComponent(`NetGuard inquiry from ${form.name || "a visitor"}`);
      const body = encodeURIComponent(
        `Name: ${form.name}\nPhone: ${form.phone}\n\nMessage:\n${form.message}`,
      );
      window.location.href = `mailto:vaibhavsin9574395@gmail.com?subject=${subject}&body=${body}`;
      setSent(true);
    },
    [form],
  );

  // Flagship scene math
  const flyIn = Math.min(1, progress / 0.4);
  const birdX = 115 - flyIn * 60; // 115% -> 55%
  const bob = Math.sin(progress * 22) * (progress < 0.4 ? 4 : 1);
  const perched = progress >= 0.42;
  const impactWobble = progress > 0.4 && progress < 0.46 ? Math.sin((progress - 0.4) * 300) * 6 : 0;
  const roomReveal = Math.min(1, Math.max(0, (progress - 0.55) / 0.4));
  const netOpacity = 0.35 + Math.min(0.5, flyIn * 0.5);

  return (
    <div className="min-h-full" style={{ background: "#eef7fb" }}>
      {!entered && <EntryGate onEnter={() => setEntered(true)} />}
      <MuteToggle muted={muted} onToggle={() => setMuted((m) => !m)} />

      {/* ── Hero ── */}
      <section
        className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 overflow-hidden"
        style={{ background: "linear-gradient(180deg, #cfe9fa 0%, #eef7fb 100%)" }}
      >
        <div aria-hidden className="absolute top-16 left-8 text-[40px] opacity-70 animate-drift-slow">☁️</div>
        <div aria-hidden className="absolute top-32 right-10 text-[56px] opacity-60 animate-drift-slow" style={{ animationDelay: "1.5s" }}>☁️</div>
        <p className="text-[13px] font-bold text-[#1a7a9a] uppercase tracking-[0.2em] mb-4">Invisible bird netting</p>
        <h1 className="text-[42px] sm:text-[68px] font-black tracking-tight leading-[1.02] text-[#12303f] max-w-3xl">
          Your balcony.
          <br />
          Bird-free. Guaranteed.
        </h1>
        <p className="mt-6 text-[16px] sm:text-[19px] text-[#3a5a6a] max-w-xl leading-relaxed">
          NetGuard fits nearly-invisible netting to your balcony or windows —
          professionally measured, tensioned, and built to last years.
        </p>
        <div className="mt-10 flex flex-col items-center gap-2 text-[#1a7a9a] animate-bounce-slow">
          <span className="text-[13px] font-semibold">Scroll to see it work</span>
          <span className="text-[20px]">↓</span>
        </div>
      </section>

      {/* ── Flagship scroll scene ── */}
      <div ref={sceneRef} style={{ height: "320vh" }} className="relative">
        <div className="sticky top-0 h-screen overflow-hidden" style={{ background: "linear-gradient(180deg, #bfe3f6 0%, #eef7fb 70%)" }}>
          {/* Room interior, revealed behind the glass */}
          <div
            className="absolute inset-x-[8%] sm:inset-x-[22%] top-[14%] bottom-[10%] rounded-[18px] sm:rounded-[28px] overflow-hidden"
            style={{
              background: "linear-gradient(160deg, #2a2118, #14100c)",
              boxShadow: "0 30px 80px rgba(0,0,0,0.25)",
            }}
          >
            {/* Warm room glow, fades in as "protected" */}
            <div
              className="absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: roomReveal,
                background: "radial-gradient(circle at 50% 60%, rgba(255,196,120,0.35), transparent 65%)",
              }}
            />
            <div
              className="absolute inset-0 flex items-center justify-center text-white text-center px-6 transition-all duration-500"
              style={{ opacity: roomReveal, transform: `translateY(${(1 - roomReveal) * 16}px)` }}
            >
              <div>
                <p className="text-[13px] font-bold uppercase tracking-[0.2em] text-[#7fd6a0] mb-2">Protected</p>
                <p className="text-[20px] sm:text-[26px] font-black">Clean. Quiet. Bird-free.</p>
              </div>
            </div>

            {/* Net across the "window" */}
            <NetMesh opacity={netOpacity} shimmer />
          </div>

          {/* Bird flying / perched */}
          <div
            className="absolute z-10"
            style={{
              left: `${birdX}%`,
              top: `calc(38% + ${bob}px)`,
              transform: `translate(-50%, -50%) rotate(${impactWobble}deg) scaleX(-1)`,
              transition: "top 60ms linear",
            }}
          >
            <Bird perched={perched} />
          </div>

          <p className="absolute bottom-8 left-0 right-0 text-center text-[12px] font-semibold text-[#1a7a9a]/70 uppercase tracking-widest">
            {perched ? "Blocked by NetGuard" : "Incoming…"}
          </p>
        </div>
      </div>

      {/* ── Problems ── */}
      <section ref={problemsRef} className="py-20 sm:py-28 px-6" style={{ background: "#f8fbfc" }}>
        <div className="max-w-4xl mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[36px] font-black tracking-tight text-center mb-3 text-[#12303f]">
              Sound familiar?
            </h2>
            <p className="text-center text-[15px] text-[#5a7a8a] mb-12 max-w-lg mx-auto">
              If pigeons have found your balcony, you already know the problem.
            </p>
          </Reveal>
          <div className="grid sm:grid-cols-2 gap-5">
            {PROBLEMS.map((p, i) => (
              <Reveal key={p.title} delay={i * 80}>
                <div className="bg-white rounded-3xl p-6 border border-black/5 h-full">
                  <div className="text-[28px] mb-3">{p.icon}</div>
                  <h3 className="text-[17px] font-bold text-[#12303f] mb-1.5">{p.title}</h3>
                  <p className="text-[14px] text-[#5a7a8a] leading-relaxed">{p.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section ref={featuresRef} className="py-20 sm:py-28 px-6" style={{ background: "linear-gradient(180deg, #12303f, #0c222d)" }}>
        <div className="max-w-4xl mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[36px] font-black tracking-tight text-center mb-12 text-white">
              What makes NetGuard different
            </h2>
          </Reveal>
          <div className="grid sm:grid-cols-2 gap-5">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 80}>
                <div className="rounded-3xl p-6 h-full" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <div className="text-[28px] mb-3">{f.icon}</div>
                  <h3 className="text-[17px] font-bold text-white mb-1.5">{f.title}</h3>
                  <p className="text-[14px] text-white/60 leading-relaxed">{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section ref={stepsRef} className="py-20 sm:py-28 px-6" style={{ background: "#f8fbfc" }}>
        <div className="max-w-3xl mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[36px] font-black tracking-tight text-center mb-12 text-[#12303f]">
              How it works
            </h2>
          </Reveal>
          <div className="flex flex-col gap-8">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 100}>
                <div className="flex gap-5 items-start">
                  <div className="w-11 h-11 shrink-0 rounded-full bg-[#1a7a9a] text-white font-black flex items-center justify-center text-[16px]">
                    {s.n}
                  </div>
                  <div>
                    <h3 className="text-[17px] font-bold text-[#12303f] mb-1">{s.title}</h3>
                    <p className="text-[14.5px] text-[#5a7a8a] leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact ── */}
      <section ref={contactRef} className="py-20 sm:py-28 px-6" style={{ background: "linear-gradient(160deg, #1a7a9a, #12303f)" }}>
        <div className="max-w-md mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[34px] font-black tracking-tight text-center mb-3 text-white">
              Get a quote
            </h2>
            <p className="text-center text-[14.5px] text-white/75 mb-10">
              Tell us about your space — this opens a pre-filled email to send us.
            </p>
          </Reveal>
          <Reveal>
            {sent ? (
              <div className="bg-white/10 border border-white/20 rounded-3xl p-8 text-center">
                <p className="text-[36px] mb-2">📬</p>
                <p className="text-white font-bold text-[16px]">Your email app should be open now.</p>
                <p className="text-white/60 text-[13px] mt-1">Didn&rsquo;t open? Email us directly at vaibhavsin9574395@gmail.com</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Your name"
                  className="w-full bg-white/10 border border-white/20 rounded-2xl px-4 py-3.5 text-[15px] text-white placeholder:text-white/40 outline-none focus:border-white/50"
                />
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="Phone number"
                  className="w-full bg-white/10 border border-white/20 rounded-2xl px-4 py-3.5 text-[15px] text-white placeholder:text-white/40 outline-none focus:border-white/50"
                />
                <textarea
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Tell us about your balcony or window (size, location, photos to follow)"
                  rows={4}
                  className="w-full bg-white/10 border border-white/20 rounded-2xl px-4 py-3.5 text-[15px] text-white placeholder:text-white/40 outline-none focus:border-white/50 resize-none"
                />
                <button
                  type="submit"
                  className="mt-2 w-full bg-white text-[#12303f] rounded-2xl py-4 text-[15px] font-black active:scale-[0.98] transition-transform"
                >
                  Send inquiry
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </section>

      <footer className="py-10 text-center text-[13px] text-[#5a7a8a]">
        <p>© {new Date().getFullYear()} NetGuard.</p>
        <a href="/" className="underline hover:text-[#12303f] transition-colors">Back to NeverSkip</a>
      </footer>

      <style>{`
        @keyframes drift-slow {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(18px); }
        }
        .animate-drift-slow { animation: drift-slow 8s ease-in-out infinite; }

        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(6px); }
        }
        .animate-bounce-slow { animation: bounce-slow 1.8s ease-in-out infinite; }

        @keyframes wing-flap {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-35deg); }
        }
        .wing-flap { animation: wing-flap 0.28s ease-in-out infinite; }

        @keyframes wing-idle {
          0%, 100% { transform: rotate(-6deg); }
          50% { transform: rotate(-2deg); }
        }
        .wing-idle { animation: wing-idle 2.4s ease-in-out infinite; }

        @keyframes net-shimmer-move {
          0% { background-position: 0 0, 0 0; }
          100% { background-position: 200px 0, -200px 0; }
        }
        .net-shimmer { animation: net-shimmer-move 6s linear infinite; }

        @media (prefers-reduced-motion: reduce) {
          .animate-drift-slow, .animate-bounce-slow, .wing-flap, .wing-idle, .net-shimmer {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
