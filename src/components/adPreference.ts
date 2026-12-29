export const adKey = "poe2-adsterra-v1";
export const adEvent = "poe2-ad-preference";
let temporary: string | undefined;

export function readAdPreference() {
  if (temporary !== undefined) return temporary;
  try { return localStorage.getItem(adKey); } catch { return null; }
}

export function saveAdPreference(value: "allow" | "deny") {
  try {
    localStorage.setItem(adKey, value);
    temporary = undefined;
  } catch {
    temporary = value;
  }
  window.dispatchEvent(new Event(adEvent));
}
