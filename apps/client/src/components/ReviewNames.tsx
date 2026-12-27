import { useState } from "react";
import { stripText, type LocaleCode } from "@ohomed/contracts";

const key = "ohomed_review_names";
function readNames(): string[] {
  try {
    const data: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    if (Array.isArray(data)) return data.filter((n): n is string =>
      typeof n === "string" && /^[a-z][a-z0-9 .+-]{3,39}$/i.test(n));
  } catch { /* Private browser sessions can block storage. */ }
  return [];
}

// Explicitly opt in per name. No image, user identifier or scan token leaves the tab.
export function ReviewNames({ name, locale }: { name: string; locale: LocaleCode }) {
  const [names, setNames] = useState(readNames);
  const copy = stripText[locale];
  const saved = names.some(n => n.toLowerCase() === name.toLowerCase());
  function update(next: string[]) {
    setNames(next);
    try {
      if (next.length) sessionStorage.setItem(key, JSON.stringify(next));
      else sessionStorage.removeItem(key);
    } catch { /* Allow immediate download even if storage is disabled. */ }
  }
  return <div className="review-names">
    <button type="button" aria-pressed={saved} disabled={saved}
      onClick={() => update([...names, name])}>{saved && "✓ "}{copy.save}</button>
    {names.length > 0 && <div>
      <a download="ohomed-review.json" href={"data:application/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify({ names }, null, 2))}>{copy.download} ({names.length})</a>
      <button type="button" onClick={() => update([])}>{copy.clear}</button>
    </div>}
  </div>;
}
