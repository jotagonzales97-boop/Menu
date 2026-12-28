import type { ComponentProps } from 'preact';
import { useEffect, useState } from 'preact/hooks';

type Planner = typeof import('@/shared/listings/Planner').Planner;

/** The visitor's week, which arrives the first time it is asked for. */
export function Week(props: ComponentProps<Planner>) {
  const [Page, setPage] = useState<Planner | null>(null);
  useEffect(() => {
    let alive = true;
    void import('@/shared/listings/Planner').then((m) => alive && setPage(() => m.Planner), () => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return Page && <Page {...props} />;
}
