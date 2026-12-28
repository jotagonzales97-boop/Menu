import { Create } from './Create';
import { Fix } from './Fix';
import './join.css';

/** /join: a new listing. /join/<id>: something to say about one that is already shown. */
export function JoinModule() {
  const id = location.pathname.split('/')[2];
  return id ? <Fix key={id} id={id} /> : <Create />;
}
