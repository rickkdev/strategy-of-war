export const defaults = {
  muted: false,
  music: 100,
  background: 20,
  effects: 100,
  motion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  speed: 1,
  percent: 50,
  autoPause: true,
};

export function readSetting(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function storeSetting(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export const preferences = { ...defaults };
try {
  const saved = JSON.parse(readSetting("war-settings"));
  for (const [key, value] of Object.entries(defaults)) {
    const input = saved?.[key];
    if (
      typeof value === "boolean"
        ? typeof input === "boolean"
        : key === "speed"
          ? [1, 2].includes(input)
          : Number.isInteger(input) &&
            input >= (key === "percent" ? 1 : 0) &&
            input <= 100
    )
      preferences[key] = input;
  }
} catch {
}

export function savePreferences() {
  return storeSetting("war-settings", JSON.stringify(preferences));
}
