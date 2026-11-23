// Vertical 24h timeline. Each shift is a column; overnight shifts
// (e.g. 10PM–6AM) are drawn as two segments.
import { fmtHour } from '../utils/time.js'

function segments(start, end) {
  return start < end ? [[start, end]] : [[start, 24], [0, end]]
}

export default function ScheduleTimeline({ shifts, personnel, expanded, onSelect }) {
  const step = expanded ? 2 : 3
  const ticks = Array.from({ length: 24 / step + 1 }, (_, i) => i * step)

  return (
    <div className={`timeline ${expanded ? 'is-expanded' : ''}`}>
      <div className="timeline__axis">
        {ticks.map((h) => (
          <span key={h} style={{ top: `${(h / 24) * 100}%` }}>
            {fmtHour(h)}
          </span>
        ))}
      </div>

      <div className="timeline__cols">
        {ticks.map((h) => (
          <div key={h} className="timeline__grid" style={{ top: `${(h / 24) * 100}%` }} />
        ))}

        {shifts.map((shift) => {
          const crew = personnel.filter((p) => p.shiftId === shift.id)
          const segs = segments(shift.start, shift.end)
          // label the longest piece of an overnight shift
          const main = segs.reduce((best, seg, i) => (seg[1] - seg[0] > segs[best][1] - segs[best][0] ? i : best), 0)
          return (
            <div key={shift.id} className="timeline__col">
              {segs.map(([s, e], i) => (
                <button
                  key={i}
                  className="timeline__block"
                  style={{
                    top: `${(s / 24) * 100}%`,
                    height: `${((e - s) / 24) * 100}%`,
                    '--shift': shift.color,
                  }}
                  onClick={() => onSelect(shift.id)}
                  title={`${shift.name} · ${fmtHour(shift.start)}–${fmtHour(shift.end)} · ${crew.length} personnel`}
                >
                  {expanded && i === main && (
                    <>
                      <strong>{shift.name}</strong>
                      <small>{fmtHour(shift.start)}–{fmtHour(shift.end)}</small>
                      <small>{crew.length} personnel</small>
                    </>
                  )}
                  {!expanded && i === main && <strong>{crew.length}</strong>}
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
