const FEATURES = [
  {
    title: "Daily check-ins",
    desc: "Log your workout the moment you're done. Your check-in window opens right around your usual gym time.",
  },
  {
    title: "Circles",
    desc: "Team up with 3–5 friends. Everyone sees who showed up and who didn't — every single day.",
  },
  {
    title: "Real stakes",
    desc: "The least consistent person each week owes the group something. You pick the stakes when you create your circle.",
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
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-24 text-center flex flex-col items-center">
        <p className="text-[13px] font-semibold text-[#007aff] mb-3 tracking-wide uppercase">
          Coming soon to iOS
        </p>
        <h1 className="text-[40px] sm:text-[56px] font-bold tracking-tight leading-[1.05] max-w-3xl">
          Never skip a workout again.
        </h1>
        <p className="mt-6 text-[17px] sm:text-[19px] text-[#6b6b70] max-w-xl leading-relaxed">
          NeverSkip is a gym accountability app. Set your training days, join a
          circle of friends, and check in daily — the least consistent person
          owes the group.
        </p>
        <div id="get-app" className="mt-9 flex flex-col sm:flex-row gap-3">
          <a
            href="#"
            className="bg-[#007aff] text-white px-7 py-3.5 rounded-full font-semibold text-[15px] hover:bg-[#0066d6] transition-colors"
          >
            Notify me on launch
          </a>
        </div>
      </section>

      <section id="features" className="bg-[#f7f7f9] py-24">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-center mb-14">
            Built to keep you honest
          </h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-white rounded-3xl p-8 border border-black/5">
                <div className="w-10 h-10 rounded-xl bg-[#007aff]/10 mb-5" />
                <h3 className="text-[18px] font-semibold mb-2">{f.title}</h3>
                <p className="text-[14.5px] text-[#6b6b70] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-24">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-center mb-14">
            How it works
          </h2>
          <div className="flex flex-col gap-10">
            {STEPS.map((s) => (
              <div key={s.n} className="flex gap-5 items-start">
                <div className="w-10 h-10 shrink-0 rounded-full bg-[#007aff] text-white font-bold flex items-center justify-center text-[15px]">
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

      <section className="bg-[#007aff] py-20">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-white mb-4">
            Your circle is waiting.
          </h2>
          <p className="text-[16px] text-white/85 mb-8">
            Be the first to know when NeverSkip launches on the App Store.
          </p>
          <a
            href="#"
            className="inline-block bg-white text-[#007aff] px-7 py-3.5 rounded-full font-semibold text-[15px] hover:bg-white/90 transition-colors"
          >
            Notify me on launch
          </a>
        </div>
      </section>
    </div>
  );
}
