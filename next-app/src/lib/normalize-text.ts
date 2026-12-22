/**
 * Normalize practice text without destroying Persian orthography.
 * - Keeps ZWNJ (نیم‌فاصله U+200C) so words are displayed correctly;
 *   the typing engine auto-skips it (no key press needed).
 * - Removes ZWJ, directional marks, BOM, tatweel
 * - Converts exotic Unicode spaces (NBSP, thin space, etc.) to normal space
 * - Collapses runs of spaces
 * - Normalizes Arabic yeh/kaf to Persian
 */

// ZWJ, LRM/RLM, BOM, tatweel (ZWNJ intentionally preserved)
const ZERO_WIDTH = /[\u200b\u200d\u200e\u200f\ufeff\u0640]/g;
// NBSP, en/em/thin spaces, ideographic space, etc.
const EXOTIC_SPACES = /[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g;
const ARABIC_YEH = /[يى]/g;
const ARABIC_KAF = /ك/g;

export function normalizeTypingText(text: string): string {
  if (!text) return "";
  let out = String(text);
  out = out.replace(ZERO_WIDTH, "");
  out = out.replace(EXOTIC_SPACES, " ");
  out = out.replace(ARABIC_YEH, "ی");
  out = out.replace(ARABIC_KAF, "ک");
  out = out
    .split("\n")
    .map((line) => line.replace(/ {2,}/g, " ").trim())
    .join("\n");
  out = out.replace(/\n{3,}/g, "\n\n");
  return out.trim();
}
