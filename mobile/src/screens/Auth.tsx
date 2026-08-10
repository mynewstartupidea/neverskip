import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { SignInWithApple } from "@capacitor-community/apple-sign-in";
import { supabase } from "../lib/supabase";

async function generateNonce(): Promise<[string, string]> {
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const data = new TextEncoder().encode(raw);
  const hash = await crypto.subtle.digest("SHA-256", data);
  const hashed = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return [raw, hashed];
}


function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 814 1000" fill="currentColor">
      <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.5-40.8-158.2-100.6C79 388.1 40 259.1 40 134.7 40 56 51.3 28.9 58.4 13.3 65.7 0 76.3 0 79.7 0c16 0 38.1 16.3 56.9 26.3C164.8 52 212 80.1 212 80.1c29.7-2.5 60.7-24.3 128.2-24.3 10.3 0 113.7 1.3 174.8 72.3 5.1-3.1 82.4-47.5 150.3-47.5 35.7 0 139.2 11.7 175.5 112.6z" />
    </svg>
  );
}

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNative = Capacitor.isNativePlatform();

  async function handleAppleSignIn() {
    setError(null);
    setLoading(true);
    try {
      const [rawNonce, hashedNonce] = await generateNonce();
      console.log("[Auth] Requesting Apple Sign In...");
      const result = await SignInWithApple.authorize({
        clientId: "com.vaibhavsingh.showedup",
        redirectURI: "",
        scopes: "email name",
        state: "",
        nonce: hashedNonce,
      });
      console.log("[Auth] Apple token received, calling Supabase...");
      const { error: authError } = await supabase.auth.signInWithIdToken({
        provider: "apple",
        token: result.response.identityToken,
        nonce: rawNonce,
      });
      console.log("[Auth] Supabase response, error:", authError);
      if (authError) throw authError;
    } catch (err: unknown) {
      console.log("[Auth] Error:", err);
      if (err instanceof Error && /cancel|dismiss|interrupt/i.test(err.message)) return;
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="relative h-full flex flex-col items-center justify-center px-6 gap-0"
      style={{ background: "#07070a" }}
    >
      {/* ── Logo ── */}
      <img
        src="/app-icon.png"
        alt="NeverSkip"
        style={{ width: 96, height: 96, borderRadius: "22%", marginBottom: 16 }}
      />
      <p className="font-black text-white" style={{ fontSize: "22px", letterSpacing: "0.15em", marginBottom: 32 }}>
        Never<span style={{ color: "#ff6b00" }}>Skip</span>
      </p>

      {/* ── Tagline ── */}
      <div className="text-center" style={{ marginBottom: 48 }}>
        <p className="font-black text-white leading-[1.15]" style={{ fontSize: "28px", letterSpacing: "-0.02em" }}>
          Built for <span style={{ color: "#ff6b00" }}>Consistency.</span>
        </p>
      </div>

      {/* ── CTA ── */}
      <div className="relative w-full flex flex-col items-center gap-3">
        {error && (
          <p className="text-[#ff3b7a] text-sm text-center font-semibold px-2">{error}</p>
        )}

        {isNative ? (
          <button
            onClick={handleAppleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-[17px] rounded-2xl font-bold text-[16px] transition-opacity disabled:opacity-50 active:opacity-75"
            style={{ background: "#fff", color: "#000" }}
          >
            {loading ? (
              <div
                className="w-5 h-5 rounded-full animate-spin"
                style={{ border: "2px solid #000", borderTopColor: "transparent" }}
              />
            ) : (
              <>
                <AppleIcon />
                Continue with Apple
              </>
            )}
          </button>
        ) : (
          <div
            className="w-full py-[17px] rounded-2xl text-center text-white/30 text-[15px] font-semibold"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            Open on iPhone to sign in
          </div>
        )}

        <p className="text-white/30 text-[12px] text-center">🔒 Secured by Apple.</p>
      </div>
    </div>
  );
}
