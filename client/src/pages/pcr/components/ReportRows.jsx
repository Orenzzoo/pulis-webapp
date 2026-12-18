import { fmtWhen } from '../../../utils/date.js'
import { activitiesLabel, longDate } from '../utils/reports.js'

// Concept B list rows for submitted reports, styled like the Requests, Documents and
// Interventions rows: date and ID, what was done, who prepared it, when it was submitted.
export default function ReportRows({ reports, selectedId, onSelect, label }) {
  return (
    <ul className="recrows pcrx-rows" aria-label={label}>
      {reports.map((r) => {
        const selected = r.id === selectedId
        const topics = r.activities.map((a) => a.topic || a.type).join(' · ')
        return (
          <li key={r.id}>
            <button type="button" className={`recrow${selected ? ' is-selected' : ''}`} data-record-id={r.id}
              aria-current={selected ? 'true' : undefined} onClick={() => onSelect(r.id)}>
              <span className="recrow__dot" aria-hidden="true" />
              <span className="recrow__main">
                <strong>{longDate(r.date)} · {activitiesLabel(r.activities.length)}</strong>
                <small><span className="recrow__id">{r.id}</span> · {topics}</small>
                <small>Prepared by {r.preparedBy}{r.notedBy ? ` · Noted by ${r.notedBy}` : ''}</small>
              </span>
              <span className="recrow__side">
                <span className="recrow__due">{r.submittedAt ? `Submitted ${fmtWhen(r.submittedAt)}` : ''}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
