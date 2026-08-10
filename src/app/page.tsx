import Image from "next/image";
import AppGlimpse from "../components/AppGlimpse";

const FEATURES = [
  {
    title: "Daily check-ins",
    desc: "Log your workout the moment you're done. Your check-in window opens right around your usual gym time.",
    icon: (
      <path d="M20 6L9 17l-5-5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    ),
  },
  {
    title: "Circles",
    desc: "Team up with 3–5 friends. Everyone sees who showed up and who didn't — every single day.",
    icon: (
      <>
        <circle cx="9" cy="8" r="3.2" stroke="white" strokeWidth="2" fill="none" />
        <circle cx="17" cy="9.5" r="2.4" stroke="white" strokeWidth="2" fill="none" />
        <path d="M3.5 19c.6-3.2 3-5 5.7-5s5.1 1.8 5.9 5" stroke="white" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M14.8 15.2c2 .2 3.7 1.7 4.2 3.8" stroke="white" strokeWidth="2" strokeLinecap="round" fill="none" />
      </>
    ),
  },
  {
    title: "Real stakes",
    desc: "The least consistent person each week owes the group something. You pick the stakes when you create your circle.",
    icon: (
      <g stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M7 4h10v5a5 5 0 01-10 0V4z" />
        <path d="M7 5H4.5a2.5 2.5 0 002.5 4" />
        <path d="M17 5h2.5a2.5 2.5 0 01-2.5 4" />
        <path d="M12 14v3" />
        <path d="M9 20.5h6" />
        <path d="M9.5 17.5h5v2.5h-5z" />
      </g>
    ),
  },
];

const STEPS = [
  {
    n: "1",
    title: "Set your schedule",
    desc: "Pick your gym time and how many days a week you're committing to.",
  },
  {
    n: "2",
    title: "Join or start a circle",
    desc: "Bring 3–5 friends in, or join one that's already running.",
  },
  {
    n: "3",
    title: "Show up, every time",
    desc: "Check in after every session. Miss too many, and you're buying next round.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col">
      <section className="relative max-w-5xl mx-auto px-6 pt-14 sm:pt-20 pb-16 sm:pb-24 text-center flex flex-col items-center overflow-hidden">
        <div
          aria-hidden
          className="animate-drift pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--brand-light), var(--brand) 60%, transparent 70%)" }}
        />
        <div className="animate-fade-in-up relative w-24 h-24 sm:w-28 sm:h-28 rounded-[26px] overflow-hidden mb-6 animate-glow">
          <Image src="/logo.png" alt="NeverSkip" fill sizes="112px" className="object-cover" priority />
        </div>
        <p
          className="animate-fade-in-up relative text-[13px] font-semibold text-[var(--brand)] mb-3 tracking-wide uppercase"
          style={{ animationDelay: "60ms" }}
        >
          Coming soon to iOS
        </p>
        <h1
          className="animate-fade-in-up relative text-[36px] sm:text-[56px] font-bold tracking-tight leading-[1.05] max-w-3xl"
          style={{ animationDelay: "120ms" }}
        >
          Never skip a workout again.
        </h1>
        <p
          className="animate-fade-in-up relative mt-5 sm:mt-6 text-[16px] sm:text-[19px] text-[#6b6b70] max-w-xl leading-relaxed"
          style={{ animationDelay: "200ms" }}
        >
          NeverSkip is a gym accountability app. Set your training days, join a
          circle of friends, and check in daily — the least consistent person
          owes the group.
        </p>
        <div
          id="get-app"
          className="animate-fade-in-up relative mt-8 sm:mt-9 flex flex-col sm:flex-row gap-3"
          style={{ animationDelay: "280ms" }}
        >
          <a
            href="#"
            className="bg-[var(--brand)] text-white px-7 py-3.5 rounded-full font-semibold text-[15px] hover:bg-[var(--brand-dark)] transition-all hover:scale-105"
          >
            Notify me on launch
          </a>
        </div>
      </section>

      <section className="py-16 sm:py-24 border-t border-black/5">
        <div className="max-w-5xl mx-auto px-6 grid md:grid-cols-2 gap-10 md:gap-16 items-center">
          <div className="text-center md:text-left order-2 md:order-1">
            <p className="text-[13px] font-semibold text-[var(--brand)] mb-3 tracking-wide uppercase">
              See it in action
            </p>
            <h2 className="text-[26px] sm:text-[32px] font-bold tracking-tight mb-4 leading-tight">
              This is what showing up looks like.
            </h2>
            <p className="text-[15.5px] text-[#6b6b70] leading-relaxed max-w-md mx-auto md:mx-0">
              Every check-in is verified with GPS. Your circle sees the
              leaderboard update live. And every week, someone settles up.
            </p>
          </div>
          <div className="order-1 md:order-2 flex justify-center">
            <AppGlimpse />
          </div>
        </div>
      </section>

      <section id="features" className="bg-[#f7f7f9] py-16 sm:py-24">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-[26px] sm:text-[34px] font-bold tracking-tight text-center mb-10 sm:mb-14">
            Built to keep you honest
          </h2>
          <div className="grid sm:grid-cols-3 gap-5 sm:gap-6">
            {FEATURES.map((f, i) => (
              <div
                key={f.title}
                className="animate-fade-in-up bg-white rounded-3xl p-6 sm:p-8 border border-black/5 transition-transform hover:-translate-y-1"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div
                  className="w-12 h-12 rounded-2xl mb-5 flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, var(--brand-light), var(--brand))" }}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24">
                    {f.icon}
                  </svg>
                </div>
                <h3 className="text-[18px] font-semibold mb-2">{f.title}</h3>
                <p className="text-[14.5px] text-[#6b6b70] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-16 sm:py-24">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-[26px] sm:text-[34px] font-bold tracking-tight text-center mb-10 sm:mb-14">
            How it works
          </h2>
          <div className="flex flex-col gap-8 sm:gap-10">
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                className="animate-fade-in-up flex gap-4 sm:gap-5 items-start"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <div className="w-10 h-10 shrink-0 rounded-full bg-[var(--brand)] text-white font-bold flex items-center justify-center text-[15px]">
                  {s.n}
                </div>
                <div>
                  <h3 className="text-[17px] font-semibold mb-1">{s.title}</h3>
                  <p className="text-[14.5px] text-[#6b6b70] leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="relative py-16 sm:py-20 overflow-hidden"
        style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-dark))" }}
      >
        <div
          aria-hidden
          className="animate-drift pointer-events-none absolute -bottom-32 -right-16 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl bg-[var(--brand-light)]"
        />
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-[26px] sm:text-[34px] font-bold tracking-tight text-white mb-4">
            Your circle is waiting.
          </h2>
          <p className="text-[15.5px] sm:text-[16px] text-white/85 mb-8">
            Be the first to know when NeverSkip launches on the App Store.
          </p>
          <a
            href="#"
            className="inline-block bg-white text-[var(--brand)] px-7 py-3.5 rounded-full font-semibold text-[15px] hover:bg-white/90 transition-all hover:scale-105"
          >
            Notify me on launch
          </a>
        </div>
      </section>
    </div>
  );
}
