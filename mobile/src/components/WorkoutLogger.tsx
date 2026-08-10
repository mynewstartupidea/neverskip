import { useEffect, useMemo, useRef, useState } from "react";
import { EXERCISE_CATEGORIES, EXERCISES } from "../data/exercises";
import { getLastExerciseSets, getPersonalRecord } from "../lib/workoutStorage";
import { hapticLight } from "../lib/haptics";

export type SetType = "warmup" | "working" | "drop" | "failure";

export interface SetDraft {
  reps: string;
  weightKg: string;
  type: SetType;
}

export interface ExerciseDraft {
  name: string;
  sets: SetDraft[];
}

const SET_TYPE_CONFIG: Record<SetType, { label: string; short: string; color: string }> = {
  warmup:  { label: "Warmup",  short: "W", color: "bg-[#3a3a3c] text-[#8e8e93]" },
  working: { label: "Working", short: "S", color: "bg-[#1a3a5c] text-[#007aff]" },
  drop:    { label: "Drop",    short: "D", color: "bg-[#3a2010] text-[#ff9500]" },
  failure: { label: "Failure", short: "F", color: "bg-[#3a1010] text-[#ff3b30]" },
};

const SET_TYPE_CYCLE: SetType[] = ["warmup", "working", "drop", "failure"];

function SetTypePill({ type, onChange }: { type: SetType; onChange: () => void }) {
  const cfg = SET_TYPE_CONFIG[type];
  return (
    <button
      onClick={onChange}
      className={`w-7 h-7 rounded-lg text-[11px] font-bold shrink-0 flex items-center justify-center active:scale-95 transition-transform ${cfg.color}`}
    >
      {cfg.short}
    </button>
  );
}

