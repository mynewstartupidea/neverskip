// Haptic feedback via Web Vibration API (Android) — no-op on iOS without @capacitor/haptics
// To upgrade: npm install @capacitor/haptics, then swap these for ImpactStyle calls

function vibe(pattern: number | number[]) {
  try { navigator.vibrate?.(pattern); } catch {}
}

export const hapticLight   = () => vibe(8);
export const hapticMedium  = () => vibe(15);
export const hapticHeavy   = () => vibe(30);
export const hapticSuccess = () => vibe([12, 60, 20]);
export const hapticError   = () => vibe([20, 40, 20, 40, 20]);
