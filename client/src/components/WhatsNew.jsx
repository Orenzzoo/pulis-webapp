import { BellDot } from 'lucide-react'
import DeptAvatar from './DeptAvatar.jsx'
import { activityLabel } from '../utils/activity.js'
import { fmtAgo } from '../utils/date.js'
import '../styles/activity.css'

const SHOWN = 5

// "New since you last looked": requests, releases, returns and uploads that someone else did
// since this account last opened them. `party(f)` is the department to show for an item.
export default function WhatsNew({ fresh, party, onOpen, onMarkAll }) {
  if (fresh.length === 0) return null
  return (
    <section className="whatsnew" aria-label="New since you last looked">
      <header className="whatsnew__head">
        <h2><BellDot size={18} /> New since you last looked <em>{fresh.length}</em></h2>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onMarkAll}>Mark all as seen</button>
      </header>
      <ul className="whatsnew__list">
        {fresh.slice(0, SHOWN).map((f) => {
          const { last } = f
          const dept = party(f)
          return (
            <li key={f.id}>
              <button type="button" className="whatsnew__item" onClick={() => onOpen(f)}>
                <DeptAvatar dept={dept} size={32} />
                <span className="whatsnew__text">
                  <strong>{activityLabel(last)} · {f.item.title}</strong>
                  <small>{f.id} · {dept} · {last.by}</small>
                </span>
                <span className="whatsnew__when">{fmtAgo(last.at)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {fresh.length > SHOWN && <p className="whatsnew__more">and {fresh.length - SHOWN} more, marked New below</p>}
    </section>
  )
}
