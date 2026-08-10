import type { ReactNode } from "react";

function LiveClock() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  return <span>{time}</span>;
}

function StatusBar() {
  return (
    <div className="flex items-center justify-between px-7 pt-3 pb-1 text-[15px] font-semibold text-white shrink-0">
      <span className="tabular-nums"><LiveClock /></span>
      <div className="absolute left-1/2 -translate-x-1/2 top-2 w-[100px] h-[26px] bg-black rounded-full" />
      <div className="flex items-center gap-1.5">
        {/* signal */}
        <svg width="18" height="12" viewBox="0 0 18 12" fill="none">
          <rect x="0" y="7" width="3" height="5" rx="0.8" fill="white" />
          <rect x="5" y="5" width="3" height="7" rx="0.8" fill="white" />
          <rect x="10" y="3" width="3" height="9" rx="0.8" fill="white" />
          <rect x="15" y="0" width="3" height="12" rx="0.8" fill="white" />
        </svg>
        {/* wifi */}
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
          <path d="M8 10.3a1.2 1.2 0 100-2.4 1.2 1.2 0 000 2.4z" fill="white" />
          <path d="M5 6.6a4.3 4.3 0 016 0" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M2.6 3.9a8 8 0 0110.8 0" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        {/* battery */}
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
          <rect x="0.5" y="0.5" width="20" height="11" rx="3" stroke="white" opacity="0.4" />
          <rect x="2" y="2" width="17" height="8" rx="1.5" fill="white" />
          <rect x="21.5" y="4" width="1.8" height="4" rx="0.8" fill="white" opacity="0.4" />
        </svg>
      </div>
    </div>
  );
}

export default function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0b0b0d] py-6 px-3">
      <div className="relative">
        <div className="w-[390px] h-[844px] max-h-[92vh] bg-black rounded-[55px] p-[14px] shadow-[0_0_0_2px_rgba(255,255,255,0.06),0_40px_80px_-20px_rgba(0,0,0,0.7)]">
          <div className="relative w-full h-full bg-[#111111] rounded-[42px] overflow-hidden flex flex-col">
            <StatusBar />
            <div className="flex-1 min-h-0 relative">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
