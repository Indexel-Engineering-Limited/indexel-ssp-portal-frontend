import { useCallback, useEffect, useState } from "react";

/**
 * Runs `load()` whenever `load` changes (memoise it with useCallback) and on reload().
 * Pass null to skip loading. `loading` is derived from state, so no setState runs
 * synchronously inside the effect. The previous data stays visible while a new
 * request is in flight, so a reload after saving does not flash an empty screen.
 */
export default function useLoader(load) {
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState({ load: null, tick: -1, data: undefined, error: null });

  useEffect(() => {
    if (!load) return undefined;
    let active = true;
    load().then(
      (data) => { if (active) setResult({ load, tick, data, error: null }); },
      (error) => { if (active) setResult({ load, tick, data: undefined, error }); },
    );
    return () => { active = false; };
  }, [load, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const loading = Boolean(load) && (result.load !== load || result.tick !== tick);

  return { data: result.data, error: loading ? null : result.error, loading, reload };
}
