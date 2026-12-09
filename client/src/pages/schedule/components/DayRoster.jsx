import { fmtHour } from '../../admin/utils/time.js'
import { fmtDay, weekday } from '../../../utils/schedule.js'

// Everyone on duty on one day, by shift, so names are visible without opening each cell.
export default function DayRoster({ schedule, day, personnel, today, onOpenCell }) {
  const byId = new Map(personnel.map((p) => [p.id, p]))
  const dayCrew = schedule.days[day] ?? {}
  const onDuty = new Set(Object.values(dayCrew).flat())
  const off = personnel.filter((p) => !onDuty.has(p.id)).length

  return (
    <section className="card roster" aria-labelledby="roster-title">
      <header className="roster__head">
        <h2 id="roster-title" className="card__title">
          On duty {day === today ? 'today, ' : ''}{weekday(day)} {fmtDay(day)}
        </h2>
        <span>{onDuty.size} on duty · {off} off</span>
      </header>
      <div className="roster__shifts">
        {schedule.shifts.map((s) => {
          const crew = (dayCrew[s.id] ?? []).map((id) => byId.get(id)).filter(Boolean)
          return (
            <div key={s.id} className="roster__shift" style={{ '--shift': s.color }}>
              <button type="button" className="roster__title" onClick={() => onOpenCell(day, s.id)}>
                <i aria-hidden="true" />
                <strong>{s.name}</strong>
                <small>{fmtHour(s.start)} – {fmtHour(s.end)} · {crew.length}</small>
              </button>
              {crew.length === 0 ? (
                <p className="roster__empty">Nobody scheduled.</p>
              ) : (
                <ul>
                  {crew.map((p) => (
                    <li key={p.id}>
                      {p.rank} {p.name} <small>{p.unit}</small>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
