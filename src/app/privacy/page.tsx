import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — NeverSkip",
};

export default function Privacy() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-16 prose-content">
      <h1 className="text-[32px] font-bold tracking-tight mb-2">Privacy Policy</h1>
      <p className="text-[14px] text-[#6b6b70] mb-10">Last updated: August 10, 2026</p>

      <div className="flex flex-col gap-8 text-[15px] leading-relaxed text-[#3a3a3c]">
        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">Overview</h2>
          <p>
            NeverSkip (&ldquo;we&rdquo;, &ldquo;us&rdquo;) provides a gym accountability app that
            lets you set training goals, join circles with friends, and log
            daily check-ins. This policy explains what information we collect
            and how we use it.
          </p>
        </section>

        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">Information we collect</h2>
          <ul className="list-disc pl-5 flex flex-col gap-1.5">
            <li>Account information you provide (name, email)</li>
            <li>Workout schedule and check-in activity you log in the app</li>
            <li>Circle membership and interactions with friends you add</li>
          </ul>
        </section>

        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">How we use it</h2>
          <p>
            We use your information to run the app&rsquo;s core features —
            tracking check-ins, showing circle activity, and sending
            reminders. We do not sell your personal data to third parties.
          </p>
        </section>

        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">Contact</h2>
          <p>
            Questions about this policy? Reach out at{" "}
            <a href="mailto:support@neverskipapp.com" className="text-[#007aff] font-medium">
              support@neverskipapp.com
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
