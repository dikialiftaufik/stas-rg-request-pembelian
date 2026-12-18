// "1. Ani" / "2) Budi" / "3 - Citra" -> "Ani" / "Budi" / "Citra"
export function splitPastedNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\d+\s*[.)-]\s*/, '').trim())
    .filter(Boolean);
}
