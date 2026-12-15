import { useEffect, useRef, useState } from 'react'
import { ATTENDANCE_STATUSES } from '../utils/attendance.js'
import { fmtWhen } from '../../../utils/date.js'

// One person in the roll call: status picker, a short note, and who marked it.
export default function AttendanceRow({ person, entry, readOnly, target, onStatus, onNote }) {
  const rowRef = useRef(null)
  const saved = entry?.note ?? ''

  // Opened from search (?person=…): bring this row into view.
  useEffect(() => {
    if (target) rowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [target])
  const [note, setNote] = useState(saved)
  const [prevSaved, setPrevSaved] = useState(saved)

  // Follow the stored note when it changes from outside (another date, another batch).
  if (saved !== prevSaved) {
    setPrevSaved(saved)
    setNote(saved)
  }

  // Save on blur or Enter, not every keystroke, so "marked at" isn't rewritten per letter.
  function commit() {
    const clean = note.trim()
    if (clean !== saved) onNote(clean)
  }

  return (
    <li ref={rowRef} className={`attendance__row ${target ? 'is-target' : ''}`}>
      <div className="attendance__person">
        <strong>
          {person.rank} {person.name}
        </strong>
        <small>
          {person.id} · {person.unit}
        </small>
      </div>

      <div className="segmented attendance__pick" role="group" aria-label={`Status for ${person.name}`}>
        {ATTENDANCE_STATUSES.map((s) => (
          <button
            key={s.id}
            type="button"
            data-status={s.id}
            className={entry?.status === s.id ? 'is-active' : ''}
            aria-pressed={entry?.status === s.id}
            disabled={readOnly}
            onClick={() => entry?.status !== s.id && onStatus(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {readOnly ? (
        <p className="attendance__note-text">{saved}</p>
      ) : (
        <input
          className="attendance__note"
          value={note}
          placeholder={entry?.status ? 'Note (optional)' : 'Pick a status first'}
          aria-label={`Note for ${person.name}`}
          disabled={!entry?.status}
          maxLength={120}
          onChange={(e) => setNote(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      )}

      <p className="attendance__meta">
        {entry?.status ? `Marked by ${entry.markedBy}, ${fmtWhen(entry.markedAt)}` : 'Not marked yet'}
      </p>
    </li>
  )
}
