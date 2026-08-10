import { useApp } from "../context/AppContext";

export default function ToastLayer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="pointer-events-none absolute top-[54px] left-0 right-0 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onClick={() => dismissToast(toast.id)}
          className="animate-toast-in pointer-events-auto w-full max-w-[340px] rounded-2xl bg-[#1c1c1e]/95 backdrop-blur-xl shadow-lg px-4 py-3 flex items-start gap-3"
        >
          {toast.kind === "reaction" ? (
            <>
              <span className="text-2xl leading-none">{toast.emoji}</span>
              <div className="min-w-0">
                <p className="text-white text-[13px] font-semibold">Reaction</p>
                <p className="text-white/70 text-[12.5px] truncate">
                  {toast.fromName}
                </p>
              </div>
            </>
          ) : (
            <>
              <span className="text-xl leading-none mt-0.5">
                {toast.tone === "savage" ? "😤" : "💛"}
              </span>
              <div className="min-w-0">
                <p className="text-white text-[13px] font-semibold">
                  NeverSkip{" "}
                  <span className="text-white/50 font-normal">
                    · {toast.tone === "savage" ? "Savage" : "Encouraging"}
                  </span>
                </p>
                <p className="text-white/85 text-[12.5px] leading-snug">
                  {toast.text}
                </p>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
