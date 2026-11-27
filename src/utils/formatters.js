// Formatting Utilities for INS Track Field Visit Management

/**
 * Format YYYY-MM-DD to readable date (e.g. "14 Oct 2026")
 * @param {string} dateString
 * @returns {string}
 */
export function formatDate(dateString) {
  if (!dateString) return '—';
  try {
    const parts = dateString.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    }
    return dateString;
  } catch {
    return dateString;
  }
}

/**
 * Format coordinates for display
 * @param {number} lat
 * @param {number} lng
 * @returns {string} e.g. "21.2497° N, 81.6365° E"
 */
export function formatCoordinates(lat, lng) {
  if (lat === undefined || lng === undefined || lat === null || lng === null) {
    return 'Not Available';
  }
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

/**
 * Generate Google Maps URL for given coordinates
 * @param {number} lat
 * @param {number} lng
 * @returns {string}
 */
export function getGoogleMapsUrl(lat, lng) {
  if (!lat || !lng) return '#';
  return `https://www.google.com/maps?q=${lat},${lng}`;
}
