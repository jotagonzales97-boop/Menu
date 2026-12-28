import { useEffect, useState } from 'preact/hooks';
import type { useDirectory } from '@/shared/listings/useDirectory';

type Helper = typeof import('./Helper').Helper;

export interface HelperProps {
  dir: ReturnType<typeof useDirectory>;
  onClose: () => void;
  /** Their days were just made: go and see them. */
  onDays: () => void;
}

/** The guide that asks arrives the first time it is called. */
export function HelperWindow(props: HelperProps) {
  const [Page, setPage] = useState<Helper | null>(null);
  useEffect(() => {
    let alive = true;
    void import('./Helper').then((m) => alive && setPage(() => m.Helper), () => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return Page && <Page {...props} />;
}
