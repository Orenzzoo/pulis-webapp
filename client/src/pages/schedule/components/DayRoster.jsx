import { useState } from 'react'
import { ChevronRight, Search } from 'lucide-react'
import { fmtHour } from '../../admin/utils/time.js'
import { fmtDay, weekday } from '../../../utils/schedule.js'

const FILTER_THRESHOLD = 6

// Shifts for one day as compact clickable cards. Clicking any shift opens CrewModal with its
// assigned personnel. If a schedule has more than 6 shifts, a search box and "Scheduled only"
// toggle appear so long shift lists stay easy to scan.
export default function DayRoster({ schedule, day, personnel, today, onOpenCell, canEdit = false }) {
  const [query, setQuery] = useState('')
  const [nonEmptyOnly, setNonEmptyOnly] = useState(false)

  const validIds = new Set(personnel.map((p) => p.id))
  const dayCrew = schedule.days[day] ?? {}
  const onDuty = new Set(
    Object.values(dayCrew)
      .flat()
      .filter((id) => validIds.has(id)),
  )
  const off = Math.max(personnel.length - onDuty.size, 0)

  const showFilter = schedule.shifts.length > FILTER_THRESHOLD
  const q = showFilter ? query.trim().toLowerCase() : ''

  const shifts = schedule.shifts
    .map((s) => ({
      ...s,
      count: (dayCrew[s.id] ?? []).filter((id) => validIds.has(id)).length,
    }))
    .filter((s) => (!q || s.name.toLowerCase().includes(q)) && (!showFilter || !nonEmptyOnly || s.count > 0))

  return (
    <section className="card roster" aria-labelledby="roster-title">
      <header className="roster__head">
        <div>
          <h2 id="roster-title" className="card__title">
            On duty {day === today ? 'today, ' : ''}{weekday(day)} {fmtDay(day)}
          </h2>
          <p className="roster__sub">
            {canEdit ? 'Select a shift to view or update assigned personnel.' : "Select a shift to see who's assigned."}
          </p>
        </div>
        <span className="roster__totals">{onDuty.size} scheduled · {off} off</span>
      </header>

      {showFilter && (
        <div className="roster__tools">
          <label className="search roster__search">
            <Search size={15} aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter shifts…"
              aria-label="Filter shifts"
            />
          </label>
          <button
            type="button"
            className={`btn btn--ghost btn--sm ${nonEmptyOnly ? 'is-active' : ''}`}
            aria-pressed={nonEmptyOnly}
            onClick={() => setNonEmptyOnly((v) => !v)}
          >
            Scheduled only
          </button>
        </div>
      )}

      {shifts.length === 0 ? (
        <p className="roster__empty">No shifts match the current filter.</p>
      ) : (
        <div className="roster__shifts">
          {shifts.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`roster__card ${s.count === 0 ? 'is-empty' : ''}`}
              style={{ '--shift': s.color }}
              onClick={() => onOpenCell(day, s.id)}
            >
              <span className="roster__card-main">
                <span className="roster__card-name">
                  <i aria-hidden="true" />
                  <strong>{s.name}</strong>
                </span>
                <small>{fmtHour(s.start)} – {fmtHour(s.end)}</small>
              </span>
              <span className="roster__card-meta">
                <span className="roster__count">{s.count}</span>
                <ChevronRight size={16} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
