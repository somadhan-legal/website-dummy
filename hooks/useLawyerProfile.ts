import { useCallback, useEffect, useState } from 'react';
import { readLawyerProfile, type LawyerProfile } from '../lib/lawyerProfile';

type LawyerProfileState =
  | { status: 'loading' | 'notFound' | 'error' }
  | { status: 'ready'; lawyer: LawyerProfile };

export function useLawyerProfile(id: string) {
  const [state, setState] = useState<LawyerProfileState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  useEffect(() => {
    if (!id) {
      setState({ status: 'notFound' });
      return;
    }

    let disposed = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);

    setState({ status: 'loading' });
    readLawyerProfile(id, controller.signal)
      .then((lawyer) => {
        if (disposed) return;
        setState(lawyer ? { status: 'ready', lawyer } : { status: 'notFound' });
      })
      .catch(() => {
        if (!disposed) setState({ status: 'error' });
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [id, attempt]);

  return { state, retry };
}
