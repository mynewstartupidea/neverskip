"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ─── Palette ──────────────────────────────────────────────────────────────

const C = {
  void: "#05070b",
  panel: "#0a0e15",
  panel2: "#0d1219",
  surface: "#12161f",
  border: "rgba(255,255,255,0.08)",
  text: "#eef1f5",
  textDim: "#8894a3",
  accent: "#2dd4bf",
  accentDim: "rgba(45,212,191,0.12)",
  warm: "#ffb454",
};

const DISPLAY = { fontFamily: "var(--font-display)" };
const BODY = { fontFamily: "var(--font-body)" };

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

// ─── Helpers ──────────────────────────────────────────────────────────────

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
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
      const p = total > 0 ? clamp01(scrolled / total) : 0;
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

function Bird({ frantic, perched }: { frantic: boolean; perched: boolean }) {
  const wingClass = perched ? "wing-idle" : frantic ? "wing-flap-fast" : "wing-flap";
  return (
    <svg width="72" height="60" viewBox="0 0 72 60" fill="none" style={{ overflow: "visible" }}>
      <ellipse cx="34" cy="34" rx="19" ry="14" fill="#8a6c53" />
      <ellipse cx="34" cy="34" rx="19" ry="14" fill="url(#bird-shade)" />
      <circle cx="52" cy="24" r="9" fill="#8a6c53" />
      <path d="M60 23l8 3-8 3z" fill="#e8a33d" />
      <circle cx="54.5" cy="21.5" r="1.6" fill="#1c1c1e" />
      <path
        d="M22 30 C10 26, 4 32, 2 22"
        fill="#6b5340"
        className={wingClass}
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

function NetMesh({ opacity = 1 }: { opacity?: number }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0 pointer-events-none net-shimmer"
      style={{
        opacity,
        backgroundImage: `repeating-linear-gradient(45deg, rgba(255,255,255,0.6) 0 1.5px, transparent 1.5px 20px),
                           repeating-linear-gradient(-45deg, rgba(255,255,255,0.6) 0 1.5px, transparent 1.5px 20px)`,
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
      className="fixed top-5 right-5 z-40 w-11 h-11 rounded-full backdrop-blur shadow-lg flex items-center justify-center text-[18px] active:scale-90 transition-transform"
      style={{ background: C.surface, border: `1px solid ${C.border}` }}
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
      style={{ background: `radial-gradient(circle at 50% 30%, ${C.panel2}, ${C.void})`, ...BODY }}
    >
      <div className="text-[52px] leading-none">🐦</div>
      <h1 className="text-[26px] sm:text-[32px] font-extrabold tracking-tight" style={{ ...DISPLAY, color: C.text }}>
        NetGuard
      </h1>
      <p className="text-[15px] max-w-xs" style={{ color: C.textDim }}>
        Scroll through the experience — turn your sound on for the full effect.
      </p>
      <button
        onClick={() => {
          getAudioContext();
          playChirp(false);
          setLeaving(true);
          setTimeout(onEnter, 450);
        }}
        className="mt-2 px-8 py-4 rounded-full font-bold text-[15px] active:scale-95 transition-transform shadow-xl"
        style={{ background: C.accent, color: "#052421" }}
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
  const thud1Fired = useRef(false);
  const thud2Fired = useRef(false);

  useEffect(() => {
    if (progress > 0.4 && !thud1Fired.current) {
      thud1Fired.current = true;
      playThud(muted);
    }
    if (progress < 0.35 && thud1Fired.current) thud1Fired.current = false;

    if (progress > 0.52 && !thud2Fired.current) {
      thud2Fired.current = true;
      playThud(muted);
    }
    if (progress < 0.47 && thud2Fired.current) thud2Fired.current = false;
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

  // ── Flagship scene phases ──
  // 0.00–0.35 fly in · 0.35–0.62 struggling at the net · 0.62–1.00 gives up, perches
  const flyT = clamp01(progress / 0.35);
  const struggleT = clamp01((progress - 0.35) / 0.27);
  const perchT = clamp01((progress - 0.62) / 0.38);

  const bob = Math.sin(progress * 22) * (flyT < 1 ? 4 : 0);
  const struggleIntensity = Math.sin(struggleT * Math.PI); // ramps up then down
  const jitterX = struggleIntensity * Math.sin(progress * 90) * 5;
  const jitterY = struggleIntensity * Math.cos(progress * 130) * 4;
  const jitterRot = struggleIntensity * Math.sin(progress * 160) * 12;

  const flightX = lerp(122, 52, flyT);
  const flightY = 34;
  const perchX = lerp(52, 42, perchT);
  const perchY = lerp(34, 66, perchT);

  const birdX = flyT < 1 ? flightX : perchX + jitterX;
  const birdY = flyT < 1 ? flightY + bob : perchY + jitterY;
  const birdRot = flyT < 1 ? 0 : jitterRot + perchT * -10;
  const frantic = struggleT > 0 && struggleT < 1;
  const perched = perchT > 0.5;

  const roomReveal = clamp01((progress - 0.62) / 0.3);
  const netOpacity = lerp(0.55, 0.92, flyT);

  return (
    <div className="min-h-full" style={{ background: C.void, ...BODY, color: C.text }}>
      {!entered && <EntryGate onEnter={() => setEntered(true)} />}
      <MuteToggle muted={muted} onToggle={() => setMuted((m) => !m)} />

      {/* ── Hero ── */}
      <section
        className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 overflow-hidden"
        style={{ background: `radial-gradient(ellipse at 50% 0%, ${C.panel2}, ${C.void} 65%)` }}
      >
        <div aria-hidden className="starfield absolute inset-0 opacity-70" />
        <div
          aria-hidden
          className="absolute top-10 right-10 w-24 h-24 rounded-full"
          style={{ background: "#f5f0dc", boxShadow: "0 0 60px 20px rgba(245,240,220,0.25)", opacity: 0.9 }}
        />
        <p className="relative text-[13px] font-bold uppercase tracking-[0.25em] mb-4" style={{ color: C.accent }}>
          Invisible bird netting
        </p>
        <h1
          className="relative text-[30px] sm:text-[68px] font-extrabold tracking-tight leading-[1.08] max-w-3xl break-words"
          style={{ ...DISPLAY, color: C.text }}
        >
          Your balcony.
          <br />
          Bird-free. Guaranteed.
        </h1>
        <p className="relative mt-6 text-[16px] sm:text-[19px] max-w-xl leading-relaxed" style={{ color: C.textDim }}>
          NetGuard fits nearly-invisible netting to your balcony or windows —
          professionally measured, tensioned, and built to last years.
        </p>
        <div className="relative mt-10 flex flex-col items-center gap-2 animate-bounce-slow" style={{ color: C.accent }}>
          <span className="text-[13px] font-semibold">Scroll to see it work</span>
          <span className="text-[20px]">↓</span>
        </div>
      </section>

      {/* ── Flagship scroll scene: window, net, bird trying to get in ── */}
      <div ref={sceneRef} style={{ height: "340vh" }} className="relative">
        <div
          className="sticky top-0 h-screen overflow-hidden"
          style={{ background: `linear-gradient(180deg, ${C.void} 0%, ${C.panel} 100%)` }}
        >
          <div aria-hidden className="starfield absolute inset-0 opacity-50" />

          {/* Window frame */}
          <div
            className="absolute inset-x-[6%] sm:inset-x-[24%] top-[12%] bottom-[10%] rounded-[22px]"
            style={{
              background: "linear-gradient(160deg, #1c2230, #0d1119)",
              boxShadow: "0 30px 90px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.06)",
              padding: 14,
            }}
          >
            {/* Inner opening: interior + net */}
            <div className="relative w-full h-full rounded-[12px] overflow-hidden">
              {/* Interior (balcony) revealed behind the net */}
              <div
                className="absolute inset-0"
                style={{ background: "linear-gradient(160deg, #241d16, #120e0a)" }}
              >
                <div
                  className="absolute inset-0 transition-opacity duration-300"
                  style={{
                    opacity: roomReveal,
                    background: `radial-gradient(circle at 50% 65%, rgba(255,180,84,0.35), transparent 65%)`,
                  }}
                />
                {/* Plant silhouette */}
                <div
                  className="absolute bottom-[8%] left-[10%] transition-opacity duration-500"
                  style={{ opacity: roomReveal }}
                >
                  <div className="w-14 h-10 rounded-t-full" style={{ background: "#26402f" }} />
                  <div
                    className="w-10 h-8 mx-auto"
                    style={{ background: "#2c2620", clipPath: "polygon(15% 0%, 85% 0%, 100% 100%, 0% 100%)" }}
                  />
                </div>
                {/* Chair silhouette */}
                <div
                  className="absolute bottom-[8%] right-[12%] w-10 h-14 rounded-t-md transition-opacity duration-500"
                  style={{ background: "#2a2f3a", opacity: roomReveal }}
                />
                {/* Protected caption */}
                <div
                  className="absolute inset-0 flex items-center justify-center text-center px-6 transition-all duration-500"
                  style={{ opacity: roomReveal, transform: `translateY(${(1 - roomReveal) * 16}px)` }}
                >
                  <div>
                    <p className="text-[13px] font-bold uppercase tracking-[0.2em] mb-2" style={{ color: C.accent }}>
                      Protected
                    </p>
                    <p className="text-[20px] sm:text-[26px] font-extrabold" style={{ ...DISPLAY, color: C.text }}>
                      Clean. Quiet. Bird-free.
                    </p>
                  </div>
                </div>
              </div>

              {/* Net mounted across the opening */}
              <NetMesh opacity={netOpacity} />
              {/* Glass glint */}
              <div
                aria-hidden
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.08) 45%, transparent 60%)",
                }}
              />
            </div>

            {/* Mounting clips */}
            {[
              { top: 6, left: 6 },
              { top: 6, right: 6 },
              { bottom: 6, left: 6 },
              { bottom: 6, right: 6 },
            ].map((pos, i) => (
              <div
                key={i}
                className="absolute w-2 h-2 rounded-full"
                style={{ ...pos, background: "#4a5568" }}
              />
            ))}
          </div>

          {/* Bird */}
          <div
            className="absolute z-10"
            style={{
              left: `${birdX}%`,
              top: `${birdY}%`,
              transform: `translate(-50%, -50%) rotate(${birdRot}deg) scaleX(-1)`,
            }}
          >
            <Bird frantic={frantic} perched={perched} />
          </div>

          <p
            className="absolute bottom-8 left-0 right-0 text-center text-[12px] font-semibold uppercase tracking-widest"
            style={{ color: `${C.accent}b0` }}
          >
            {perched ? "Blocked by NetGuard" : struggleT > 0 ? "Trying to get in…" : "Incoming…"}
          </p>
        </div>
      </div>

      {/* ── Problems ── */}
      <section ref={problemsRef} className="py-20 sm:py-28 px-6" style={{ background: C.panel }}>
        <div className="max-w-4xl mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[36px] font-extrabold tracking-tight text-center mb-3" style={{ ...DISPLAY, color: C.text }}>
              Sound familiar?
            </h2>
            <p className="text-center text-[15px] mb-12 max-w-lg mx-auto" style={{ color: C.textDim }}>
              If pigeons have found your balcony, you already know the problem.
            </p>
          </Reveal>
          <div className="grid sm:grid-cols-2 gap-5">
            {PROBLEMS.map((p, i) => (
              <Reveal key={p.title} delay={i * 80}>
                <div className="rounded-3xl p-6 h-full" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
                  <div className="text-[28px] mb-3">{p.icon}</div>
                  <h3 className="text-[17px] font-bold mb-1.5" style={{ color: C.text }}>{p.title}</h3>
                  <p className="text-[14px] leading-relaxed" style={{ color: C.textDim }}>{p.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section ref={featuresRef} className="py-20 sm:py-28 px-6" style={{ background: C.void }}>
        <div className="max-w-4xl mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[36px] font-extrabold tracking-tight text-center mb-12" style={{ ...DISPLAY, color: C.text }}>
              What makes NetGuard different
            </h2>
          </Reveal>
          <div className="grid sm:grid-cols-2 gap-5">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 80}>
                <div className="rounded-3xl p-6 h-full" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
                  <div className="text-[28px] mb-3">{f.icon}</div>
                  <h3 className="text-[17px] font-bold mb-1.5" style={{ color: C.text }}>{f.title}</h3>
                  <p className="text-[14px] leading-relaxed" style={{ color: C.textDim }}>{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section ref={stepsRef} className="py-20 sm:py-28 px-6" style={{ background: C.panel }}>
        <div className="max-w-3xl mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[36px] font-extrabold tracking-tight text-center mb-12" style={{ ...DISPLAY, color: C.text }}>
              How it works
            </h2>
          </Reveal>
          <div className="flex flex-col gap-8">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 100}>
                <div className="flex gap-5 items-start">
                  <div
                    className="w-11 h-11 shrink-0 rounded-full font-black flex items-center justify-center text-[16px]"
                    style={{ background: C.accent, color: "#052421" }}
                  >
                    {s.n}
                  </div>
                  <div>
                    <h3 className="text-[17px] font-bold mb-1" style={{ color: C.text }}>{s.title}</h3>
                    <p className="text-[14.5px] leading-relaxed" style={{ color: C.textDim }}>{s.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact ── */}
      <section ref={contactRef} className="py-20 sm:py-28 px-6" style={{ background: `linear-gradient(160deg, #0c2a28, ${C.void})` }}>
        <div className="max-w-md mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[34px] font-extrabold tracking-tight text-center mb-3" style={{ ...DISPLAY, color: C.text }}>
              Get a quote
            </h2>
            <p className="text-center text-[14.5px] mb-10" style={{ color: C.textDim }}>
              Tell us about your space — this opens a pre-filled email to send us.
            </p>
          </Reveal>
          <Reveal>
            {sent ? (
              <div className="rounded-3xl p-8 text-center" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
                <p className="text-[36px] mb-2">📬</p>
                <p className="font-bold text-[16px]" style={{ color: C.text }}>Your email app should be open now.</p>
                <p className="text-[13px] mt-1" style={{ color: C.textDim }}>
                  Didn&rsquo;t open? Email us directly at vaibhavsin9574395@gmail.com
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Your name"
                  className="w-full rounded-2xl px-4 py-3.5 text-[15px] outline-none"
                  style={{ background: C.surface, border: `1px solid ${C.border}`, color: C.text }}
                />
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="Phone number"
                  className="w-full rounded-2xl px-4 py-3.5 text-[15px] outline-none"
                  style={{ background: C.surface, border: `1px solid ${C.border}`, color: C.text }}
                />
                <textarea
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Tell us about your balcony or window (size, location, photos to follow)"
                  rows={4}
                  className="w-full rounded-2xl px-4 py-3.5 text-[15px] outline-none resize-none"
                  style={{ background: C.surface, border: `1px solid ${C.border}`, color: C.text }}
                />
                <button
                  type="submit"
                  className="mt-2 w-full rounded-2xl py-4 text-[15px] font-black active:scale-[0.98] transition-transform"
                  style={{ background: C.accent, color: "#052421" }}
                >
                  Send inquiry
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </section>

      <footer className="py-10 text-center text-[13px]" style={{ background: C.void, color: C.textDim }}>
        <p>© {new Date().getFullYear()} NetGuard.</p>
        <a href="/" className="underline transition-colors" style={{ color: C.textDim }}>Back to NeverSkip</a>
      </footer>

      <style>{`
        .starfield {
          background-image:
            radial-gradient(1.5px 1.5px at 10% 20%, white, transparent),
            radial-gradient(1px 1px at 30% 60%, white, transparent),
            radial-gradient(1.5px 1.5px at 55% 15%, white, transparent),
            radial-gradient(1px 1px at 70% 45%, white, transparent),
            radial-gradient(1.5px 1.5px at 85% 70%, white, transparent),
            radial-gradient(1px 1px at 95% 25%, white, transparent),
            radial-gradient(1px 1px at 15% 80%, white, transparent),
            radial-gradient(1.5px 1.5px at 40% 90%, white, transparent);
          background-repeat: repeat;
          background-size: 340px 340px;
        }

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

        @keyframes wing-flap-fast {
          0%, 100% { transform: rotate(5deg); }
          50% { transform: rotate(-45deg); }
        }
        .wing-flap-fast { animation: wing-flap-fast 0.11s ease-in-out infinite; }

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
          .animate-bounce-slow, .wing-flap, .wing-flap-fast, .wing-idle, .net-shimmer {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
