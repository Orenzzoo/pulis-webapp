import { CheckCircle2 } from 'lucide-react'
import SourceCell from './SourceCell.jsx'
import { fmtAgo } from '../utils/date.js'
import { routeProgress } from '../utils/routes.js'
import '../styles/routes.css'

// Documents waiting at this department's stop on their path, oldest wait first.
// Used on every Documents page (departments, Admin, the Chief).
export default function ApprovalsTable({ documents, selectedId, typeLabel, onSelect, newFor = () => undefined }) {
  if (documents.length === 0) {
    return (
      <div className="empty">
        <CheckCircle2 size={28} />
        <p>Nothing is waiting for your approval.</p>
      </div>
    )
  }
  // When it reached this stop = the latest step in its history.
  const arrived = (d) => d.history?.at(-1)?.at ?? d.updatedAt ?? d.createdAt
  const shown = [...documents].sort((a, b) => new Date(arrived(a)) - new Date(arrived(b)))

  return (
    <div className="reqtable" role="table" aria-label="Waiting for your approval">
      <div className="reqtable__head" role="row">
        <span role="columnheader">Document</span>
        <span role="columnheader">From</span>
        <span role="columnheader">Waiting since</span>
        <span role="columnheader">Path</span>
      </div>
      {shown.map((d) => (
        <button
          key={d.id}
          role="row"
          className={`reqtable__row ${d.id === selectedId ? 'is-selected' : ''} ${newFor(d) ? 'is-new' : ''}`}
          onClick={() => onSelect(d)}
        >
          <span className="reqtable__main" role="cell">
            <strong>
              {newFor(d) && <span className="newdot" aria-label="New" />}
              {d.title}
            </strong>
            <small>{d.refNo || d.id} · {typeLabel(d.type)}</small>
          </span>
          <SourceCell dept={d.department} how={`Sent by ${d.uploadedBy}`} />
          <span className="reqtable__due" role="cell">{fmtAgo(arrived(d))}</span>
          <span role="cell" className="reqtable__path">{routeProgress(d)}</span>
        </button>
      ))}
    </div>
  )
}
