import { useEffect, useState } from "react";
import { getOfferingPrices } from "../lib/billing";

interface Props {
  onSubscribe: (plan: "monthly" | "yearly") => void;
  onRestore: () => void;
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="7" r="7" fill="rgba(255,107,0,0.2)" />
      <path d="M4 7l2 2 4-4" stroke="#ff6b00" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const FEATURES = [
  "Full circle access — scoreboard, photos, reactions",
  "Weekly settlement & history",
  "Streak milestones & share cards",
  "Unlimited circles",
];

export default function PaywallSheet({ onSubscribe, onRestore }: Props) {
  const [prices, setPrices] = useState({ monthly: "$8.99", yearly: "$48.99" });

  useEffect(() => {
    getOfferingPrices().then((p) => {
      if (p) setPrices(p);
    });
  }, []);

  const monthlyCost = (() => {
    const n = parseFloat(prices.yearly.replace(/[^0-9.]/g, ""));
    if (isNaN(n)) return "";
    return `$${(n / 12).toFixed(2)}/mo`;
  })();

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col"
      style={{ background: "rgba(10,10,12,0.97)", backdropFilter: "blur(20px)" }}
    >
      {/* Top glow */}
      <div
        className="absolute inset-x-0 top-0 h-48 pointer-events-none"
        style={{ background: "radial-gradient(ellipse 80% 100% at 50% -10%, rgba(255,107,0,0.18) 0%, transparent 70%)" }}
      />

      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6 relative">

        {/* Icon + header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className="w-16 h-16 rounded-[20px] flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
          >
            <svg width="32" height="32" viewBox="0 0 44 20" fill="none">
              <rect x="0" y="4" width="6" height="12" rx="1.5" fill="white" opacity="0.9" />
              <rect x="5" y="2" width="4" height="16" rx="1" fill="white" />
              <rect x="9" y="8.5" width="26" height="3" rx="1.5" fill="white" />
              <rect x="35" y="2" width="4" height="16" rx="1" fill="white" />
              <rect x="38" y="4" width="6" height="12" rx="1.5" fill="white" opacity="0.9" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-black text-[#ff6b00] tracking-[0.2em] uppercase mb-1">Trial ended</p>
            <h2 className="text-[24px] font-black text-white leading-tight">Keep your circle.<br />Keep your streak.</h2>
            <p className="text-[13px] text-white/40 mt-2">Subscribe to unlock everything.</p>
          </div>
        </div>

        {/* Feature list */}
        <div className="w-full flex flex-col gap-2.5">
          {FEATURES.map((f) => (
            <div key={f} className="flex items-center gap-3">
              <CheckIcon />
              <p className="text-[13px] text-white/70 font-medium">{f}</p>
            </div>
          ))}
        </div>

        {/* Plan cards */}
        <div className="w-full flex flex-col gap-3">

          {/* Yearly — best value */}
          <button
            onClick={() => onSubscribe("yearly")}
            className="w-full rounded-2xl p-4 text-left active:opacity-80 transition-opacity relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)", boxShadow: "0 8px 32px rgba(255,107,0,0.3)" }}
          >
            <div className="absolute top-3 right-3 bg-white/20 rounded-full px-2 py-0.5">
              <p className="text-[10px] font-black text-white tracking-wide">BEST VALUE</p>
            </div>
            <p className="text-[18px] font-black text-white">{prices.yearly} / year</p>
            {monthlyCost && (
              <p className="text-[12px] text-white/70 mt-0.5">{monthlyCost} · billed annually</p>
            )}
          </button>

          {/* Monthly */}
          <button
            onClick={() => onSubscribe("monthly")}
            className="w-full rounded-2xl p-4 text-left active:opacity-80 transition-opacity"
            style={{ background: "#1c1c1e", border: "1px solid rgba(255,255,255,0.1)" }}
          >
            <p className="text-[18px] font-black text-white">{prices.monthly} / month</p>
            <p className="text-[12px] text-white/40 mt-0.5">Cancel anytime</p>
          </button>
        </div>

        {/* Restore */}
        <button
          onClick={onRestore}
          className="text-[12px] text-white/25 active:text-white/50 transition-colors"
        >
          Restore purchase
        </button>

        <p className="text-[10px] text-white/15 text-center px-4">
          Payment charged to your Apple ID. Subscription renews automatically unless cancelled 24 hours before the renewal date.
        </p>
      </div>
    </div>
  );
}
