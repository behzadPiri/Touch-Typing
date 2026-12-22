/** Direction-aware UI helpers (Persian is RTL). */

export function isRTL(lang) {
  return lang === "fa";
}

/** Arrow pointing "forward" in reading/flow direction. */
export function forwardArrow(lang) {
  return isRTL(lang) ? "←" : "→";
}

/** Arrow pointing "back" in reading/flow direction. */
export function backArrow(lang) {
  return isRTL(lang) ? "→" : "←";
}
