export function highlightText(text: string, terms: string[]) {
  if (!terms.length) return [{ text, match: false }];
  const escaped = terms
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return [{ text, match: false }];
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  return parts.map((part) => ({
    text: part,
    match: regex.test(part),
  }));
}
