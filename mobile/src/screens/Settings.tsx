import { useState } from "react";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Geolocation } from "@capacitor/geolocation";
import { useApp } from "../context/AppContext";
import { supabase } from "../lib/supabase";
import { pushProfile } from "../lib/cloudSync";
import Avatar from "../components/Avatar";
import {
  getGymLocation,
  saveGymLocation,
  clearGymLocation,
  type GymLocation,
} from "../lib/gymLocation";

// ─── Icon row ────────────────────────────────────────────────────────────────

function IconRow({
  icon, bg, label, value, onClick, danger = false, children,
}: {
  icon: string; bg: string; label: string; value?: React.ReactNode;
  onClick?: () => void; danger?: boolean; children?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.05] last:border-0 active:opacity-60 disabled:opacity-100 transition-opacity"
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-[17px] shrink-0 ${bg}`}>
        {icon}
      </div>
      <span className={`text-[15px] flex-1 text-left font-medium ${danger ? "text-[#ff3b30]" : "text-white"}`}>
        {label}
      </span>
      {children ?? (
        value !== undefined && (
          <span className="text-[14px] text-white/30 shrink-0">{value}</span>
        )
      )}
      {onClick && !danger && (
        <svg className="w-3.5 h-3.5 text-white/20 shrink-0 ml-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18l6-6-6-6" />
        </svg>
      )}
    </button>
  );
}

const TIME_OPTIONS = [
  "05:00", "05:30", "06:00", "06:30", "07:00", "07:30", "08:00",
  "17:00", "17:30", "18:00", "18:30", "19:00",
];

export default function Settings() {
  const {
    me, settings, updateSettings, circle, updateStakes, updateCircleName, updateCircleConfig,
    members, leaveCircle, hasCircle, isCircleOwner, updateProfilePhoto, updateDisplayName,
    triggerNotification, notifEnabled, enableDailyReminder, disableDailyReminder, supabaseUserId,
  } = useApp();

  const [editingTime, setEditingTime] = useState(false);
  const [editingDays, setEditingDays] = useState(false);
  const [editingStakes, setEditingStakes] = useState(false);
  const [editingCircleConfig, setEditingCircleConfig] = useState(false);
  const [draftWeekStart, setDraftWeekStart] = useState(circle?.weekStartDay ?? 1);
  const [draftMinSessions, setDraftMinSessions] = useState(circle?.minSessionsPerWeek ?? 4);
  const [stakesDraft, setStakesDraft] = useState(circle?.stakesText ?? "");
  const [editingCircleName, setEditingCircleName] = useState(false);
  const [circleNameDraft, setCircleNameDraft] = useState(circle?.name ?? "");
  const [showMembers, setShowMembers] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [gymLocation, setGymLocation] = useState<GymLocation | null>(() => getGymLocation());
  const [savingGym, setSavingGym] = useState(false);
  const [gymSaved, setGymSaved] = useState(false);
  const [gymError, setGymError] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(me.name === "You" ? "" : me.name);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.reload();
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    setDeleteError(null);
    try {
      const { error } = await supabase.rpc("delete_user");
      if (error) throw error;
      localStorage.clear();
      window.location.reload();
    } catch (e: unknown) {
      setDeleteError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setDeleting(false);
    }
  }

  async function compressPhoto(dataUrl: string): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const MAX = 400;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function handlePickPhoto() {
    if (pickingPhoto) return;
    setPickingPhoto(true);
    try {
      const perms = await Camera.checkPermissions();
      if (perms.camera === "prompt" || perms.camera === "prompt-with-rationale" ||
          perms.photos === "prompt" || perms.photos === "prompt-with-rationale") {
        await Camera.requestPermissions({ permissions: ["camera", "photos"] });
      }
      const photo = await Camera.getPhoto({
        quality: 80,
        allowEditing: true,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
      });
      if (photo.dataUrl) {
        const compressed = await compressPhoto(photo.dataUrl);
        updateProfilePhoto(compressed);
      }
    } catch {}
    setPickingPhoto(false);
  }

  function handleSaveName() {
    if (nameDraft.trim()) {
      updateDisplayName(nameDraft.trim());
      if (supabaseUserId) pushProfile(supabaseUserId);
    }
    setEditingName(false);
  }

  async function handleSaveGym() {
    setSavingGym(true);
    setGymError(null);
    try {
      let status = await Geolocation.checkPermissions();
      if (status.location === "prompt" || status.location === "prompt-with-rationale") {
        status = await Geolocation.requestPermissions();
      }
      if (status.location === "denied") {
        setGymError("Location denied. Enable it in iOS Settings → Privacy → Location.");
        setSavingGym(false);
        return;
      }
      const pos = await Geolocation.getCurrentPosition({ timeout: 12000, enableHighAccuracy: true });
      const { latitude: lat, longitude: lon } = pos.coords;
      const loc = { lat, lon, name: "My Gym" };
      saveGymLocation(loc);
      setGymLocation(loc);
      if (supabaseUserId) pushProfile(supabaseUserId);
      setGymSaved(true);
      setTimeout(() => setGymSaved(false), 2500);
    } catch {
      setGymError("Couldn't get your location. Make sure location is enabled.");
    }
    setSavingGym(false);
  }

  function handleClearGym() {
    clearGymLocation();
    setGymLocation(null);
  }

  function formatCoord(lat: number, lon: number) {
    const latDir = lat >= 0 ? "N" : "S";
    const lonDir = lon >= 0 ? "E" : "W";
    return `${Math.abs(lat).toFixed(3)}° ${latDir} · ${Math.abs(lon).toFixed(3)}° ${lonDir}`;
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar bg-[#0d0d0f] pb-10">

      {/* ── PROFILE HERO CARD ── */}
      <div className="relative overflow-hidden mx-4 mt-5 mb-5 rounded-3xl bg-[#1c1c1e] p-5">
        {/* Background blob */}
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full pointer-events-none animate-blob-2"
          style={{ background: "radial-gradient(circle, rgba(255,107,0,0.18) 0%, transparent 65%)" }} />

        <div className="relative flex items-center gap-4">
          {/* Avatar with gradient ring */}
          <button onClick={handlePickPhoto} disabled={pickingPhoto} className="relative shrink-0 active:opacity-75 transition-opacity">
            <div className="p-[2.5px] rounded-full" style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}>
              <div className="rounded-full ring-[2.5px] ring-[#1c1c1e]">
                <Avatar photo={me.profilePhotoUrl} initials={me.initials} color={me.color} size={72} />
              </div>
            </div>
            <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#007aff] flex items-center justify-center ring-2 ring-[#1c1c1e]">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
            </div>
          </button>

          {/* Name + streak */}
          <div className="flex-1 min-w-0">
            {editingName ? (
              <input
                autoFocus
                value={nameDraft}
                onChange={e => setNameDraft(e.target.value)}
                onBlur={handleSaveName}
                onKeyDown={e => e.key === "Enter" && handleSaveName()}
                placeholder="Your name"
                maxLength={24}
                className="w-full bg-[#2c2c2e] rounded-xl px-3 py-2 text-[16px] font-black text-white outline-none focus:ring-2 focus:ring-[#ff6b00] mb-1"
              />
            ) : (
              <button onClick={() => setEditingName(true)} className="flex items-center gap-2 mb-1 active:opacity-70">
                <p className="text-[19px] font-black text-white truncate">
                  {(me.name === "You" && !nameDraft) ? "Your Name" : nameDraft || me.name}
                </p>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8e8e93" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
            )}
            <div className="flex items-center gap-2 flex-wrap">
              {me.streak > 0 && (
                <span className="text-[11px] font-black text-[#ff8c40] bg-[#ff6b00]/12 rounded-full px-2.5 py-0.5">
                  🔥 {me.streak} day streak
                </span>
              )}
              {hasCircle && (
                <span className="text-[11px] font-bold text-[#af52de] bg-[#af52de]/10 rounded-full px-2.5 py-0.5">
                  ◎ {circle.name}
                </span>
              )}
            </div>
            <p className="text-[11px] text-white/20 mt-1.5">
              {pickingPhoto ? "Opening camera…" : "Tap photo to change"}
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 flex flex-col gap-3">

        {/* ── COMMITMENT ── */}
        <div>
          <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-2 px-1">Commitment</p>
          <div className="bg-[#1c1c1e] rounded-3xl overflow-hidden">
            <IconRow
              icon="⏰" bg="bg-[#ff9500]"
              label="Check-in time"
              value={settings.gymTime}
              onClick={() => { setEditingTime(v => !v); setEditingDays(false); }}
            />
            <IconRow
              icon="📅" bg="bg-[#007aff]"
              label="Days per week"
              value={`${settings.daysPerWeek} days`}
              onClick={() => { setEditingDays(v => !v); setEditingTime(false); }}
            />
          </div>

          {editingTime && (
            <div className="mt-2 bg-[#1c1c1e] rounded-3xl p-4 grid grid-cols-4 gap-2 animate-fade-in">
              {TIME_OPTIONS.map(t => (
                <button
                  key={t}
                  onClick={() => { updateSettings({ gymTime: t }); setEditingTime(false); }}
                  className={`py-3 rounded-2xl text-[13px] font-bold tabular-nums transition-all ${
                    settings.gymTime === t
                      ? "text-white shadow-lg shadow-orange-900/30"
                      : "bg-[#2c2c2e] text-white/60"
                  }`}
                  style={settings.gymTime === t ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" } : {}}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {editingDays && (
            <div className="mt-2 bg-[#1c1c1e] rounded-3xl p-5 animate-fade-in">
              <p className="text-[11px] font-black text-white/25 uppercase tracking-widest text-center mb-4">Days per week</p>
              <div className="flex items-center justify-center gap-8">
                <button
                  onClick={() => updateSettings({ daysPerWeek: Math.max(3, settings.daysPerWeek - 1) })}
                  className="w-12 h-12 rounded-full bg-[#2c2c2e] text-white text-2xl flex items-center justify-center active:scale-90 transition-transform font-bold"
                >−</button>
                <div className="text-center">
                  <p className="text-[52px] font-black text-white leading-none tabular-nums">{settings.daysPerWeek}</p>
                  <p className="text-[11px] text-white/25 mt-1">days / week</p>
                </div>
                <button
                  onClick={() => updateSettings({ daysPerWeek: Math.min(6, settings.daysPerWeek + 1) })}
                  className="w-12 h-12 rounded-full bg-[#2c2c2e] text-white text-2xl flex items-center justify-center active:scale-90 transition-transform font-bold"
                >+</button>
              </div>
            </div>
          )}
        </div>

        {/* ── GYM LOCATION ── */}
        <div>
          <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-2 px-1">My Gym</p>
          <div className="bg-[#1c1c1e] rounded-3xl overflow-hidden">
            {gymLocation ? (
              <>
                <div className="px-4 py-4 border-b border-white/[0.05]">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#34c759] flex items-center justify-center text-[17px] shrink-0">📍</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[15px] font-bold text-white">{gymLocation.name}</p>
                        <span className="text-[10px] font-bold text-[#34c759] bg-[#34c759]/10 rounded-full px-2 py-0.5">GPS saved</span>
                      </div>
                      <p className="text-[11px] text-white/25 mt-0.5 font-mono">{formatCoord(gymLocation.lat, gymLocation.lon)}</p>
                    </div>
                  </div>
                </div>
                <IconRow
                  icon="📡" bg="bg-[#007aff]"
                  label={savingGym ? "Getting location…" : gymSaved ? "Location updated!" : "Update to current location"}
                  onClick={handleSaveGym}
                />
                <IconRow icon="🗑️" bg="bg-[#ff3b30]" label="Remove gym" onClick={handleClearGym} danger />
              </>
            ) : (
              <IconRow
                icon="📍" bg="bg-[#34c759]"
                label={savingGym ? "Getting your location…" : gymSaved ? "Gym saved!" : "Save current location as gym"}
                onClick={handleSaveGym}
              />
            )}
          </div>
          {gymError ? (
            <p className="text-[12px] text-[#ff3b30] mt-1.5 px-1">{gymError}</p>
          ) : (
            <p className="text-[11px] text-white/20 mt-1.5 px-1">Auto-verified within 150m on check-in</p>
          )}
        </div>

        {/* ── CIRCLE ── */}
        {hasCircle && (
          <div>
            <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-2 px-1">Circle</p>
            <div className="bg-[#1c1c1e] rounded-3xl overflow-hidden">
              <IconRow
                icon="✏️" bg="bg-[#af52de]"
                label="Circle name"
                value={editingCircleName ? "" : circle.name}
                onClick={() => { setCircleNameDraft(circle.name); setEditingCircleName(v => !v); setEditingStakes(false); }}
              />
              <IconRow
                icon="👥" bg="bg-[#5856d6]"
                label="Members"
                value={`${members.length + 1}`}
                onClick={() => setShowMembers(v => !v)}
              />
              <IconRow
                icon="🏆" bg="bg-[#ff9500]"
                label="Stakes"
                value={editingStakes ? "" : circle.stakesText}
                onClick={() => { setEditingStakes(v => !v); setEditingCircleName(false); setEditingCircleConfig(false); }}
              />
              {isCircleOwner && (
                <IconRow
                  icon="📅" bg="bg-[#34c759]"
                  label="Week & minimum"
                  value={editingCircleConfig ? "" : `${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][circle.weekStartDay]} · ${circle.minSessionsPerWeek}x`}
                  onClick={() => { setDraftWeekStart(circle.weekStartDay); setDraftMinSessions(circle.minSessionsPerWeek); setEditingCircleConfig(v => !v); setEditingStakes(false); setEditingCircleName(false); }}
                />
              )}
              <IconRow icon="🚪" bg="bg-[#ff3b30]" label="Leave circle" onClick={() => setConfirmLeave(true)} danger />
            </div>

            {showMembers && (
              <div className="mt-2 bg-[#1c1c1e] rounded-3xl p-4 flex flex-col gap-3 animate-fade-in">
                <div className="flex items-center gap-3">
                  <Avatar photo={me.profilePhotoUrl} initials={me.initials} color={me.color} size={34} />
                  <div>
                    <p className="text-[14px] font-bold text-white">{me.name === "You" ? "You" : me.name}</p>
                    <p className="text-[11px] text-white/25">Owner</p>
                  </div>
                </div>
                {members.map(m => (
                  <div key={m.id} className="flex items-center gap-3">
                    <div className={`w-[34px] h-[34px] rounded-full bg-gradient-to-br ${m.color} flex items-center justify-center text-white text-[12px] font-bold shrink-0`}>
                      {m.initials}
                    </div>
                    <p className="text-[14px] font-bold text-white">{m.name}</p>
                  </div>
                ))}
              </div>
            )}

            {editingCircleName && (
              <div className="mt-2 bg-[#1c1c1e] rounded-3xl p-4 animate-fade-in">
                <p className="text-[11px] font-black text-white/25 uppercase tracking-widest mb-3">Circle name</p>
                <input
                  autoFocus
                  value={circleNameDraft}
                  onChange={e => setCircleNameDraft(e.target.value)}
                  placeholder="e.g. The Grind Squad"
                  maxLength={32}
                  className="w-full bg-[#2c2c2e] rounded-2xl px-4 py-3.5 text-[15px] text-white outline-none focus:ring-2 focus:ring-[#ff6b00] mb-3"
                />
                <button
                  disabled={!circleNameDraft.trim()}
                  onClick={() => { updateCircleName(circleNameDraft); setEditingCircleName(false); }}
                  className="w-full text-white rounded-2xl py-3 text-[14px] font-black active:opacity-80 disabled:opacity-30"
                  style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
                >
                  Save Name
                </button>
              </div>
            )}

            {editingStakes && (
              <div className="mt-2 bg-[#1c1c1e] rounded-3xl p-4 animate-fade-in">
                <p className="text-[11px] font-black text-white/25 uppercase tracking-widest mb-3">What does the loser owe?</p>
                <input
                  autoFocus
                  value={stakesDraft}
                  onChange={e => setStakesDraft(e.target.value)}
                  placeholder="e.g. buys everyone drinks"
                  className="w-full bg-[#2c2c2e] rounded-2xl px-4 py-3.5 text-[15px] text-white outline-none focus:ring-2 focus:ring-[#ff6b00] mb-3"
                />
                <button
                  onClick={() => { updateStakes(stakesDraft); setEditingStakes(false); }}
                  className="w-full text-white rounded-2xl py-3 text-[14px] font-black active:opacity-80"
                  style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
                >
                  Save Stakes
                </button>
              </div>
            )}

            {editingCircleConfig && (
              <div className="mt-2 bg-[#1c1c1e] rounded-3xl p-4 animate-fade-in flex flex-col gap-4">
                {/* Week start day */}
                <div>
                  <p className="text-[11px] font-black text-white/25 uppercase tracking-widest mb-2.5">Week starts on</p>
                  <div className="grid grid-cols-7 gap-1">
                    {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d, i) => {
                      const dayNum = i === 6 ? 0 : i + 1;
                      return (
                        <button
                          key={d}
                          onClick={() => setDraftWeekStart(dayNum)}
                          className={`py-2.5 rounded-xl text-[11px] font-black transition-all ${
                            draftWeekStart === dayNum ? "text-white" : "bg-[#2c2c2e] text-white/30"
                          }`}
                          style={draftWeekStart === dayNum ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" } : {}}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {/* Min sessions */}
                <div>
                  <p className="text-[11px] font-black text-white/25 uppercase tracking-widest mb-2.5">Min sessions / week</p>
                  <div className="flex items-center justify-between bg-[#2c2c2e] rounded-2xl px-5 py-3">
                    <button onClick={() => setDraftMinSessions(n => Math.max(1, n - 1))} className="w-9 h-9 rounded-full bg-[#3a3a3c] text-white text-xl font-bold flex items-center justify-center active:scale-90">−</button>
                    <div className="text-center">
                      <p className="text-[32px] font-black text-white leading-none tabular-nums">{draftMinSessions}</p>
                      <p className="text-[10px] text-white/25 mt-0.5">sessions / week</p>
                    </div>
                    <button onClick={() => setDraftMinSessions(n => Math.min(7, n + 1))} className="w-9 h-9 rounded-full bg-[#3a3a3c] text-white text-xl font-bold flex items-center justify-center active:scale-90">+</button>
                  </div>
                </div>
                <button
                  onClick={() => { updateCircleConfig(draftWeekStart, draftMinSessions); setEditingCircleConfig(false); }}
                  className="w-full text-white rounded-2xl py-3 text-[14px] font-black active:opacity-80"
                  style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
                >
                  Save
                </button>
              </div>
            )}

            {confirmLeave && (
              <div className="mt-2 bg-[#1c1c1e] rounded-3xl p-4 animate-fade-in">
                <p className="text-[14px] font-bold text-white mb-1">Leave "{circle.name}"?</p>
                <p className="text-[13px] text-white/35 mb-4">You'll need to join or create a new circle.</p>
                <div className="flex gap-2">
                  <button onClick={() => setConfirmLeave(false)} className="flex-1 bg-[#2c2c2e] text-white rounded-2xl py-3 text-[14px] font-bold">
                    Cancel
                  </button>
                  <button onClick={leaveCircle} className="flex-1 bg-[#ff3b30] text-white rounded-2xl py-3 text-[14px] font-bold">
                    Leave
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── NOTIFICATIONS ── */}
        <div>
          <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-2 px-1">Notifications</p>
          <div className="bg-[#1c1c1e] rounded-3xl overflow-hidden">

            {/* Toggle row */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.05]">
              <div className="w-9 h-9 rounded-xl bg-[#ff3b30] flex items-center justify-center text-[17px] shrink-0">🔔</div>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-medium text-white">Daily reminder</p>
                <p className="text-[11px] text-white/25">Fires at {settings.gymTime} every day</p>
              </div>
              <button
                onClick={notifEnabled ? disableDailyReminder : enableDailyReminder}
                className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${notifEnabled ? "bg-[#34c759]" : "bg-white/[0.12]"}`}
              >
                <span className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow-sm transition-transform ${notifEnabled ? "translate-x-[22px]" : "translate-x-0.5"}`} />
              </button>
            </div>

            {/* Tone picker */}
            <div className="px-4 py-3.5 border-b border-white/[0.05]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-[#ff9500] flex items-center justify-center text-[17px] shrink-0">💬</div>
                <p className="text-[15px] font-medium text-white">Notification tone</p>
              </div>
              <div className="flex gap-2 ml-12">
                {(["savage", "encouraging"] as const).map(tone => (
                  <button
                    key={tone}
                    onClick={() => updateSettings({ tone })}
                    className={`flex-1 py-2.5 rounded-2xl text-[13px] font-black capitalize transition-all ${
                      settings.tone === tone ? "text-white" : "bg-[#2c2c2e] text-white/40"
                    }`}
                    style={settings.tone === tone ? { background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" } : {}}
                  >
                    {tone === "savage" ? "😤 Savage" : "💛 Friendly"}
                  </button>
                ))}
              </div>
            </div>

            {/* Preview buttons */}
            <div className="px-4 py-3.5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-[#5856d6] flex items-center justify-center text-[17px] shrink-0">👀</div>
                <p className="text-[15px] font-medium text-white">Preview</p>
              </div>
              <div className="flex gap-2 ml-12">
                <button
                  onClick={() => triggerNotification("savage")}
                  className="flex-1 bg-[#2c2c2e] text-white/70 rounded-2xl py-2.5 text-[13px] font-bold active:opacity-70"
                >
                  😤 Savage
                </button>
                <button
                  onClick={() => triggerNotification("encouraging")}
                  className="flex-1 bg-[#2c2c2e] text-white/70 rounded-2xl py-2.5 text-[13px] font-bold active:opacity-70"
                >
                  💛 Friendly
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── ACCOUNT ── */}
        <div>
          <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-2 px-1">Account</p>
          <div className="bg-[#1c1c1e] rounded-3xl overflow-hidden">
            <IconRow
              icon="🚪" bg="bg-[#ff3b30]"
              label="Sign Out"
              onClick={handleSignOut}
              danger
            />
            <IconRow
              icon="🗑️" bg="bg-[#3a3a3c]"
              label="Delete Account"
              onClick={() => { setConfirmDelete(true); setDeleteError(null); }}
              danger
            />
          </div>

          {confirmDelete && (
            <div className="mt-2 bg-[#1c1c1e] rounded-3xl p-4 animate-fade-in">
              <p className="text-[15px] font-black text-white mb-1">Delete your account?</p>
              <p className="text-[13px] text-white/40 mb-4 leading-relaxed">
                This permanently deletes your profile, all check-ins, streak history, and circle membership. This cannot be undone.
              </p>
              {deleteError && (
                <p className="text-[12px] text-[#ff3b30] mb-3">{deleteError}</p>
              )}
              <div className="flex gap-2">
                <button
                  disabled={deleting}
                  onClick={() => { setConfirmDelete(false); setDeleteError(null); }}
                  className="flex-1 bg-[#2c2c2e] text-white rounded-2xl py-3 text-[14px] font-bold disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                  className="flex-1 bg-[#ff3b30] text-white rounded-2xl py-3 text-[14px] font-black disabled:opacity-40"
                >
                  {deleting ? "Deleting…" : "Delete Account"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── FOOTER ── */}
        <div className="flex flex-col items-center gap-1 pt-4 pb-2">
          <p className="text-[13px] font-black text-white/20 tracking-widest uppercase">NeverSkip</p>
          <p className="text-[11px] text-white/10">v1.0 · Built for people who actually show up</p>
        </div>

      </div>
    </div>
  );
}
