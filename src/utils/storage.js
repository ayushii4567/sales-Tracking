// Browser session storage helper for authenticated user cache

const STORAGE_KEYS = {
  AUTH_USER: 'ins_tracker_auth_user_v2'
};

export function getStoredData(key, fallbackData) {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallbackData;
    return JSON.parse(item);
  } catch {
    return fallbackData;
  }
}

export function setStoredData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore quota or storage restriction failures cleanly
  }
}

export { STORAGE_KEYS };
