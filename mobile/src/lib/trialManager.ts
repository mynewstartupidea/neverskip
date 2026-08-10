const TRIAL_KEY = "neverskip_trial_start";
const TRIAL_DAYS = 7;

export function startTrial(): void {
  if (!localStorage.getItem(TRIAL_KEY)) {
    localStorage.setItem(TRIAL_KEY, Date.now().toString());
  }
}

export interface TrialStatus {
  active: boolean;
  expired: boolean;
  daysLeft: number;
}

export function getTrialStatus(): TrialStatus {
  const raw = localStorage.getItem(TRIAL_KEY);
  if (!raw) return { active: true, expired: false, daysLeft: TRIAL_DAYS };

  const elapsed = Date.now() - parseInt(raw, 10);
  const daysElapsed = elapsed / (1000 * 60 * 60 * 24);
  const daysLeft = Math.max(0, Math.ceil(TRIAL_DAYS - daysElapsed));

  return {
    active: daysLeft > 0,
    expired: daysLeft === 0,
    daysLeft,
  };
}
