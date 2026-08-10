const PHOTO_KEY = "neverskip_profile_photo";
const NAME_KEY = "neverskip_profile_name";

export function getProfilePhoto(): string | null {
  return localStorage.getItem(PHOTO_KEY);
}

export function saveProfilePhoto(dataUrl: string): void {
  localStorage.setItem(PHOTO_KEY, dataUrl);
}

export function clearProfilePhoto(): void {
  localStorage.removeItem(PHOTO_KEY);
}

export function getProfileName(): string | null {
  return localStorage.getItem(NAME_KEY);
}

export function saveProfileName(name: string): void {
  const trimmed = name.trim();
  if (trimmed) localStorage.setItem(NAME_KEY, trimmed);
}
