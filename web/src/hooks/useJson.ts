import { useCallback, useEffect, useState } from 'react';

const cache = new Map<string, Promise<unknown>>();

function loadJson<T>(url: string): Promise<T> {
  let request = cache.get(url) as Promise<T> | undefined;
  if (!request) {
    request = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`${url} returned ${res.status}`);
      return res.json() as Promise<T>;
    });
    cache.set(url, request);
    request.catch(() => cache.delete(url));
  }
  return request;
}

/** Fetches a static JSON file once per page load and shares it between components. */
export function useJson<T>(url: string) {
  const [result, setResult] = useState<{ url: string; data?: T; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    loadJson<T>(url).then(
      (data) => live && setResult({ url, data }),
      (err: Error) => live && setResult({ url, error: err.message })
    );
    return () => {
      live = false;
    };
  }, [url, attempt]);

  const retry = useCallback(() => {
    setResult(null);
    setAttempt((n) => n + 1);
  }, []);

  const current = result?.url === url ? result : null;
  return { data: current?.data ?? null, error: current?.error ?? null, retry };
}
