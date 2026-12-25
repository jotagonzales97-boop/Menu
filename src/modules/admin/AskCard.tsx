import { explore } from '@/config/explore';
import { exploreText } from '@/config/strings/explore';
import { listingsText } from '@/config/strings/listings';
import { changes, sameSender, type Editable } from '@/core/listings/asks';
import type { Ask, Entry, Listing } from '@/core/listings/types';
import { listingPhoto } from '@/shared/listings/show';

const T = listingsText.admin;
const A = T.ask;

const Value = ({ of, field }: { of: Listing; field: Editable }) => {
  const v = of[field];
  if (!v) return <i>{A.empty}</i>;
  if (field === 'photo') return <img src={listingPhoto(v)} alt="" />;
  return <>{field === 'category' ? exploreText.categories[of.category] : field === 'kind' ? listingsText.form.kinds[of.kind] : v}</>;
};

/** What somebody asks about a listing: who, why, and what would change, next to how it is now. */
export function AskCard({ ask, entry, busy, onAnswer }: { ask: Ask; entry: Entry; busy: boolean; onAnswer: (yes: boolean) => void }) {
  const now = entry.listing;
  const fields = ask.kind === 'edit' && ask.proposal ? changes(now, ask.proposal) : [];
  return (
    <section class="ad-ask">
      <h3>{A[ask.kind]}</h3>
      {ask.note && <blockquote>{ask.note}</blockquote>}
      <p>
        {ask.person && <strong>{ask.person}. </strong>}
        {!ask.phone ? A.nobody : ask.kind === 'report' ? '' : sameSender(ask, entry) ? A.same : A.other}{' '}
        {ask.phone && (
          <a href={`${explore.chat}${ask.phone}?text=${encodeURIComponent(T.messages.pending(now.name))}`} target="_blank" rel="noopener">
            {T.write} {ask.phone}
          </a>
        )}
      </p>
      {ask.kind === 'edit' &&
        (fields.length ? (
          <table>
            <thead>
              <tr>
                <td />
                <th scope="col">{A.before}</th>
                <th scope="col">{A.after}</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr key={f}>
                  <th scope="row">{T.fields[f]}</th>
                  <td>
                    <Value of={now} field={f} />
                  </td>
                  <td>
                    <Value of={ask.proposal!} field={f} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{A.noChange}</p>
        ))}
      <div class="ad-verdict">
        <button type="button" class="hm-btn hm-btn--brand" disabled={busy} onClick={() => onAnswer(true)}>
          {A.yes[ask.kind]}
        </button>
        {ask.kind !== 'report' && (
          <button type="button" class="hm-btn hm-btn--ghost" disabled={busy} onClick={() => onAnswer(false)}>
            {A.no}
          </button>
        )}
      </div>
    </section>
  );
}
