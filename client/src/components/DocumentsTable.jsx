import SourceCell from './SourceCell.jsx'
import { activityLabel } from '../utils/activity.js'
import { fmtAgo } from '../utils/date.js'
import { DOC_STATUS } from '../utils/documents.js'
import { routeProgress } from '../utils/routes.js'

// Documents with where each came from and a "New" mark on what changed since you last looked.
// `origin(doc)` -> { dept, how }; `newFor(doc)` -> its "new" entry from useActivity(), if any.
export default function DocumentsTable({ documents, selectedId, onSelect, typeLabel, origin, newFor = () => undefined, label = 'Documents' }) {
  return (
    <div className="reqtable" role="table" aria-label={label}>
      <div className="reqtable__head" role="row">
        <span role="columnheader">Document</span>
        <span role="columnheader">From</span>
        <span role="columnheader">Updated</span>
        <span role="columnheader">Status</span>
      </div>
      {documents.map((d) => {
        const fresh = newFor(d)
        const { dept, how } = origin(d)
        return (
          <button
            key={d.id}
            role="row"
            className={`reqtable__row ${d.id === selectedId ? 'is-selected' : ''} ${fresh ? 'is-new' : ''}`}
            onClick={() => onSelect(d)}
          >
            <span className="reqtable__main" role="cell">
              <strong>
                {fresh && <span className="newdot" aria-label="New" />}
                {d.title}
              </strong>
              <small>
                {fresh && <span className="newmark">{activityLabel(fresh.last)}</span>}
                {d.refNo || d.id} · {typeLabel(d.type)}
                {d.route ? ` · ${routeProgress(d)}` : ''}
              </small>
            </span>
            <SourceCell dept={dept} how={how} />
            <span className="reqtable__due" role="cell">{fmtAgo(d.updatedAt)}</span>
            <span role="cell">
              <span className={`status status--${d.status}`}>{DOC_STATUS[d.status]}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
