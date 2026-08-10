export interface GymLocation {
  lat: number;
  lon: number;
  name: string;
}

const KEY = "neverskip_gym_location";
export const GYM_RADIUS_METERS = 150;

export function getGymLocation(): GymLocation | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

export function saveGymLocation(loc: GymLocation): void {
  localStorage.setItem(KEY, JSON.stringify(loc));
}

export function clearGymLocation(): void {
  localStorage.removeItem(KEY);
}

export function distanceToGymMeters(lat: number, lon: number): number | null {
  const gym = getGymLocation();
  if (!gym) return null;
  const R = 6371000;
  const dLat = ((gym.lat - lat) * Math.PI) / 180;
  const dLon = ((gym.lon - lon) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat * Math.PI) / 180) *
      Math.cos((gym.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
