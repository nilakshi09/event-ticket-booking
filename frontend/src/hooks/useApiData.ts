import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';

interface ApiData<T> {
  data: T | null;
  error: ApiError | null;
  loading: boolean;
  reload: () => void;
}

/**
 * Loads data whenever `load` changes (memoise it with useCallback) and exposes a reload.
 * Ignores responses that arrive after a newer request started, so fast filter changes
 * can't show stale results.
 */
export function useApiData<T>(load: () => Promise<T>): ApiData<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(null);
    load()
      .then((result) => current && setData(result))
      .catch((caught) => {
        if (!current) return;
        setError(caught instanceof ApiError ? caught : new ApiError(0, 'UNKNOWN', 'Something went wrong'));
      })
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, loading, reload };
}
