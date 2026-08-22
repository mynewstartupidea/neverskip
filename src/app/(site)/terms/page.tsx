import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — NeverSkip",
};

export default function Terms() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="text-[32px] font-bold tracking-tight mb-2">Terms of Service</h1>
      <p className="text-[14px] text-[#6b6b70] mb-10">Last updated: August 10, 2026</p>

      <div className="flex flex-col gap-8 text-[15px] leading-relaxed text-[#3a3a3c]">
        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">Using NeverSkip</h2>
          <p>
            By using the NeverSkip app, you agree to these terms. NeverSkip
            helps you track workout consistency and stay accountable to a
            circle of friends. You&rsquo;re responsible for the accuracy of the
            check-ins you log.
          </p>
        </section>

        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">Circles &amp; stakes</h2>
          <p>
            Circles are groups you form with people you invite. Any
            &ldquo;stakes&rdquo; set within a circle are agreements between
            members — NeverSkip does not enforce, process, or guarantee
            payment of any stakes.
          </p>
        </section>

        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">Account</h2>
          <p>
            You&rsquo;re responsible for keeping your account credentials
            secure. We may suspend accounts used to abuse or harass other
            members.
          </p>
        </section>

        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">Changes</h2>
          <p>
            We may update these terms as the app evolves. Continued use of
            NeverSkip after changes means you accept the updated terms.
          </p>
        </section>

        <section>
          <h2 className="text-[19px] font-semibold text-black mb-2">Contact</h2>
          <p>
            Questions? Reach out at{" "}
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
