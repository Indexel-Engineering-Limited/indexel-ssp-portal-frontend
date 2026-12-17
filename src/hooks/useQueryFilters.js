import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Numeric filters kept in the URL query string, e.g. ?fy=2026&quarter=4.
 * A missing or non-numeric value falls back to `defaults[key]`, else "".
 * update({ key: value }) — "" / null removes the key. Replaces the history entry.
 */
export default function useQueryFilters(keys, defaults = {}) {
  const [params, setParams] = useSearchParams();

  const values = {};
  keys.forEach((key) => {
    const raw = params.get(key);
    const n = Number(raw);
    values[key] = raw === null || raw === "" || !Number.isFinite(n) ? (defaults[key] ?? "") : n;
  });

  const update = useCallback((patch) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([key, value]) => {
        if (value === "" || value === null || value === undefined) next.delete(key);
        else next.set(key, String(value));
      });
      return next;
    }, { replace: true });
  }, [setParams]);

  return [values, update];
}