function SetRow({
  index, set, lastSet, personalRecord, onChange, onRemove, canRemove,
}: {
  index: number;
  set: SetDraft;
  lastSet?: { reps: number; weightKg: number };
  personalRecord: number;
  onChange: (s: SetDraft) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const isPR = personalRecord > 0 && set.weightKg !== "" && parseFloat(set.weightKg) > personalRecord;
  const [prFlash, setPrFlash] = useState(false);
  const prevIsPR = useRef(false);

  useEffect(() => {
    if (isPR && !prevIsPR.current) {
      setPrFlash(true);
      const t = setTimeout(() => setPrFlash(false), 700);
      return () => clearTimeout(t);
    }
    prevIsPR.current = isPR;
  }, [isPR]);

  function cycleType() {
    const idx = SET_TYPE_CYCLE.indexOf(set.type);
    onChange({ ...set, type: SET_TYPE_CYCLE[(idx + 1) % SET_TYPE_CYCLE.length] });
  }

  return (
    <div className="flex items-center gap-1.5 mb-1.5">
      <SetTypePill type={set.type} onChange={cycleType} />
      <span className="w-5 text-[10px] font-bold text-white/20 shrink-0 text-center">{index + 1}</span>
      <input
        type="number" inputMode="numeric"
        value={set.reps}
        onChange={e => onChange({ ...set, reps: e.target.value })}
        placeholder={lastSet ? String(lastSet.reps) : "reps"}
        className="flex-1 bg-[#2c2c2e] rounded-xl py-2 text-center text-[14px] font-bold text-white outline-none min-w-0 placeholder:text-white/15"
      />
      <span className="text-[11px] text-white/20 shrink-0">×</span>
      <input
        type="number" inputMode="decimal"
        value={set.weightKg}
        onChange={e => onChange({ ...set, weightKg: e.target.value })}
        placeholder={lastSet ? String(lastSet.weightKg) : "kg"}
        className={`flex-1 rounded-xl py-2 text-center text-[14px] font-bold outline-none min-w-0 transition-colors placeholder:text-white/15 ${
          isPR ? "bg-[#2d2800] text-[#f4a800]" : "bg-[#2c2c2e] text-white"
        } ${prFlash ? "animate-pr-flash" : ""}`}
      />
      <span className={`text-[10px] shrink-0 w-5 text-center font-bold ${isPR ? "text-[#f4a800]" : "text-white/20"}`}>
        {isPR ? "PR" : "kg"}
      </span>
      <button
        onClick={onRemove}
        disabled={!canRemove}
        className="w-5 h-5 flex items-center justify-center text-white/20 active:text-[#ff3b30] transition-colors disabled:opacity-0 shrink-0 text-base leading-none"
      >
        ×
      </button>
    </div>
  );
}

function categoryForExercise(name: string) {
  for (const cat of EXERCISE_CATEGORIES) {
    if (cat.exercises.includes(name)) return cat.label;
  }
  return "";
}

// ─── Exercise card ────────────────────────────────────────────────────────────

function ExerciseCard({
  exercise, onChange, onRemove, expanded, onToggle,
}: {
  exercise: ExerciseDraft;
  onChange: (ex: ExerciseDraft) => void;
  onRemove: () => void;
  expanded: boolean;
  onToggle: () => void;
}) {
  const lastSets = useMemo(() => getLastExerciseSets(exercise.name), [exercise.name]);
  const personalRecord = useMemo(() => getPersonalRecord(exercise.name), [exercise.name]);
  const category = categoryForExercise(exercise.name);

  const totalVolume = exercise.sets
    .filter(s => s.reps && s.weightKg)
    .reduce((acc, s) => acc + parseFloat(s.reps) * parseFloat(s.weightKg), 0);

  const filledSets = exercise.sets.filter(s => s.reps && s.weightKg).length;

  function updateSet(i: number, updated: SetDraft) {
    onChange({ ...exercise, sets: exercise.sets.map((s, idx) => idx === i ? updated : s) });
  }
  function removeSet(i: number) {
    onChange({ ...exercise, sets: exercise.sets.filter((_, idx) => idx !== i) });
  }
  function addSet() {
    const last = exercise.sets[exercise.sets.length - 1];
    const next: SetDraft = last
      ? { ...last, type: last.type === "warmup" ? "working" : last.type }
      : { reps: "", weightKg: "", type: "working" };
    onChange({ ...exercise, sets: [...exercise.sets, next] });
  }

  // ── COLLAPSED ──────────────────────────────────────────────────────────────
  if (!expanded) {
    return (
      <div className="bg-[#1c1c1e] rounded-2xl overflow-hidden mb-2">
        <button
          onClick={() => { hapticLight(); onToggle(); }}
          className="w-full flex items-center gap-3 px-4 py-3.5 active:opacity-70 transition-opacity"
        >
          {/* Progress dot */}
          <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${filledSets > 0 ? "bg-[#34c759]" : "bg-white/10"}`} />

          <div className="flex-1 min-w-0 text-left">
            <p className="text-[14px] font-bold text-white truncate">{exercise.name}</p>
            <p className="text-[11px] text-white/25 mt-0.5">
              {exercise.sets.length} set{exercise.sets.length !== 1 ? "s" : ""}
              {filledSets > 0 && ` · ${filledSets} logged`}
              {category ? ` · ${category}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {totalVolume > 0 && (
              <span className="text-[11px] font-black text-[#ff8c40] bg-[#ff6b00]/10 rounded-full px-2 py-0.5">
                {Math.round(totalVolume)}kg
              </span>
            )}
            <svg className="w-4 h-4 text-white/20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </button>
      </div>
    );
  }

  // ── EXPANDED ───────────────────────────────────────────────────────────────
  const lastSummary = lastSets ? lastSets.map(s => `${s.reps}×${s.weightKg}kg`).join("  ") : null;

  return (
    <div className="bg-[#1c1c1e] rounded-3xl overflow-hidden mb-3">
      {/* Gradient accent bar */}
      <div className="h-[3px]" style={{ background: "linear-gradient(to right, #ff6b00, #ff3b7a)" }} />

      <div className="p-3.5">
        {/* Header — tap to collapse */}
        <button onClick={() => { hapticLight(); onToggle(); }} className="w-full flex items-start justify-between mb-3 active:opacity-70">
          <div className="flex-1 min-w-0 text-left">
            <div className="flex items-center gap-2 mb-0.5">
              <p className="text-[16px] font-bold text-white">{exercise.name}</p>
              {category && (
                <span className="text-[10px] font-bold text-white/25 bg-white/[0.06] rounded-full px-2 py-0.5 shrink-0 uppercase tracking-wide">
                  {category}
                </span>
              )}
            </div>
            {lastSummary ? (
              <p className="text-[11px] text-white/30">
                Last: {lastSummary}
                {personalRecord > 0 && <span className="text-[#f4a800] ml-1.5">· PR {personalRecord}kg</span>}
              </p>
            ) : (
              <p className="text-[11px] text-white/20">First time — set your baseline</p>
            )}
          </div>
          <div className="flex items-center gap-2.5 ml-3 shrink-0">
            {totalVolume > 0 && (
              <span className="text-[11px] font-black text-[#ff8c40] bg-[#ff6b00]/10 rounded-full px-2.5 py-0.5">
                {Math.round(totalVolume)}kg
              </span>
            )}
            <button
              onClick={e => { e.stopPropagation(); onRemove(); }}
              className="w-7 h-7 rounded-full bg-white/[0.06] flex items-center justify-center text-white/30 active:text-[#ff3b30] active:bg-[#ff3b30]/10 transition-colors text-lg leading-none"
            >
              ×
            </button>
          </div>
        </button>

        {/* Column headers */}
        <div className="flex items-center gap-2 mb-2 px-0.5">
          <span className="w-7 shrink-0" />
          <span className="w-6 shrink-0" />
          <span className="flex-1 text-[10px] font-bold text-white/20 uppercase tracking-wide text-center">Reps</span>
          <span className="w-4 shrink-0" />
          <span className="flex-1 text-[10px] font-bold text-white/20 uppercase tracking-wide text-center">Weight</span>
          <span className="w-6 shrink-0" />
          <span className="w-6 shrink-0" />
        </div>

        {exercise.sets.map((set, i) => (
          <SetRow
            key={i}
            index={i}
            set={set}
            lastSet={lastSets?.[i]}
            personalRecord={personalRecord}
            onChange={updated => updateSet(i, updated)}
            onRemove={() => removeSet(i)}
            canRemove={exercise.sets.length > 1}
          />
        ))}

        {/* Set type legend */}
        <div className="flex gap-3 mt-2 mb-1 px-0.5">
          {SET_TYPE_CYCLE.map(t => {
            const cfg = SET_TYPE_CONFIG[t];
            return (
              <span key={t} className="flex items-center gap-1">
                <span className={`text-[9px] font-bold w-4 h-4 rounded flex items-center justify-center ${cfg.color}`}>{cfg.short}</span>
                <span className="text-[10px] text-white/20">{cfg.label}</span>
              </span>
            );
          })}
        </div>

        <button
          onClick={() => { hapticLight(); addSet(); }}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 mt-1 rounded-2xl border border-white/[0.07] text-[13px] font-bold text-white/30 active:bg-white/[0.04] active:text-white/60 transition-all"
        >
          <span className="text-[#007aff] text-[15px] leading-none">+</span> Add Set
        </button>
      </div>
    </div>
  );
}

// ─── Exercise search ──────────────────────────────────────────────────────────

function ExerciseSearch({
  existingNames, onSelect, onCancel, initialCategory = null,
}: {
  existingNames: string[];
  onSelect: (name: string) => void;
  onCancel: () => void;
  initialCategory?: string | null;
}) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(initialCategory);
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState("");

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (q) return EXERCISES.filter(e => !existingNames.includes(e) && e.toLowerCase().includes(q)).slice(0, 20);
    const cat = activeCategory ? EXERCISE_CATEGORIES.find(c => c.label === activeCategory) : null;
    const pool = cat ? cat.exercises.filter(e => !existingNames.includes(e)) : EXERCISES.filter(e => !existingNames.includes(e));
    return pool.slice(0, 30);
  }, [query, activeCategory, existingNames]);

  const isCustom = query.trim().length > 0 && !EXERCISES.some(e => e.toLowerCase() === query.toLowerCase().trim());

  const grouped = useMemo(() => {
    if (query.trim() || activeCategory) return null;
    const map: Record<string, string[]> = {};
    for (const cat of EXERCISE_CATEGORIES) {
      const filtered = cat.exercises.filter(e => !existingNames.includes(e));
      if (filtered.length > 0) map[cat.label] = filtered.slice(0, 6);
    }
    return map;
  }, [query, activeCategory, existingNames]);

  if (customMode) {
    return (
      <div className="bg-[#1c1c1e] rounded-3xl p-4 mb-3 animate-fade-in">
        <div className="flex items-center gap-2 mb-3">
          <button onClick={() => setCustomMode(false)} className="text-[#007aff] text-[14px] active:opacity-60">← Back</button>
          <p className="flex-1 text-center text-[14px] font-bold text-white">Custom Exercise</p>
        </div>
        <input
          autoFocus
          value={customName}
          onChange={e => setCustomName(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && customName.trim()) onSelect(customName.trim()); }}
          placeholder="e.g. Cable Flyes, Face Pulls…"
          className="w-full bg-[#2c2c2e] rounded-xl px-4 py-3 text-[15px] text-white outline-none placeholder:text-white/25 mb-3"
        />
        <button
          onClick={() => customName.trim() && onSelect(customName.trim())}
          disabled={!customName.trim()}
          className="w-full bg-[#007aff] disabled:bg-[#2c2c2e] disabled:text-white/20 text-white rounded-2xl py-3 text-[15px] font-bold active:opacity-80"
        >
          Add Exercise
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#1c1c1e] rounded-3xl p-4 mb-3 animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <input
          autoFocus
          value={query}
          onChange={e => { setQuery(e.target.value); setActiveCategory(null); }}
          placeholder="Search exercises…"
          className="flex-1 bg-[#2c2c2e] rounded-xl px-3 py-2.5 text-[15px] text-white outline-none placeholder:text-white/25"
        />
        <button onClick={onCancel} className="text-[#007aff] text-[15px] font-medium active:opacity-60 shrink-0">Cancel</button>
      </div>

      {!query.trim() && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar mb-3 pb-1">
          <button
            onClick={() => setActiveCategory(null)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-bold transition-colors ${!activeCategory ? "bg-[#007aff] text-white" : "bg-[#2c2c2e] text-white/50"}`}
          >
            All
          </button>
          {EXERCISE_CATEGORIES.map(cat => (
            <button
              key={cat.label}
              onClick={() => setActiveCategory(cat.label === activeCategory ? null : cat.label)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-bold transition-colors ${activeCategory === cat.label ? "bg-[#007aff] text-white" : "bg-[#2c2c2e] text-white/50"}`}
            >
              {cat.emoji} {cat.label}
            </button>
          ))}
        </div>
      )}

      {isCustom && (
        <button
          onClick={() => onSelect(query.trim())}
          className="w-full text-left px-3 py-2.5 rounded-xl text-[14px] font-bold text-[#007aff] active:bg-[#2c2c2e] transition-colors mb-1"
        >
          + Add "{query.trim()}"
        </button>
      )}

      {grouped && !activeCategory ? (
        <div className="max-h-64 overflow-y-auto no-scrollbar">
          {EXERCISE_CATEGORIES.map(cat => {
            const items = grouped[cat.label] ?? [];
            if (!items.length) return null;
            return (
              <div key={cat.label} className="mb-3">
                <p className="text-[11px] font-black text-white/20 uppercase tracking-widest mb-1.5 px-1">
                  {cat.emoji} {cat.label}
                </p>
                {items.map(name => (
                  <button key={name} onClick={() => onSelect(name)}
                    className="w-full text-left px-3 py-2 rounded-xl text-[14px] text-white active:bg-[#2c2c2e] transition-colors">
                    {name}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="max-h-64 overflow-y-auto no-scrollbar">
          {results.map(name => (
            <button key={name} onClick={() => onSelect(name)}
              className="w-full text-left px-3 py-2.5 rounded-xl text-[15px] text-white active:bg-[#2c2c2e] transition-colors">
              {name}
            </button>
          ))}
          {results.length === 0 && !isCustom && (
            <p className="text-[14px] text-white/20 text-center py-4">No results.</p>
          )}
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-white/[0.06]">
        <button onClick={() => setCustomMode(true)}
          className="w-full text-center text-[13px] font-bold text-white/25 active:text-[#007aff] transition-colors py-1">
          Can't find it? Add a custom exercise →
        </button>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface Props {
  exercises: ExerciseDraft[];
  onChange: (exercises: ExerciseDraft[]) => void;
  searching: boolean;
  onSearchChange: (v: boolean) => void;
  initialSearchCategory?: string | null;
}

export default function WorkoutLogger({ exercises, onChange, searching, onSearchChange, initialSearchCategory }: Props) {
  const [expandedSet, setExpandedSet] = useState<Set<number>>(new Set());

  const totalSets = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const totalVolume = exercises.reduce((acc, ex) =>
    acc + ex.sets.filter(s => s.reps && s.weightKg)
      .reduce((a, s) => a + parseFloat(s.reps) * parseFloat(s.weightKg), 0), 0);

  function addExercise(name: string) {
    hapticLight();
    const newIdx = exercises.length;
    onChange([...exercises, { name, sets: [{ reps: "", weightKg: "", type: "working" }] }]);
    setExpandedSet(new Set([newIdx]));
    onSearchChange(false);
  }

  function toggleExpand(i: number) {
    setExpandedSet(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  function updateExercise(i: number, updated: ExerciseDraft) {
    onChange(exercises.map((ex, idx) => idx === i ? updated : ex));
  }

  function removeExercise(i: number) {
    onChange(exercises.filter((_, idx) => idx !== i));
    setExpandedSet(prev => {
      const next = new Set<number>();
      prev.forEach(n => { if (n < i) next.add(n); else if (n > i) next.add(n - 1); });
      return next;
    });
  }

  return (
    <div className="px-4 pt-3 pb-4">

      {/* Summary banner */}
      {exercises.length > 0 && (
        <div className="bg-[#1c1c1e] rounded-2xl px-4 py-3 mb-3 flex items-center gap-4">
          <div className="text-center">
            <p className="text-[18px] font-black text-white leading-none">{exercises.length}</p>
            <p className="text-[9px] font-bold text-white/25 uppercase tracking-widest mt-0.5">exercises</p>
          </div>
          <div className="w-px h-7 bg-white/[0.06]" />
          <div className="text-center">
            <p className="text-[18px] font-black text-white leading-none">{totalSets}</p>
            <p className="text-[9px] font-bold text-white/25 uppercase tracking-widest mt-0.5">sets</p>
          </div>
          {totalVolume > 0 && (
            <>
              <div className="w-px h-7 bg-white/[0.06]" />
              <div className="text-center">
                <p className="text-[18px] font-black text-white leading-none">{Math.round(totalVolume)}</p>
                <p className="text-[9px] font-bold text-white/25 uppercase tracking-widest mt-0.5">kg total</p>
              </div>
            </>
          )}
          <div className="flex-1" />
          <p className="text-[10px] text-white/15">Tap to expand</p>
        </div>
      )}

      {/* Exercise cards */}
      {exercises.map((ex, i) => (
        <ExerciseCard
          key={ex.name + i}
          exercise={ex}
          expanded={expandedSet.has(i)}
          onToggle={() => toggleExpand(i)}
          onChange={updated => updateExercise(i, updated)}
          onRemove={() => removeExercise(i)}
        />
      ))}

      {/* Search / Add button */}
      {searching ? (
        <ExerciseSearch
          existingNames={exercises.map(e => e.name)}
          onSelect={addExercise}
          onCancel={() => onSearchChange(false)}
          initialCategory={initialSearchCategory ?? null}
        />
      ) : (
        <button
          onClick={() => { hapticLight(); onSearchChange(true); }}
          className="w-full rounded-2xl py-3.5 text-[14px] font-black text-[#ff6b00] active:opacity-70 transition-opacity border border-[#ff6b00]/25 bg-[#ff6b00]/[0.06] mt-1"
        >
          + Add Exercise
        </button>
      )}
    </div>
  );
}
