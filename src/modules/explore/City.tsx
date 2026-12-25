import { assets } from '@/config/assets';
import { guideText as T } from '@/config/strings/guide';
import { Sheet } from '@/shared/listings/Card';

/** The city in a minute: what it is, in a few lines and four figures. */
export function City({ onClose }: { onClose: () => void }) {
  const a = T.about;
  return (
    <Sheet label={a.kicker} onClose={onClose}>
      <div class="ls-detail__photo">
        <img src={assets.guide.about} alt={a.photo} />
      </div>
      <div class="ls-detail ex-city">
        <p class="hm-kicker">{a.kicker}</p>
        <h2>
          {a.title} <em>{a.accent}</em> {a.after}
        </h2>
        {a.text.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <dl aria-label={T.numbers.label}>
          {T.numbers.items.map((n) => (
            <div key={n.label}>
              <dt>{n.label}</dt>
              <dd>
                {n.value} {n.unit}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Sheet>
  );
}
