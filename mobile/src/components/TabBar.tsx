import { useState } from "react";
import { useApp } from "../context/AppContext";
import type { Tab } from "../types";
import { HomeIcon, ProgressIcon, SettingsIcon, CircleUsersIcon, DumbbellIcon } from "./Icons";



const LEFT_TABS: { key: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { key: "home",     label: "Home",     Icon: HomeIcon },
  { key: "progress", label: "Progress", Icon: ProgressIcon },
];

const RIGHT_TABS: { key: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { key: "settings", label: "Settings", Icon: SettingsIcon },
];

export default function TabBar() {
  const { activeTab, setActiveTab } = useApp();
  const [bouncing, setBouncing] = useState<string | null>(null);

  function handleTab(tab: Tab) {
    setBouncing(tab);
    setTimeout(() => setBouncing(null), 400);
    setActiveTab(tab);
  }

  return (
    <div className="shrink-0 border-t border-white/[0.08] bg-[#1c1c1e]/90 backdrop-blur-xl pb-[max(env(safe-area-inset-bottom),10px)] pt-2">
      <div className="flex items-end justify-around px-2">

        {LEFT_TABS.map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              onClick={() => handleTab(key)}
              className="flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px] active:opacity-60 transition-opacity"
            >
              <span className={bouncing === key ? "animate-tab-bounce inline-flex" : "inline-flex"}>
                <Icon filled={active} className={`w-[26px] h-[26px] ${active ? "text-[#007aff]" : "text-[#8e8e93]"}`} />
              </span>
              <span className={`text-[10px] font-medium ${active ? "text-[#007aff]" : "text-[#8e8e93]"}`}>{label}</span>
            </button>
          );
        })}

        {/* Center Circle button */}
        <button
          onClick={() => handleTab("circle")}
          className="flex flex-col items-center gap-0.5 -mt-5"
        >
          <span className={bouncing === "circle" ? "animate-tab-bounce inline-flex" : "inline-flex"}>
            <div className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-orange-900/40 bg-gradient-to-br from-[#ff6b00] to-[#ff3b7a]">
              <CircleUsersIcon filled className="w-7 h-7 text-white" />
            </div>
          </span>
          <span className={`text-[10px] font-medium ${activeTab === "circle" ? "text-[#ff8c40]" : "text-[#8e8e93]"}`}>
            Circle
          </span>
        </button>

        {/* Log tab */}
        <button
          onClick={() => handleTab("log")}
          className="flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px] active:opacity-60 transition-opacity"
        >
          <span className={bouncing === "log" ? "animate-tab-bounce inline-flex" : "inline-flex"}>
            <DumbbellIcon filled={activeTab === "log"} className={`w-[26px] h-[26px] ${activeTab === "log" ? "text-[#007aff]" : "text-[#8e8e93]"}`} />
          </span>
          <span className={`text-[10px] font-medium ${activeTab === "log" ? "text-[#007aff]" : "text-[#8e8e93]"}`}>Log</span>
        </button>

        {RIGHT_TABS.map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              onClick={() => handleTab(key)}
              className="flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px] active:opacity-60 transition-opacity"
            >
              <span className={bouncing === key ? "animate-tab-bounce inline-flex" : "inline-flex"}>
                <Icon filled={active} className={`w-[26px] h-[26px] ${active ? "text-[#007aff]" : "text-[#8e8e93]"}`} />
              </span>
              <span className={`text-[10px] font-medium ${active ? "text-[#007aff]" : "text-[#8e8e93]"}`}>{label}</span>
            </button>
          );
        })}

      </div>
    </div>
  );
}
