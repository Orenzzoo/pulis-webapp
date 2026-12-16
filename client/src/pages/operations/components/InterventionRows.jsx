import { fmtManilaWhen } from '../utils/manilaTime.js'
import { fmtDuration, isOngoing, sectorLabel } from '../utils/interventions.js'

// Concept B list rows for interventions, styled like the Requests and Documents rows.
// A team that is out shows how long it has been out; a team that is back shows when it left.
export default function InterventionRows({ items, selectedId, now, onSelect, label }) {
  return (
    <ul className="recrows opsx-rows" aria-label={label}>
      {items.map((i) => {
        const out = isOngoing(i)
        const selected = i.id === selectedId
        const team = `${i.patrollers.length} patroller${i.patrollers.length === 1 ? '' : 's'}${i.mobile ? ` · ${i.mobile}` : ''}`
        return (
          <li key={i.id}>
            <button
              type="button"
              className={`recrow${selected ? ' is-selected' : ''}${out ? ' is-out' : ''}`}
              data-record-id={i.id}
              aria-current={selected ? 'true' : undefined}
              onClick={() => onSelect(i.id)}
            >
              <span className="recrow__dot" aria-hidden="true" />
              <span className="recrow__main">
                <strong>{i.activity} · {i.location}</strong>
                <small>
                  <span className="recrow__id">{i.id}</span> · {sectorLabel(i)} · {i.teamLeader}
                </small>
                <small>{team}</small>
              </span>
              <span className="recrow__side">
                <span className={`status status--${out ? 'ongoing' : 'completed'}`}>{out ? 'Out now' : 'Back'}</span>
                <span className="recrow__due">{out ? `Out ${fmtDuration(i.startAt, now.toISOString())}` : fmtManilaWhen(i.startAt, now)}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
