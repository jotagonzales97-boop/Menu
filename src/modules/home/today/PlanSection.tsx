import { useEffect, useState } from 'preact/hooks';
import { exploreText as T } from '@/config/strings/explore';
import type { useDirectory } from '@/shared/listings/useDirectory';

type Plan = typeof import('./Plan').Plan;

/** The plan arrives after the first paint; until then its place is held, so that a link to it lands there. */
export function PlanSection({ dir }: { dir: ReturnType<typeof useDirectory> }) {
  const [Page, setPage] = useState<Plan | null>(null);
  useEffect(() => {
    let alive = true;
    void import('./Plan').then((m) => alive && setPage(() => m.Plan), () => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return Page ? (
    <Page dir={dir} />
  ) : (
    <section class="ap-wait" id="plan">
      <p>{T.plan.wait}</p>
    </section>
  );
}
