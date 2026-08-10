import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import { hydrateFromCloud } from "./lib/cloudSync";
import { initBilling, checkPremiumStatus } from "./lib/billing";
import type { SupabaseUser } from "./lib/supabase";
import { AppProvider, useApp } from "./context/AppContext";
import ErrorBoundary from "./components/ErrorBoundary";
import PhoneFrame from "./components/PhoneFrame";
import TabBar from "./components/TabBar";
import ToastLayer from "./components/ToastLayer";
import CheckInSheet from "./components/CheckInSheet";
import Auth from "./screens/Auth";
import Onboarding from "./screens/Onboarding";
import Home from "./screens/Home";
import Progress from "./screens/Progress";
import Circle from "./screens/Circle";
import Settings from "./screens/Settings";
import Log from "./screens/Log";


function Screen() {
  const { activeTab } = useApp();
  switch (activeTab) {
    case "home":     return <Home />;
    case "progress": return <Progress />;
    case "circle":   return <Circle />;
    case "log":      return <Log />;
    case "settings": return <Settings />;
    default:         return <Home />;
  }
}

function AppShell() {
  const { onboarded, showCheckIn, activeTab } = useApp();

  if (!onboarded) {
    return (
      <div className="h-full flex flex-col relative">
        <ToastLayer />
        <Onboarding />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col relative">
      <ToastLayer />
      <div className="flex-1 min-h-0 relative overflow-hidden">
        <div key={activeTab} className="absolute inset-0 animate-fade-in">
          <Screen />
        </div>
        {showCheckIn && <CheckInSheet />}
      </div>
      <TabBar />
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="h-full flex items-center justify-center" style={{ background: "#0d0d0f" }}>
      <div
        className="w-7 h-7 rounded-full animate-spin"
        style={{ border: "2px solid #ff6b00", borderTopColor: "transparent" }}
      />
    </div>
  );
}

function App() {
  const [ready, setReady] = useState(false);
  const [authUser, setAuthUser] = useState<SupabaseUser>(null);
  const [initIsPremium, setInitIsPremium] = useState(() => localStorage.getItem("neverskip_is_premium") === "true");

  useEffect(() => {
    // Resolve session, hydrate cloud data, then render
    async function init() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user ?? null;
      setAuthUser(user);
      if (user) await hydrateFromCloud(user.id);
      setReady(true);
    }
    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const user = session?.user ?? null;
        setAuthUser(user);
        if (!ready) setReady(true);

        if (event === "SIGNED_IN" && user) {
          // Ensure profile row exists (ignoreDuplicates so we don't wipe existing data)
          supabase.from("ns_profiles").upsert(
            { id: user.id, display_name: user.email?.split("@")[0] ?? "Gym Rat" },
            { onConflict: "id", ignoreDuplicates: true },
          );
          // Await hydration so localStorage is populated before AppProvider mounts
          await hydrateFromCloud(user.id);
        }
      },
    );

    return () => subscription.unsubscribe();
  }, []);

  // Init billing once auth is resolved
  useEffect(() => {
    if (!ready) return;
    initBilling(authUser?.id ?? null).then(async () => {
      const premium = await checkPremiumStatus();
      if (premium) {
        localStorage.setItem("neverskip_is_premium", "true");
        setInitIsPremium(true);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (!ready) {
    return (
      <PhoneFrame>
        <LoadingSpinner />
      </PhoneFrame>
    );
  }

  if (!authUser) {
    return (
      <PhoneFrame>
        <Auth />
      </PhoneFrame>
    );
  }

  return (
    <ErrorBoundary>
      <AppProvider supabaseUserId={authUser.id} initIsPremium={initIsPremium}>
        <PhoneFrame>
          <AppShell />
        </PhoneFrame>
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
