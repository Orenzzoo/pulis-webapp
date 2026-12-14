import { fmtHour } from '../../admin/utils/time.js'
import { daysBetween, weekday } from '../../../utils/schedule.js'

// Shifts down the side, days across; each cell is how many are on that shift that day. Click a
// day to list its names below, a cell to open that shift's crew that day, or a batch name to see
// (or, for Operations, change) its members for the whole schedule.
export default function ScheduleGrid({ schedule, today, day, onPickDay, onOpenCell, onOpenBatch }) {
  const dates = daysBetween(schedule.start, schedule.end)

  return (
    <div className="schedgrid-scroll">
      <table className="schedgrid">
        <thead>
          <tr>
            <th scope="col" className="schedgrid__corner">Shift</th>
            {dates.map((d) => (
              <th key={d} scope="col" className={`${d === today ? 'is-today' : ''} ${d === day ? 'is-picked' : ''}`}>
                <button type="button" onClick={() => onPickDay(d)} aria-pressed={d === day} aria-label={`Show who is on duty ${d}`}>
                  <small>{weekday(d)}</small>
                  <strong>{Number(d.slice(8))}</strong>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {schedule.shifts.map((s) => (
            <tr key={s.id} style={{ '--shift': s.color }}>
              <th scope="row" className="schedgrid__shift">
                <button type="button" onClick={() => onOpenBatch(s.id)} aria-label={`${s.name} members`}>
                  <i aria-hidden="true" />
                  <span>
                    <strong>{s.name}</strong>
                    <small>{fmtHour(s.start)} – {fmtHour(s.end)}</small>
                  </span>
                </button>
              </th>
              {dates.map((d) => {
                const n = schedule.days[d]?.[s.id]?.length ?? 0
                return (
                  <td key={d} className={`${d === today ? 'is-today' : ''} ${d === day ? 'is-picked' : ''}`}>
                    <button
                      type="button"
                      className={n === 0 ? 'is-empty' : ''}
                      onClick={() => onOpenCell(d, s.id)}
                      aria-label={`${s.name}, ${d}: ${n} personnel`}
                    >
                      {n}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
